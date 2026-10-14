import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const report = slugs.map(slug => {
  const f = path.join(gamesDir, slug, 'index.html');
  const h = fs.readFileSync(f, 'utf-8');

  return {
    slug,
    hasDummy: h.includes('window.addEventListener("message", ()=>{});'),
    hasSingleQuote: h.includes("addEventListener('message'"),
    hasDoubleQuote: h.includes('addEventListener("message"'),
    audioClosed: /audioCtx.*close|actx.*close|ctx.*close/i.test(h.match(/NEXORA_DESTROY_GAME[\s\S]{0,300}/)?.[0] || ''),
    rafCancelled: /cancelAnimationFrame/i.test(h.match(/NEXORA_DESTROY_GAME[\s\S]{0,300}/)?.[0] || ''),
    mutePayloadChecked: /payload\??\.isMuted/.test(h),
    emitsHighscore: h.includes('NEXORA_HIGHSCORE'),
    emitsXp: h.includes('NEXORA_GAME_XP')
  };
});

console.log(JSON.stringify(report, null, 2));
