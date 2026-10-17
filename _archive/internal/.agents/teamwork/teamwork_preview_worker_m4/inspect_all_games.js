import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const gameProfiles = slugs.map(slug => {
  const file = path.join(gamesDir, slug, 'index.html');
  const html = fs.readFileSync(file, 'utf-8');

  return {
    slug,
    hasAudioCtx: /audioCtx|audioContext|AudioSys\.ctx/i.test(html),
    hasAudioClose: /audioCtx.*\.close\(\)|AudioSys\.ctx.*\.close\(\)/.test(html),
    audioVar: html.includes('AudioSys.ctx') ? 'AudioSys.ctx' : (html.includes('audioCtx') ? 'audioCtx' : (html.includes('audioContext') ? 'audioContext' : 'none')),
    hasRaf: /requestAnimationFrame/.test(html),
    hasRafCancel: /cancelAnimationFrame/.test(html),
    rafVar: html.match(/(\w+)\s*=\s*requestAnimationFrame/)?.[1] || 'none',
    hasDoubleQuoteMsg: html.includes('window.addEventListener("message"'),
    hasSingleQuoteMsg: html.includes("window.addEventListener('message'"),
    hasMutePayload: /payload\??\.isMuted/.test(html),
    hasHighscore: html.includes('NEXORA_HIGHSCORE'),
    hasXp: html.includes('NEXORA_GAME_XP'),
    isDrive: slug === 'drive-protocol'
  };
});

console.log(JSON.stringify(gameProfiles, null, 2));
