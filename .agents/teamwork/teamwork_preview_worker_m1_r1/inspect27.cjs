const fs = require('fs');
const path = require('path');
const games = [
  'cosmic-swarm', 'cyber-city-builder', 'cyber-drift', 'cyber-drifter-2099',
  'cyber-rogue', 'glitch-dungeon', 'glitch-typing', 'gravity-shift',
  'grid-connect-4', 'grid-overload', 'hex-defense', 'hex-merge',
  'hex-stack', 'laser-path', 'neon-knight', 'neon-pulse',
  'neon-racer', 'neon-snake-7', 'neon-strike-force', 'orbit-dash',
  'plasma-assault-5', 'quantum-pinball', 'rhythm-tap', 'shatter-crush-8',
  'synthwave-tennis', 'water-sort', 'word-block'
];

for (const g of games) {
  const p = path.join(__dirname, '../../../games/active', g, 'index.html');
  const code = fs.readFileSync(p, 'utf8');
  
  // Find where addEventListener('message' is
  const idx = code.indexOf("addEventListener('message'");
  const idx2 = code.indexOf('addEventListener("message"');
  const slice = code.slice(Math.min(idx !== -1 ? idx : 999999, idx2 !== -1 ? idx2 : 999999), Math.min(idx !== -1 ? idx : 999999, idx2 !== -1 ? idx2 : 999999) + 300);
  
  const hasAudio = /audioCtx|actx|AudioContext/i.test(code);
  const hs = code.includes('NEXORA_HIGHSCORE');
  const xp = code.includes('NEXORA_GAME_XP');
  
  // Find where game over is
  const goMatch = code.match(/NEXORA_GAME_OVER|NEXORA_SUBMIT_SCORE/);
  const goSlice = goMatch ? code.slice(goMatch.index - 50, goMatch.index + 200) : 'NO_GO';
  
  console.log(`=== ${g} ===`);
  console.log('Audio:', hasAudio, 'HS:', hs, 'XP:', xp);
  console.log('Listener snippet:', slice.replace(/\r?\n/g, ' '));
  console.log('GameOver snippet:', goSlice.replace(/\r?\n/g, ' '));
}
