import fs from 'fs';
import path from 'path';

const rootDir = 'c:/AntigravityProjects/NexoraLabsPortal';
const gamesDir = path.join(rootDir, 'games', 'active');
const dbPath = path.join(rootDir, 'portal', 'metadata', 'games-db.js');

async function runAudit() {
  const { GAMES_DATABASE } = await import('file://' + dbPath.replace(/\\/g, '/'));
  
  const results = [];
  const slugs = GAMES_DATABASE.map(g => g.id);
  
  for (const slug of slugs) {
    const indexPath = path.join(gamesDir, slug, 'index.html');
    if (!fs.existsSync(indexPath)) {
      results.push({ slug, error: 'File missing' });
      continue;
    }
    
    const html = fs.readFileSync(indexPath, 'utf-8');
    const lines = html.split('\n');
    
    // 1. Context detection
    const isWebGL = /getContext\(['"](?:webgl|experimental-webgl|webgl2)['"]\)/i.test(html);
    const is2D = /getContext\(['"]2d['"]\)/i.test(html);
    const hasWebGLLoseContext = /WEBGL_lose_context/i.test(html);
    
    // 2. AudioContext
    const hasAudio = /AudioContext|webkitAudioContext/i.test(html);
    // Find audio context variable names
    const audioCtxVars = new Set();
    const audioCreationLines = [];
    lines.forEach((l, idx) => {
      const match = l.match(/(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:new\s+)?(?:window\.)?(?:AudioContext|webkitAudioContext)/i);
      if (match) audioCtxVars.add(match[1]);
      const match2 = l.match(/([a-zA-Z0-9_$]+)\s*=\s*new\s+(?:window\.)?(?:AudioContext|webkitAudioContext)/i);
      if (match2) audioCtxVars.add(match2[1]);
      if (/new\s+(?:window\.)?(?:AudioContext|webkitAudioContext)/i.test(l)) {
        audioCreationLines.push({ line: idx + 1, content: l.trim() });
      }
    });
    
    // Check if audio close is called in destroy
    const hasAudioClose = /close\(\)/.test(html) && /AudioContext|audioCtx/i.test(html);
    const audioCloseInDestroy = /NEXORA_DESTROY_GAME[\s\S]{0,500}close\(\)/.test(html) ||
                                /close\(\)[\s\S]{0,500}NEXORA_DESTROY_GAME/.test(html);

    // 3. RAF and loop cancellation
    const rafCalls = [];
    const cancelRafCalls = [];
    lines.forEach((l, idx) => {
      if (/requestAnimationFrame\s*\(/i.test(l)) {
        rafCalls.push({ line: idx + 1, content: l.trim() });
      }
      if (/cancelAnimationFrame\s*\(/i.test(l)) {
        cancelRafCalls.push({ line: idx + 1, content: l.trim() });
      }
    });
    const hasCancelRaf = cancelRafCalls.length > 0;
    const cancelRafInDestroy = /NEXORA_DESTROY_GAME[\s\S]{0,500}cancelAnimationFrame/.test(html);

    // 4. Timers & Intervals
    const intervalCalls = [];
    const clearIntervalCalls = [];
    lines.forEach((l, idx) => {
      if (/setInterval\s*\(/i.test(l)) intervalCalls.push({ line: idx + 1, content: l.trim() });
      if (/clearInterval\s*\(/i.test(l)) clearIntervalCalls.push({ line: idx + 1, content: l.trim() });
    });

    // 5. Message Listeners & Quote Style
    const hasDoubleQuoteMsg = html.includes('window.addEventListener("message"');
    const hasSingleQuoteMsg = html.includes("window.addEventListener('message'");
    const hasDummyListener = html.includes('window.addEventListener("message", ()=>{});') || 
                             html.includes('window.addEventListener("message", () => {});');
    
    // Destroy listener detection
    const handlesDestroy = html.includes('NEXORA_DESTROY_GAME');
    
    // Mute handling
    const handlesMute = html.includes('NEXORA_SDK_MUTE_TOGGLE') || html.includes('NEXORA_SET_MUTE');
    const checksPayloadMuted = html.includes('.payload.isMuted') || html.includes('.payload?.isMuted');
    const checksDataMuted = html.includes('.muted') || html.includes('.isMuted');

    // 6. SDK Outbound Events
    const emitsSdkReady = html.includes('NEXORA_SDK_READY');
    const emitsHighscore = html.includes('NEXORA_HIGHSCORE');
    const emitsSubmitScore = html.includes('NEXORA_SUBMIT_SCORE');
    const emitsGameXp = html.includes('NEXORA_GAME_XP');
    const emitsGameOver = html.includes('NEXORA_GAME_OVER');

    // 7. Juice & Game Engine Features
    const hasParticles = /class\s+Particle|function\s+Particle|particles\s*=\s*\[|emit\s*\(|particlePool/i.test(html);
    const hasParticlePool = /particlePool|pool\.push|acquireParticle/i.test(html);
    const hasLighterBlend = /globalCompositeOperation\s*=\s*['"]lighter['"]/i.test(html);
    const hasScreenShake = /shake\s*\(|screenShake|trauma|applyShake/i.test(html);
    const hasSoundEffects = /function\s+(?:snd|playSound|playTone)|createOscillator/i.test(html);
    const hasBgmMusic = /createBgm|bgm|track|stepSequencer|synthLoop|music/i.test(html) && /AudioContext/i.test(html);
    const hasUpgradeStore = /upgrade|shop|coins|credits|localStorage.*nx_/i.test(html) && /buy|tier/i.test(html);
    const hasTouchControls = /touchstart|touchmove|TouchController|joystick|thumbstick|virtual/i.test(html);
    const hasInputBuffer = /inputBuffer|keyBuffer|bufferedInput|buffer/i.test(html);

    // 8. Script error risk / unhandled edge cases
    // Look for unassigned RAF: e.g. "requestAnimationFrame(" without "id =" or "return"
    const unassignedRaf = rafCalls.filter(r => !/=\s*requestAnimationFrame|return\s+requestAnimationFrame/i.test(r.content));

    results.push({
      slug,
      isWebGL,
      is2D,
      hasWebGLLoseContext,
      hasAudio,
      audioCtxVars: Array.from(audioCtxVars),
      audioCreationLines,
      hasAudioClose,
      audioCloseInDestroy,
      rafCallsCount: rafCalls.length,
      unassignedRafCount: unassignedRaf.length,
      unassignedRafSamples: unassignedRaf.slice(0, 3),
      cancelRafCallsCount: cancelRafCalls.length,
      cancelRafCalls,
      cancelRafInDestroy,
      intervalCallsCount: intervalCalls.length,
      clearIntervalCallsCount: clearIntervalCalls.length,
      hasDoubleQuoteMsg,
      hasSingleQuoteMsg,
      hasDummyListener,
      handlesDestroy,
      handlesMute,
      checksPayloadMuted,
      checksDataMuted,
      emitsSdkReady,
      emitsHighscore,
      emitsSubmitScore,
      emitsGameXp,
      emitsGameOver,
      hasParticles,
      hasParticlePool,
      hasLighterBlend,
      hasScreenShake,
      hasSoundEffects,
      hasBgmMusic,
      hasUpgradeStore,
      hasTouchControls,
      hasInputBuffer,
      fileSize: html.length,
      linesCount: lines.length
    });
  }

  fs.writeFileSync(
    path.join(rootDir, '.agents/teamwork/teamwork_preview_explorer_survey_r1/audit_results.json'),
    JSON.stringify(results, null, 2)
  );

  console.log(`Audited ${results.length} games successfully.`);
}

runAudit().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
