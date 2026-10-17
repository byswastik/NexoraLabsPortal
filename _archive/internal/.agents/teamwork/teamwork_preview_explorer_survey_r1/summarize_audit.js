import fs from 'fs';
import path from 'path';

const results = JSON.parse(fs.readFileSync('audit_results.json', 'utf-8'));

console.log('=== SUMMARY OF 50 GAMES ===');
console.log('Total games:', results.length);

const stats = {
  webgl: 0,
  webglLoseContext: 0,
  hasAudio: 0,
  audioClosedInDestroy: 0,
  missingAudioClose: [],
  hasRaf: 0,
  hasCancelRaf: 0,
  missingCancelRafInDestroy: [],
  unassignedRafGames: [],
  hasIntervals: 0,
  missingClearInterval: [],
  hasDoubleQuoteMsg: 0,
  hasSingleQuoteMsg: 0,
  hasDummyListener: [],
  handlesDestroy: 0,
  missingDestroyHandler: [],
  handlesMute: 0,
  missingMuteHandler: [],
  emitsSdkReady: 0,
  missingSdkReady: [],
  emitsHighscore: 0,
  missingHighscore: [],
  emitsSubmitScoreOnly: [],
  emitsGameXp: 0,
  missingGameXp: [],
  emitsGameOver: 0,
  missingGameOver: [],
  hasParticles: 0,
  hasParticlePool: 0,
  hasLighterBlend: 0,
  hasScreenShake: 0,
  hasSoundEffects: 0,
  hasBgmMusic: 0,
  hasUpgradeStore: 0,
  hasTouchControls: 0,
  hasInputBuffer: 0,
};

results.forEach(g => {
  if (g.isWebGL) stats.webgl++;
  if (g.hasWebGLLoseContext) stats.webglLoseContext++;
  if (g.hasAudio) stats.hasAudio++;
  if (g.audioCloseInDestroy) stats.audioClosedInDestroy++;
  else if (g.hasAudio) stats.missingAudioClose.push(g.slug);
  
  if (g.rafCallsCount > 0) stats.hasRaf++;
  if (g.cancelRafInDestroy) stats.hasCancelRaf++;
  else stats.missingCancelRafInDestroy.push(g.slug);
  
  if (g.unassignedRafCount > 0) stats.unassignedRafGames.push({ slug: g.slug, count: g.unassignedRafCount, samples: g.unassignedRafSamples });

  if (g.intervalCallsCount > 0) {
    stats.hasIntervals++;
    if (g.clearIntervalCallsCount === 0) stats.missingClearInterval.push(g.slug);
  }

  if (g.hasDoubleQuoteMsg) stats.hasDoubleQuoteMsg++;
  if (g.hasSingleQuoteMsg) stats.hasSingleQuoteMsg++;
  if (g.hasDummyListener) stats.hasDummyListener.push(g.slug);

  if (g.handlesDestroy) stats.handlesDestroy++;
  else stats.missingDestroyHandler.push(g.slug);

  if (g.handlesMute) stats.handlesMute++;
  else stats.missingMuteHandler.push(g.slug);

  if (g.emitsSdkReady) stats.emitsSdkReady++;
  else stats.missingSdkReady.push(g.slug);

  if (g.emitsHighscore) stats.emitsHighscore++;
  else stats.missingHighscore.push(g.slug);

  if (g.emitsSubmitScore && !g.emitsHighscore) stats.emitsSubmitScoreOnly.push(g.slug);

  if (g.emitsGameXp) stats.emitsGameXp++;
  else stats.missingGameXp.push(g.slug);

  if (g.emitsGameOver) stats.emitsGameOver++;
  else stats.missingGameOver.push(g.slug);

  if (g.hasParticles) stats.hasParticles++;
  if (g.hasParticlePool) stats.hasParticlePool++;
  if (g.hasLighterBlend) stats.hasLighterBlend++;
  if (g.hasScreenShake) stats.hasScreenShake++;
  if (g.hasSoundEffects) stats.hasSoundEffects++;
  if (g.hasBgmMusic) stats.hasBgmMusic++;
  if (g.hasUpgradeStore) stats.hasUpgradeStore++;
  if (g.hasTouchControls) stats.hasTouchControls++;
  if (g.hasInputBuffer) stats.hasInputBuffer++;
});

console.log(JSON.stringify(stats, null, 2));
