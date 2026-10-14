const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '../../../');
const gamesDir = path.join(rootDir, 'games', 'active');
const games = fs.readdirSync(gamesDir);

const report = {
  totalGames: games.length,
  games: [],
  summary: {
    hasAudioContext: 0,
    closesAudioOnDestroy: 0,
    cancelsRafOnDestroy: 0,
    hasNEXORA_DESTROY_GAME: 0,
    hasNEXORA_SDK_READY: 0,
    hasNEXORA_SDK_MUTE_TOGGLE: 0,
    hasNEXORA_HIGHSCORE: 0,
    hasNEXORA_GAME_XP: 0,
    hasNEXORA_GAME_OVER: 0,
    hasDestroyStringBug: 0,
    hasMutePayloadMismatch: 0,
  }
};

games.forEach(g => {
  const p = path.join(gamesDir, g, 'index.html');
  if (!fs.existsSync(p)) return;
  const content = fs.readFileSync(p, 'utf8');

  const hasAudioContext = content.includes('AudioContext');
  const closesAudioOnDestroy = /audioCtx\.close\s*\(\s*\)/.test(content);
  const cancelsRafOnDestroy = /cancelAnimationFrame\s*\([^)]*\)/.test(content) && content.includes('NEXORA_DESTROY_GAME');
  const hasNEXORA_DESTROY_GAME = content.includes('NEXORA_DESTROY_GAME');
  const hasNEXORA_SDK_READY = content.includes('NEXORA_SDK_READY');
  const hasNEXORA_SDK_MUTE_TOGGLE = content.includes('NEXORA_SDK_MUTE_TOGGLE');
  const hasNEXORA_HIGHSCORE = content.includes('NEXORA_HIGHSCORE');
  const hasNEXORA_GAME_XP = content.includes('NEXORA_GAME_XP');
  const hasNEXORA_GAME_OVER = content.includes('NEXORA_GAME_OVER');
  const hasDestroyStringBug = content.includes("e.data==='NEXORA_DESTROY_GAME'") || content.includes("e.data === 'NEXORA_DESTROY_GAME'");
  const hasMutePayloadMismatch = content.includes('event.data.muted') || content.includes('e.data.muted') || content.includes("e.data==='NEXORA_SDK_MUTE_TOGGLE'");

  if (hasAudioContext) report.summary.hasAudioContext++;
  if (closesAudioOnDestroy) report.summary.closesAudioOnDestroy++;
  if (cancelsRafOnDestroy) report.summary.cancelsRafOnDestroy++;
  if (hasNEXORA_DESTROY_GAME) report.summary.hasNEXORA_DESTROY_GAME++;
  if (hasNEXORA_SDK_READY) report.summary.hasNEXORA_SDK_READY++;
  if (hasNEXORA_SDK_MUTE_TOGGLE) report.summary.hasNEXORA_SDK_MUTE_TOGGLE++;
  if (hasNEXORA_HIGHSCORE) report.summary.hasNEXORA_HIGHSCORE++;
  if (hasNEXORA_GAME_XP) report.summary.hasNEXORA_GAME_XP++;
  if (hasNEXORA_GAME_OVER) report.summary.hasNEXORA_GAME_OVER++;
  if (hasDestroyStringBug) report.summary.hasDestroyStringBug++;
  if (hasMutePayloadMismatch) report.summary.hasMutePayloadMismatch++;

  report.games.push({
    id: g,
    hasAudioContext,
    closesAudioOnDestroy,
    cancelsRafOnDestroy,
    hasDestroyStringBug,
    hasMutePayloadMismatch,
    hasNEXORA_HIGHSCORE,
    hasNEXORA_GAME_XP,
    hasNEXORA_GAME_OVER
  });
});

console.log(JSON.stringify(report, null, 2));
