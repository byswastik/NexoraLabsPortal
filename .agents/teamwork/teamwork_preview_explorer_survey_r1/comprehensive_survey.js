import fs from 'fs';
import path from 'path';

const rootDir = 'c:/AntigravityProjects/NexoraLabsPortal';
const gamesDir = path.join(rootDir, 'games', 'active');
const dbPath = path.join(rootDir, 'portal', 'metadata', 'games-db.js');

async function comprehensiveSurvey() {
  const { GAMES_DATABASE } = await import('file://' + dbPath.replace(/\\/g, '/'));
  
  const report = [];

  for (const game of GAMES_DATABASE) {
    const slug = game.id;
    const filePath = path.join(gamesDir, slug, 'index.html');
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    // 1. AudioContext Analysis
    const audioContextPatterns = [
      /(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:new\s+)?(?:window\.)?(?:AudioContext|webkitAudioContext)/i,
      /([a-zA-Z0-9_$]+)\s*=\s*new\s+(?:window\.)?(?:AudioContext|webkitAudioContext)/i,
      /(?:let|var)\s+([a-zA-Z0-9_$]+)(?:;|\s*=\s*null).*(?:AudioContext)/i
    ];

    let audioVar = null;
    for (const l of lines) {
      for (const p of audioContextPatterns) {
        const m = l.match(p);
        if (m && m[1] && m[1] !== 'AudioContext' && m[1] !== 'webkitAudioContext') {
          audioVar = m[1];
          break;
        }
      }
      if (audioVar) break;
    }
    // Fallback search
    if (!audioVar) {
      if (content.includes('audioCtx')) audioVar = 'audioCtx';
      else if (content.includes('actx')) audioVar = 'actx';
      else if (content.includes('audioContext')) audioVar = 'audioContext';
      else if (content.includes('aCtx')) audioVar = 'aCtx';
    }

    // Audio close check
    const hasAudioCloseCall = /close\s*\(\s*\)/.test(content);
    // Is close called specifically inside NEXORA_DESTROY_GAME?
    const destroyIdx = content.indexOf('NEXORA_DESTROY_GAME');
    let audioClosedInDestroy = false;
    let cancelRafInDestroy = false;
    let clearIntervalInDestroy = false;
    let destroySnippet = '';

    if (destroyIdx !== -1) {
      destroySnippet = content.substring(destroyIdx, destroyIdx + 600);
      // Cut off at next message handler or reasonable boundary
      const nextHandler = destroySnippet.search(/(?:else if|if)\s*\([^)]*type\s*===/);
      if (nextHandler > 50) {
        destroySnippet = destroySnippet.substring(0, nextHandler);
      }
      audioClosedInDestroy = /close\s*\(\s*\)/.test(destroySnippet);
      cancelRafInDestroy = /cancelAnimationFrame/.test(destroySnippet);
      clearIntervalInDestroy = /clearInterval/.test(destroySnippet);
    }

    // 2. RAF Analysis
    const rafMatches = [];
    const unassignedRafs = [];
    let rafVar = null;

    lines.forEach((l, idx) => {
      if (l.includes('requestAnimationFrame')) {
        rafMatches.push({ line: idx + 1, text: l.trim() });
        const varMatch = l.match(/([a-zA-Z0-9_$]+)\s*=\s*requestAnimationFrame/);
        if (varMatch) {
          rafVar = varMatch[1];
        } else if (!/return\s+requestAnimationFrame/.test(l)) {
          unassignedRafs.push({ line: idx + 1, text: l.trim() });
        }
      }
    });

    // Check cancelAnimationFrame calls
    const cancelRafCalls = [];
    lines.forEach((l, idx) => {
      if (l.includes('cancelAnimationFrame')) {
        cancelRafCalls.push({ line: idx + 1, text: l.trim() });
      }
    });

    // 3. Timers / Intervals
    const intervals = [];
    const intervalClears = [];
    lines.forEach((l, idx) => {
      if (/setInterval\s*\(/.test(l)) intervals.push({ line: idx + 1, text: l.trim() });
      if (/clearInterval\s*\(/.test(l)) intervalClears.push({ line: idx + 1, text: l.trim() });
    });

    // 4. Listeners & Double quote check
    const hasDoubleQuoteMessageListener = content.includes('window.addEventListener("message"');
    const hasSingleQuoteMessageListener = content.includes("window.addEventListener('message'");
    const hasDummyListener = content.includes('window.addEventListener("message", ()=>{});') || 
                             content.includes('window.addEventListener("message", () => {});');

    // Mute handling
    const handlesMute = content.includes('NEXORA_SDK_MUTE_TOGGLE') || content.includes('NEXORA_SET_MUTE');
    const readsPayloadIsMuted = content.includes('payload.isMuted') || content.includes('payload?.isMuted');
    const readsDataMuted = content.includes('.muted');

    // 5. SDK Outbound Events
    const emitsReady = content.includes('NEXORA_SDK_READY');
    const emitsHighscore = content.includes('NEXORA_HIGHSCORE');
    const emitsSubmitScore = content.includes('NEXORA_SUBMIT_SCORE');
    const emitsGameXp = content.includes('NEXORA_GAME_XP');
    const emitsGameOver = content.includes('NEXORA_GAME_OVER');

    // Highscore & XP extraction
    const highscoreMatches = [];
    const xpMatches = [];
    lines.forEach((l, idx) => {
      if (l.includes('NEXORA_HIGHSCORE')) highscoreMatches.push({ line: idx + 1, text: l.trim() });
      if (l.includes('NEXORA_GAME_XP')) xpMatches.push({ line: idx + 1, text: l.trim() });
    });

    // 6. Game Juice & Aesthetics
    const hasParticles = /particles\s*=\s*\[|class\s+Particle|function\s+Particle|emit\s*\(|particlePool/i.test(content);
    const hasParticlePool = /particlePool|acquireParticle|pool\.push/i.test(content);
    const hasLighterBlend = /['"]lighter['"]/i.test(content);
    const hasScreenShake = /shake\s*\(|screenShake|trauma/i.test(content);
    const hasSoundSfx = /createOscillator/i.test(content);
    const hasBgm = /(?:bgm|music|track|synthLoop|stepSequencer|melody|bass)/i.test(content) && content.includes('AudioContext');
    const hasShop = /upgrade|shop|tier/i.test(content) && /buy|coins|credits/i.test(content);
    const hasInputBuffer = /inputBuffer|keyBuffer|bufferedInput/i.test(content);
    const hasVirtualStick = /thumbstick|virtual.*stick|joystick|touch-thumbstick/i.test(content);
    const hasTouchControls = /touchstart|touchmove/i.test(content);

    // 7. Context Type
    const isWebGL = /getContext\(['"](?:webgl|webgl2|experimental-webgl)['"]\)/i.test(content);
    const hasLoseContext = /WEBGL_lose_context/i.test(content);

    report.push({
      id: slug,
      title: game.title,
      category: game.category,
      audioVar,
      hasAudioCloseCall,
      audioClosedInDestroy,
      rafVar,
      rafCount: rafMatches.length,
      unassignedRafCount: unassignedRafs.length,
      unassignedRafs,
      cancelRafCallsCount: cancelRafCalls.length,
      cancelRafInDestroy,
      intervalCount: intervals.length,
      clearIntervalCount: intervalClears.length,
      clearIntervalInDestroy,
      hasDoubleQuoteMessageListener,
      hasSingleQuoteMessageListener,
      hasDummyListener,
      destroySnippet: destroySnippet.trim().replace(/\s+/g, ' '),
      handlesMute,
      readsPayloadIsMuted,
      readsDataMuted,
      emitsReady,
      emitsHighscore,
      emitsSubmitScore,
      emitsGameXp,
      emitsGameOver,
      highscoreMatches,
      xpMatches,
      hasParticles,
      hasParticlePool,
      hasLighterBlend,
      hasScreenShake,
      hasSoundSfx,
      hasBgm,
      hasShop,
      hasInputBuffer,
      hasVirtualStick,
      hasTouchControls,
      isWebGL,
      hasLoseContext,
      linesCount: lines.length
    });
  }

  fs.writeFileSync(
    path.join(rootDir, '.agents/teamwork/teamwork_preview_explorer_survey_r1/full_survey.json'),
    JSON.stringify(report, null, 2)
  );

  console.log(`Generated full_survey.json for ${report.length} games.`);
}

comprehensiveSurvey().catch(console.error);
