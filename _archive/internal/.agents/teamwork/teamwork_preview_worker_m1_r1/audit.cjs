const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '../../..');
const gamesDir = path.join(rootDir, 'games', 'active');
const slugs = fs.readdirSync(gamesDir).filter(s => fs.statSync(path.join(gamesDir, s)).isDirectory());

const stats = {
  total: slugs.length,
  missingAudioClose: [],
  missingCancelRaf: [],
  hasDummyListener: [],
  missingHighscore: [],
  missingXp: [],
  singleQuoteListener: []
};

for (const slug of slugs) {
  const file = path.join(gamesDir, slug, 'index.html');
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, 'utf8');

  const destroyIdx = content.indexOf('NEXORA_DESTROY_GAME');
  const destroyBlock = destroyIdx !== -1 ? content.slice(destroyIdx, destroyIdx + 500) : '';

  const hasAudio = /AudioContext/i.test(content);
  const closesAudio = /close\(\)/.test(destroyBlock);
  if (hasAudio && !closesAudio) {
    stats.missingAudioClose.push(slug);
  }

  const cancelsRaf = /cancelAnimationFrame/.test(destroyBlock);
  if (!cancelsRaf) {
    stats.missingCancelRaf.push(slug);
  }

  const hasDummy = content.includes('window.addEventListener("message", ()=>{});') ||
                   content.includes('window.addEventListener("message",()=>{});');
  if (hasDummy) {
    stats.hasDummyListener.push(slug);
  }

  const hasHighscore = content.includes('NEXORA_HIGHSCORE');
  if (!hasHighscore) {
    stats.missingHighscore.push(slug);
  }

  const hasXp = content.includes('NEXORA_GAME_XP');
  if (!hasXp) {
    stats.missingXp.push(slug);
  }

  const hasSingleQuote = /window\.addEventListener\(\s*[']message[']/.test(content);
  if (hasSingleQuote) {
    stats.singleQuoteListener.push(slug);
  }
}

console.log('=== AUDIT SUMMARY ===');
console.log('Total games:', stats.total);
console.log('Missing Audio close (' + stats.missingAudioClose.length + '):', stats.missingAudioClose);
console.log('Missing cancel RAF (' + stats.missingCancelRaf.length + '):', stats.missingCancelRaf);
console.log('Has dummy listener (' + stats.hasDummyListener.length + '):', stats.hasDummyListener);
console.log('Missing HIGHSCORE (' + stats.missingHighscore.length + '):', stats.missingHighscore);
console.log('Missing GAME_XP (' + stats.missingXp.length + '):', stats.missingXp);
console.log('Has single-quote listener (' + stats.singleQuoteListener.length + '):', stats.singleQuoteListener);
