import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

console.log(`Auditing ${slugs.length} games...`);

const report = [];

slugs.forEach(slug => {
  const filePath = path.join(gamesDir, slug, 'index.html');
  const content = fs.readFileSync(filePath, 'utf-8');

  // 1. AudioContext variable & cleanup
  const hasAudioCtxVar = /audioCtx|audioContext|actx|sndCtx/i.test(content);
  const closesAudio = /audioCtx\.close\(\)|audioContext\.close\(\)/.test(content);

  // 2. RAF loop & cancel
  const hasRaf = /requestAnimationFrame/.test(content);
  const cancelsRaf = /cancelAnimationFrame/.test(content);

  // 3. Double-quote message listener
  const hasDoubleQuoteMsg = content.includes('window.addEventListener("message"');
  const hasSingleQuoteMsg = content.includes("window.addEventListener('message'");

  // 4. Mute listener format
  const hasMuteListener = /isMuted|muted/.test(content);
  const checksPayloadIsMuted = /payload\??\.isMuted/.test(content) || /data\.payload\s*&&\s*e\.data\.payload\.isMuted/.test(content);

  // 5. Highscore & XP
  const emitsHighscore = content.includes('NEXORA_HIGHSCORE');
  const emitsXp = content.includes('NEXORA_GAME_XP');

  // 6. Drive protocol bug check
  const hasDriveBug = content.includes("e.data === 'NEXORA_DESTROY_GAME'") || content.includes('e.data === "NEXORA_DESTROY_GAME"');

  report.push({
    slug,
    hasAudioCtxVar,
    closesAudio,
    hasRaf,
    cancelsRaf,
    hasDoubleQuoteMsg,
    hasSingleQuoteMsg,
    checksPayloadIsMuted,
    emitsHighscore,
    emitsXp,
    hasDriveBug
  });
});

console.log('--- SUMMARY STATS ---');
console.log('Total games:', report.length);
console.log('Missing Audio close:', report.filter(r => !r.closesAudio).map(r => r.slug));
console.log('Missing RAF cancel:', report.filter(r => r.hasRaf && !r.cancelsRaf).map(r => r.slug));
console.log('Single quote message listeners:', report.filter(r => r.hasSingleQuoteMsg).map(r => r.slug));
console.log('Missing double quote message listener:', report.filter(r => !r.hasDoubleQuoteMsg).map(r => r.slug));
console.log('Missing payload.isMuted check:', report.filter(r => !r.checksPayloadIsMuted).map(r => r.slug));
console.log('Missing NEXORA_HIGHSCORE:', report.filter(r => !r.emitsHighscore).map(r => r.slug));
console.log('Missing NEXORA_GAME_XP:', report.filter(r => !r.emitsXp).map(r => r.slug));
console.log('Has drive bug:', report.filter(r => r.hasDriveBug).map(r => r.slug));
