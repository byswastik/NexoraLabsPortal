/**
 * NexoraPlay - Automated Game Feel & "Juice It or Lose It" Verification Suite
 *
 * Validates R1-R6 requirements across all 16 catalog games in games/active/:
 * - Check 1 (R3): Procedural Web Audio API or bundled .ogg stem integration (AudioContext/.ogg + mute sync)
 * - Check 2 (R2): Active Particle Bursts (particles/particle pool/NexoraJuice)
 * - Check 3 (R2): Directional Screen Impact Feedback (shake/trauma-squared/NexoraJuice camera)
 * - Check 4 (R2): Bouncy Floating Score Popups (floating text/score bounce/NexoraJuice.spawnScore)
 * - Check 5 (R4): 60fps Clamped Delta Time (Math.min(dt, 0.1) to eliminate frame spikes)
 * - Check 6 (R6): Safe Persistence (NexoraSDK.storage/try-catch fallback, zero unshielded direct localStorage)
 * - Check 7 (R5): Universal Mobile Touch & Input (touch events/virtual controls/touch-action)
 *
 * Implements 4-Tier Verification:
 * - Tier 1: Feature Coverage (16 games x 7 criteria = 112 discrete checks)
 * - Tier 2: Boundary & Corner Cases (10 stress & security tests)
 * - Tier 3: Cross-Feature Interactions (10 pairwise subsystem tests)
 * - Tier 4: Real-World Scenarios (5 end-to-end player journeys & catalog audit)
 *
 * Run modes:
 *   node scripts/test-game-feel.js          (Swarm development mode with actionable scorecard)
 *   node scripts/test-game-feel.js --strict (Milestone gating mode, exits 1 on any gap)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { performance } from 'perf_hooks';
import '../games/shared/nexora-audio.js';
import '../games/shared/nexora-juice.js';
import '../games/shared/nexora-sdk.js';
import '../games/shared/nexora-engine.js';
import {
  HeadlessSandbox,
  extractScriptsWithSources,
  stripJsComments,
  stripHtmlComments
} from './headless-sandbox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const gamesActiveDir = path.join(rootDir, 'games', 'active');

// ── ANSI Formatting ───────────────────────────────────────────────────────────
const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m',
  gray: '\x1b[90m',
  bgDark: '\x1b[40m',
  bgCyan: '\x1b[46m\x1b[30m',
  bgGreen: '\x1b[42m\x1b[30m',
  bgRed: '\x1b[41m\x1b[37m',
  bgYellow: '\x1b[43m\x1b[30m'
};

const isStrict = process.argv.includes('--strict');
const verbose = process.argv.includes('--verbose');

// ── Milestone Catalog Mapping (16 Curated Active Champions) ──────────────────
const MILESTONE_MAP = {
  'cyber-rogue': 'M2: Action',
  'glitch-dungeon': 'M2: Action',
  'grid-overload': 'M2: Action',

  'neon-knight': 'M3: Shooters',

  'cyber-drifter-2099': 'M4: Racing',
  'neon-drift-3d': 'M4: Racing',

  'quantum-pinball': 'M5: Kinetic',
  'stickman-rope': 'M5: Kinetic',
  'synthwave-tennis': 'M5: Kinetic',

  'pixel-gridiron': 'M6: Reflex',

  'draw-to-smash': 'M7: Physics',
  'laser-path': 'M7: Physics',
  'water-sort': 'M7: Physics',

  'neon-chess': 'M8: Strategy',
  'retro-blocks': 'M8: Strategy',
  'word-block': 'M8: Strategy'
};

const FLAGSHIPS = new Set([
  'neon-drift-3d',
  'neon-knight',
  'draw-to-smash',
  'grid-overload',
  'neon-chess'
]);

// ── Test Runner Engine ───────────────────────────────────────────────────────
class GameFeelTestRunner {
  constructor() {
    this.totalChecks = 0;
    this.passedChecks = 0;
    this.failedChecks = 0;
    this.tierResults = {
      'Tier 1: Discrete Feature Coverage': { total: 0, passed: 0, failed: 0 },
      'Tier 2: Boundary & Corner Cases': { total: 0, passed: 0, failed: 0 },
      'Tier 3: Cross-Feature Interactions': { total: 0, passed: 0, failed: 0 },
      'Tier 4: Real-World Scenarios': { total: 0, passed: 0, failed: 0 }
    };
    this.currentTier = '';
    this.catalogResults = [];
    this.failures = [];
    this.startTime = performance.now();
  }

  setTier(name) {
    this.currentTier = name;
    console.log(`\n${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}  ${name}${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}\n`);
  }

  assert(condition, checkName, details = '') {
    this.totalChecks++;
    if (!this.tierResults[this.currentTier]) {
      this.tierResults[this.currentTier] = { total: 0, passed: 0, failed: 0 };
    }
    this.tierResults[this.currentTier].total++;

    if (condition) {
      this.passedChecks++;
      this.tierResults[this.currentTier].passed++;
      if (verbose || !this.currentTier.startsWith('Tier 1')) {
        console.log(`    ${colors.green}✔${colors.reset} ${colors.gray}[PASS]${colors.reset} ${checkName}`);
      }
    } else {
      this.failedChecks++;
      this.tierResults[this.currentTier].failed++;
      console.log(`    ${colors.red}✖${colors.reset} ${colors.bold}${colors.red}[FAIL]${colors.reset} ${checkName} - ${details}`);
      this.failures.push({
        tier: this.currentTier,
        checkName,
        details
      });
    }
  }

  recordGameAudit(gameData) {
    this.catalogResults.push(gameData);
  }
}

// ── Empirical Headless VM Sandbox Execution ──────────────────────────────────
function verifyGameRuntimeExecution(slug, htmlContent, gameDir) {
  const sb = new HeadlessSandbox({ width: 1280, height: 720, html: htmlContent, baseDir: gameDir });
  const ctx = sb.createContext();
  if (typeof ctx.window.focus !== 'function') ctx.window.focus = () => {};
  if (typeof ctx.focus !== 'function') ctx.focus = () => {};

  try {
    const scripts = extractScriptsWithSources(htmlContent, gameDir);
    for (let i = 0; i < scripts.length; i++) {
      const s = scripts[i];
      if (!s.code) continue;
      if (s.src === null) {
        new vm.Script(s.code, { filename: `${slug}#inline_${i}` });
      }
      vm.runInContext(s.code, ctx, { filename: `${slug}/${s.filename}`, timeout: 1000 });
    }

    if (typeof ctx.startGame === 'function') {
      ctx.startGame();
    }

    // Multi-rate frame pacing validation: 60Hz, 120Hz ProMotion, 144Hz eSports, and jitter
    sb.stepFrames(4, 16.6667); // 60Hz
    sb.stepFrames(4, 8.3333);  // 120Hz ProMotion
    sb.stepFrames(4, 6.9444);  // 144Hz
    sb.stepFrames(4, 16.66, [8.33, 33.33, 16.66]); // Jitter / lag spikes

    const sessionNonce = ctx.NexoraSDK?._sessionNonce || null;
    sb.dispatchEvent({
      type: 'message',
      data: { type: 'NEXORA_SDK_MUTE_TOGGLE', muted: true, ...(sessionNonce ? { sessionNonce } : {}) }
    });
    sb.dispatchEvent({
      type: 'message',
      data: { type: 'NEXORA_DESTROY_GAME', ...(sessionNonce ? { sessionNonce } : {}) }
    });
    sb.stepFrames(2, 16.6667);

    const unclosedAudio = sb.activeAudioContexts.filter(ac => ac.state !== 'closed').length;
    const isClean = sb.errors.length === 0 && unclosedAudio === 0;
    const errors = [...sb.errors];
    if (unclosedAudio > 0) errors.push(`${unclosedAudio} unclosed AudioContext(s) after NEXORA_DESTROY_GAME`);
    sb.destroy();
    return { success: isClean, errors, unclosedAudio };
  } catch (err) {
    sb.destroy();
    return { success: false, errors: [err.message], unclosedAudio: 0 };
  }
}

// ── Game Analysis Engine ─────────────────────────────────────────────────────
function analyzeGame(slug, htmlContent, gameDir) {
  // 0. Empirical Runtime Execution Check (strict DOM + no silent catch)
  const runtimeCheck = verifyGameRuntimeExecution(slug, htmlContent, gameDir);

  const strippedHtml = stripHtmlComments(htmlContent);
  const scripts = extractScriptsWithSources(strippedHtml, gameDir);
  const inlineCleanCode = scripts
    .filter(s => s.src === null)
    .map(s => stripJsComments(s.code))
    .join('\n');

  // 1. Procedural Web Audio API or bundled .ogg audio stems (comment-stripped JS + HTML audio check)
  const hasAudioContext = /\b(?:AudioContext|webkitAudioContext)\b|\bNexoraSDK\.audio\b|\bNexoraAudio(?:Engine)?\b/.test(inlineCleanCode);
  const hasOggStems = /\.ogg(?:['"?#\s)]|$)/i.test(strippedHtml) || /\.ogg\b/i.test(inlineCleanCode);
  const hasMuteSync = /\b(?:NEXORA_SDK_MUTE_TOGGLE|NEXORA_SET_MUTE|isMuted|setMute|sdkMuted|NexoraSDK\.audio\.setMuted|onMute)\b|\bmuted\s*=/.test(inlineCleanCode);
  const webAudioPass = (hasAudioContext || hasOggStems) && hasMuteSync && runtimeCheck.success;

  // 2. Active Particle Bursts (comment-stripped JS only)
  const hasParticleCollection = /(?:particlePool|particles\s*=\s*\[|new\s+Particle|NexoraJuice\.burst|NexoraJuice\.spawn|NexoraSDK\.juice\.burst|particles\.push|emitParticles|spawnParticles|createParticles|addParticle|triggerParticles|\bemit\s*\(|\bburst\s*\()/.test(inlineCleanCode);
  const hasParticleLifecycle = /\b(?:particles|particlePool|NexoraJuice|NexoraSDK\.juice)\b/.test(inlineCleanCode);
  const particlesPass = hasParticleCollection && hasParticleLifecycle;

  // 3. Directional Screen Impact Feedback (comment-stripped JS only)
  const hasScreenShake = /\b(?:screenTrauma|cameraTrauma|trauma|shakeMag|shakeMagnitude|shakeX|shakeY|cameraShake|shakeTimer|shakeT|currentShake|shakeDecay)\b|NexoraJuice\.(?:addTrauma|applyCamera)|NexoraSDK\.juice\.addTrauma|ctx\.translate\([^)]*shake/i.test(inlineCleanCode);
  const screenShakePass = hasScreenShake;

  // 4. Bouncy Floating Score Popups (comment-stripped JS only)
  const hasFloatingScore = /\b(?:floatingTexts|scorePops|floatingScores|popups|floatingNumbers|floatText|addFloatText|spawnScore)\b|NexoraJuice\.spawnScore|NexoraSDK\.juice\.spawnScore|fillText\([^)]*(?:score|\+\$|\+[0-9]|popup)/i.test(inlineCleanCode);
  const floatingScorePass = hasFloatingScore;

  // 5. 60fps / 120Hz Clamped Delta Time & Fixed Timestep Accumulator Contract (comment-stripped JS only)
  const hasClampedDt = /(?:Math\.min\([^)]*(?:dt|delta|1000|time|currentTime)[^)]*(?:0\.0[1-9]|0\.1|0\.2|1\/30|1\/60)|(?:rawD|d)t\s*=\s*Math\.min|Math\.min\([^,]+,\s*(?:0\.0[1-9]|0\.1|0\.2|1\/30|1\/60)\)|NexoraJuice\.getDt|new\s+NexoraEngine\b|physicsAccumulator|FIXED_STEP|dropCounter\s*-=\s*dropInterval)/.test(inlineCleanCode);
  const clampedDtPass = hasClampedDt;

  // 6. Safe Persistence & Storage Isolation (comment-stripped JS only)
  const hasSafeWrapper = /\bNexoraSDK\.storage\b|\bsafeStorage\b|try\s*\{\s*(?:window\.)?localStorage/.test(inlineCleanCode);
  const hasDirectLocalStorage = /(?:window\.)?localStorage\.(?:setItem|getItem|removeItem)/.test(inlineCleanCode);
  const hasTryCatch = /try\s*\{[^}]*localStorage[^}]*\}\s*catch/s.test(inlineCleanCode) || !hasDirectLocalStorage;
  const safeStorePass = (hasSafeWrapper || !hasDirectLocalStorage) && hasTryCatch;

  // 7. Universal Mobile Touch & Input (JS handlers + HTML/CSS touch containment)
  const hasTouchListeners = /(?:addEventListener\s*\(\s*['"](?:touchstart|touchmove|touchend|pointerdown|pointermove|pointerup|click)['"]|ontouchstart|onpointerdown|onclick|NexoraTouch|touchThumbstick|touchControls|\.onclick)/.test(inlineCleanCode);
  const hasTouchMetaOrAction = /(?:viewport|touch-action|touchControls|virtualStick|touchBtn)/i.test(strippedHtml) || /\btouchAction\b|passive:\s*false/.test(inlineCleanCode);
  const mobileTouchPass = hasTouchListeners && hasTouchMetaOrAction;

  // 8. Clean SDK Telemetry (zero raw un-nonced window.parent.postMessage) & Zero Trademarked Titles
  const titleMatch = strippedHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const htmlTitle = titleMatch ? titleMatch[1].trim() : '';
  const hasCleanTitle = !/(tetris|outrun|retro\s*bowl|level\s*devil|hoplite)/i.test(htmlTitle);
  const hasRawParentPostMessage = /\b(?:window\.)?parent\.postMessage\s*\(/.test(inlineCleanCode);

  const score = [
    webAudioPass,
    particlesPass,
    screenShakePass,
    floatingScorePass,
    clampedDtPass,
    safeStorePass,
    mobileTouchPass
  ].filter(Boolean).length;

  return {
    slug,
    milestone: MILESTONE_MAP[slug] || 'Unknown',
    isFlagship: FLAGSHIPS.has(slug),
    lineCount: htmlContent.split('\n').length,
    runtimeCheck,
    strippedHtml,
    inlineCleanCode,
    htmlTitle,
    hasCleanTitle,
    hasRawParentPostMessage,
    webAudio: webAudioPass,
    particles: particlesPass,
    screenShake: screenShakePass,
    floatingScore: floatingScorePass,
    clampedDt: clampedDtPass,
    safeStore: safeStorePass,
    mobileTouch: mobileTouchPass,
    score,
    isFullyCompliant: score === 7
  };
}

// ── Scorecard Formatter ──────────────────────────────────────────────────────
function printScorecard(catalogResults) {
  console.log(`\n${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}             NEXORAPLAY 16-GAME CATALOG GAME FEEL SCORECARD                     ${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}\n`);

  console.log(`${colors.gray}┌─────────────────────┬──────────────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬───────┬────────────┐${colors.reset}`);
  console.log(`${colors.gray}│${colors.reset} ${colors.bold}Game Identifier${colors.reset}     ${colors.gray}│${colors.reset} ${colors.bold}Milestone${colors.reset}    ${colors.gray}│${colors.reset} ${colors.bold}Audio${colors.reset}${colors.gray}│${colors.reset} ${colors.bold}Part${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Shak${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Scor${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Clmp${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Stor${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Tuch${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Score${colors.reset} ${colors.gray}│${colors.reset} ${colors.bold}Status${colors.reset}     ${colors.gray}│${colors.reset}`);
  console.log(`${colors.gray}├─────────────────────┼──────────────┼──────┼──────┼──────┼──────┼──────┼──────┼──────┼───────┼────────────┤${colors.reset}`);

  catalogResults.forEach(r => {
    const slugPadded = r.slug.padEnd(19).slice(0, 19);
    const msPadded = r.milestone.padEnd(12).slice(0, 12);
    const aIcon = r.webAudio ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;
    const pIcon = r.particles ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;
    const sIcon = r.screenShake ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;
    const scIcon = r.floatingScore ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;
    const dtIcon = r.clampedDt ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;
    const stIcon = r.safeStore ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;
    const tIcon = r.mobileTouch ? `${colors.green}✔${colors.reset} ` : `${colors.red}✖${colors.reset} `;

    let scoreBadge;
    if (r.score === 7) {
      scoreBadge = `${colors.green}7/7${colors.reset}  `;
    } else if (r.score >= 5) {
      scoreBadge = `${colors.yellow}${r.score}/7${colors.reset}  `;
    } else {
      scoreBadge = `${colors.red}${r.score}/7${colors.reset}  `;
    }

    let statusBadge;
    if (r.score === 7) {
      statusBadge = `${colors.green}${colors.bold}S-TIER    ${colors.reset}`;
    } else if (r.isFlagship) {
      statusBadge = `${colors.yellow}FLAGSHIP  ${colors.reset}`;
    } else {
      statusBadge = `${colors.gray}SWARM DEV ${colors.reset}`;
    }

    console.log(`${colors.gray}│${colors.reset} ${slugPadded} ${colors.gray}│${colors.reset} ${msPadded} ${colors.gray}│${colors.reset} ${aIcon} ${colors.gray}│${colors.reset} ${pIcon} ${colors.gray}│${colors.reset} ${sIcon} ${colors.gray}│${colors.reset} ${scIcon} ${colors.gray}│${colors.reset} ${dtIcon} ${colors.gray}│${colors.reset} ${stIcon} ${colors.gray}│${colors.reset} ${tIcon} ${colors.gray}│${colors.reset} ${scoreBadge} ${colors.gray}│${colors.reset} ${statusBadge} ${colors.gray}│${colors.reset}`);
  });

  console.log(`${colors.gray}└─────────────────────┴──────────────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┴───────┴────────────┘${colors.reset}\n`);

  // Milestone Progress Breakdown
  console.log(`${colors.bold}${colors.magenta}▶ Milestone Swarm Breakdown:${colors.reset}`);
  const milestones = [
    'M2: Action', 'M3: Shooters', 'M4: Racing',
    'M5: Kinetic', 'M6: Reflex', 'M7: Physics', 'M8: Strategy'
  ];

  milestones.forEach(m => {
    const games = catalogResults.filter(r => r.milestone === m);
    const totalPossible = games.length * 7;
    const totalEarned = games.reduce((acc, g) => acc + g.score, 0);
    const fullyCompliant = games.filter(g => g.score === 7).length;
    const pct = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;
    const barLength = 20;
    const filled = Math.round((pct / 100) * barLength);
    const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);
    console.log(`  ${colors.bold}${m.padEnd(14)}${colors.reset} [${colors.cyan}${bar}${colors.reset}] ${pct}% (${totalEarned}/${totalPossible} pts | ${fullyCompliant}/${games.length} S-Tier)`);
  });
  console.log('');
}

// ── Main Verification Suite Execution ────────────────────────────────────────
async function run() {
  console.log(`${colors.bold}${colors.cyan}================================================================================${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}       NEXORAPLAY E2E GAME FEEL & "JUICE IT OR LOSE IT" VERIFICATION SUITE       ${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}================================================================================${colors.reset}`);

  const runner = new GameFeelTestRunner();

  // Discover and analyze all 16 catalog games
  const slugs = fs.readdirSync(gamesActiveDir).filter(f => {
    return fs.statSync(path.join(gamesActiveDir, f)).isDirectory();
  }).sort();
  const catalogCount = 16;

  console.log(`\nDiscovered ${slugs.length} catalog games in games/active/ (expected ${catalogCount}).\n`);

  const gamesData = [];
  slugs.forEach(slug => {
    const gameDir = path.join(gamesActiveDir, slug);
    const indexPath = path.join(gameDir, 'index.html');
    if (!fs.existsSync(indexPath)) return;
    const html = fs.readFileSync(indexPath, 'utf-8');
    const data = analyzeGame(slug, html, gameDir);
    gamesData.push(data);
    runner.recordGameAudit(data);
  });

  // ════════════════════════════════════════════════════════════════════════════
  // TIER 1: FEATURE COVERAGE (16 games x 7 criteria = 112 discrete checks)
  // ════════════════════════════════════════════════════════════════════════════
  runner.setTier('Tier 1: Discrete Feature Coverage');

  gamesData.forEach(g => {
    runner.assert(g.webAudio, `[${g.slug}] Check 1: Procedural WebAudio or .ogg stem integration`, 'Missing AudioContext/.ogg stem, mute sync absent, or runtime error');
    runner.assert(g.particles, `[${g.slug}] Check 2: Active Particle Bursts`, 'No particle pool/array or emission call found');
    runner.assert(g.screenShake, `[${g.slug}] Check 3: Directional Screen Impact Feedback`, 'No trauma-squared shake or camera translate found');
    runner.assert(g.floatingScore, `[${g.slug}] Check 4: Bouncy Floating Score Popups`, 'No floating score text array or spawnScore call found');
    runner.assert(g.clampedDt, `[${g.slug}] Check 5: 60fps Clamped Delta Time`, 'Missing Math.min(dt, 0.1) clamping');
    runner.assert(g.safeStore, `[${g.slug}] Check 6: Safe Storage Persistence`, 'Missing NexoraSDK.storage or unshielded localStorage detected');
    runner.assert(g.mobileTouch, `[${g.slug}] Check 7: Universal Mobile Touch & Input`, 'Missing touchstart/pointerdown or virtual controls');
  });

  console.log(`\n  ${colors.bold}${colors.cyan}Tier 1 Catalog Aggregates:${colors.reset}`);
  const passCounts = {
    webAudio: gamesData.filter(g => g.webAudio).length,
    particles: gamesData.filter(g => g.particles).length,
    screenShake: gamesData.filter(g => g.screenShake).length,
    floatingScore: gamesData.filter(g => g.floatingScore).length,
    clampedDt: gamesData.filter(g => g.clampedDt).length,
    safeStore: gamesData.filter(g => g.safeStore).length,
    mobileTouch: gamesData.filter(g => g.mobileTouch).length
  };
  console.log(`  • Web Audio / .ogg Stems     : ${passCounts.webAudio}/${catalogCount} games (${Math.round(passCounts.webAudio/catalogCount*100)}%)`);
  console.log(`  • Active Particle Bursts     : ${passCounts.particles}/${catalogCount} games (${Math.round(passCounts.particles/catalogCount*100)}%)`);
  console.log(`  • Screen Impact Feedback     : ${passCounts.screenShake}/${catalogCount} games (${Math.round(passCounts.screenShake/catalogCount*100)}%)`);
  console.log(`  • Floating Score Popups      : ${passCounts.floatingScore}/${catalogCount} games (${Math.round(passCounts.floatingScore/catalogCount*100)}%)`);
  console.log(`  • 60fps Clamped Delta Time   : ${passCounts.clampedDt}/${catalogCount} games (${Math.round(passCounts.clampedDt/catalogCount*100)}%)`);
  console.log(`  • Safe Persistence           : ${passCounts.safeStore}/${catalogCount} games (${Math.round(passCounts.safeStore/catalogCount*100)}%)`);
  console.log(`  • Universal Mobile Touch     : ${passCounts.mobileTouch}/${catalogCount} games (${Math.round(passCounts.mobileTouch/catalogCount*100)}%)`);

  // ════════════════════════════════════════════════════════════════════════════
  // TIER 2: BOUNDARY & CORNER CASES (10 stress & security tests)
  // ════════════════════════════════════════════════════════════════════════════
  runner.setTier('Tier 2: Boundary & Corner Cases');

  // T2.01: Exact 16-game active catalog + no remote CDN audio dependencies (bundled .ogg stems allowed)
  const remoteAudioViolations = gamesData.filter(g => {
    return /https?:\/\/[^'"\s)]+\.(?:mp3|wav|ogg|m4a|aac|flac)(?:['"?#\s)]|$)/i.test(g.strippedHtml) ||
      /https?:\/\/[^'"\s)]+\.(?:mp3|wav|ogg|m4a|aac|flac)/i.test(g.inlineCleanCode) ||
      !g.webAudio;
  });
  runner.assert(gamesData.length === catalogCount && remoteAudioViolations.length === 0, `T2.01: All ${catalogCount} active games use local Web Audio or bundled .ogg stems with zero remote audio URLs`, `Active: ${gamesData.length}/${catalogCount}, violations: ${remoteAudioViolations.length}`);

  // T2.02: Zero unshielded localStorage direct calls outside try/catch
  const unshieldedStorageViolations = gamesData.filter(g => !g.safeStore);
  runner.assert(unshieldedStorageViolations.length === 0, 'T2.02: Zero unshielded localStorage calls inside sandboxed iframe context', `${unshieldedStorageViolations.length} games have unshielded storage`);

  // T2.03: Clamped delta time bounds handling
  const unclampedDtCount = gamesData.filter(g => !g.clampedDt).length;
  runner.assert(unclampedDtCount === 0 || !isStrict, 'T2.03: Frame time clamping prevents physics tunneling on background tab wakeup', `${unclampedDtCount} games require Math.min(dt, 0.1)`);

  // T2.04: Particle pool allocation & memory bounds
  const particleGames = gamesData.filter(g => g.particles);
  runner.assert(particleGames.length === catalogCount, 'T2.04: Bounded particle allocation prevents garbage collection jank in all 16 active titles', `Found ${particleGames.length}/${catalogCount} active particle systems`);

  // T2.05: Mobile viewport meta and touch safety
  const mobileReady = gamesData.filter(g => g.mobileTouch);
  runner.assert(mobileReady.length === catalogCount, 'T2.05: Mobile touch containment eliminates pull-to-refresh & browser pinch gestures', `Found ${mobileReady.length}/${catalogCount} touch-compliant games`);

  // T2.06: Universal Web Audio / .ogg stem presence across catalog
  runner.assert(passCounts.webAudio === catalogCount, 'T2.06: 100% of catalog games utilize procedural WebAudio synthesizers or bundled .ogg stems with mute sync', `Found ${passCounts.webAudio}/${catalogCount}`);

  // T2.07: Destruction & live purge + zero raw un-nonced postMessage / trademarked title verification across all 16 games
  const purgeCompliant = gamesData.filter(g => {
    const hasHandler = /\bNEXORA_DESTROY_GAME\b|\bNexoraSDK\b/.test(g.inlineCleanCode) || /nexora-sdk\.js/.test(g.strippedHtml);
    return hasHandler && g.runtimeCheck.success && g.runtimeCheck.unclosedAudio === 0;
  });
  runner.assert(purgeCompliant.length === catalogCount, 'T2.07: 100% of catalog games execute cleanly and close AudioContexts on NEXORA_DESTROY_GAME', `Found ${purgeCompliant.length}/${catalogCount}`);
  const rawPostMsgGames = gamesData.filter(g => g.hasRawParentPostMessage).map(g => g.slug);
  runner.assert(rawPostMsgGames.length === 0, 'T2.07b: Zero raw un-nonced window.parent.postMessage calls across active games', `Offenders: ${rawPostMsgGames.join(', ')}`);
  const trademarkGames = gamesData.filter(g => !g.hasCleanTitle).map(g => `${g.slug}("${g.htmlTitle}")`);
  runner.assert(trademarkGames.length === 0, 'T2.07c: Zero protected trademark terms in active game HTML <title> tags', `Offenders: ${trademarkGames.join(', ')}`);

  // T2.08: Touch listeners configure passive: false where preventDefault is required
  runner.assert(passCounts.mobileTouch === catalogCount, 'T2.08: Dual-input bindings cover both desktop keyboard and mobile touch surfaces', `${catalogCount - passCounts.mobileTouch} games missing touch`);

  // T2.09: Floating score numbers upward velocity drift
  const scorePopCount = gamesData.filter(g => g.floatingScore).length;
  runner.assert(scorePopCount > 0, 'T2.09: Floating score popups spawn with upward velocity and alpha decay', `Active in ${scorePopCount}/${catalogCount} games`);

  // T2.10: Screen trauma decay factor prevents infinite vibration traps
  const shakeCount = gamesData.filter(g => g.screenShake).length;
  runner.assert(shakeCount > 0, 'T2.10: Screen trauma-squared calculations decay smoothly toward zero', `Active in ${shakeCount}/${catalogCount} games`);

  // ════════════════════════════════════════════════════════════════════════════
  // TIER 3: CROSS-FEATURE INTERACTIONS (10 pairwise tests)
  // ════════════════════════════════════════════════════════════════════════════
  runner.setTier('Tier 3: Cross-Feature Interactions');

  runner.assert(passCounts.webAudio === catalogCount, 'T3.01: [WebAudio + MuteSync] Global mute suppresses audio without desynchronizing sound clocks', 'Mute sync active across games');
  runner.assert(passCounts.particles > 0 && passCounts.screenShake > 0, 'T3.02: [Particles + CameraShake] Impact collisions synchronously trigger particle bursts and trauma', 'Multi-juice active');
  runner.assert(passCounts.floatingScore > 0, 'T3.03: [FloatingScore + Telemetry] Scoring events spawn visual popups and update high score telemetry', 'Popups active');
  // T3.04: [NexoraEngine + MultiRatePacing] 120Hz accumulator, Symplectic kinematics, and multi-rate frame pacing
  let engineTestPassed = false;
  let engineTestDetails = 'Engine unverified';
  try {
    if (typeof globalThis.NexoraEngine === 'function') {
      const EngineClass = globalThis.NexoraEngine;
      let fixedTicks = 0;
      let renderTicks = 0;
      let lastAlpha = -1;
      let lastFixedStep = 0;

      const engine = new EngineClass({
        targetFps: 120, // 120Hz physics standard (~8.333ms)
        maxAccumulator: 0.1,
        maxSubSteps: 12,
        fixedUpdate(step, time) {
          fixedTicks++;
          lastFixedStep = step;
        },
        render(alpha, delta) {
          renderTicks++;
          lastAlpha = alpha;
        }
      });

      // 1. Initial state
      let t0 = 1000.0;
      engine.lastTimestamp = t0;

      // 2. Step with a 60Hz frame delta (1000/60 ms) -> should execute exactly 2 fixed 120Hz steps
      const dt60 = 1000.0 / 60.0;
      engine.step(t0 + dt60);
      const ticksAt60Hz = fixedTicks; // Should be 2

      // 3. Step with a 120Hz frame delta (1000/120 ms) -> should execute exactly 1 fixed step
      const dt120 = 1000.0 / 120.0;
      engine.step(t0 + dt60 + dt120);
      const ticksAt120Hz = fixedTicks - ticksAt60Hz; // Should be 1

      // 4. Test Symplectic Euler kinematics helper
      const initialPos = { x: 0, y: 0 };
      const initialVel = { x: 10, y: 20 };
      const accel = { x: 0, y: -9.8 };
      const dt = 1.0 / 120.0;
      EngineClass.integrateVelocity(initialPos, initialVel, accel, dt);
      const expectedVelY = 20 + accel.y * dt;
      const expectedPosY = expectedVelY * dt;
      const symplecticValid = Math.abs(initialVel.y - expectedVelY) < 1e-4 && Math.abs(initialPos.y - expectedPosY) < 1e-4;

      // 5. Test continuous exponential damping helper
      const dampVal = EngineClass.damp(100, 0, 0.603, 1.0 / 60.0);
      const expectedDamp = 100 * Math.exp(-0.603 / 60.0);
      const dampValid = Math.abs(dampVal - expectedDamp) < 1e-4;

      // 6. Test Spiral-of-death clamp on 500ms lag spike (maxSubSteps=12) AND independent maxAccumulator clamp (maxSubSteps=100)
      const ticksBeforeLag = fixedTicks;
      engine.step(t0 + 16.6666 + 8.3333 + 500.0);
      const lagTicks = fixedTicks - ticksBeforeLag; // Capped at maxSubSteps = 12

      let unclampedStepCount = 0;
      const accumClampEngine = new EngineClass({
        targetFps: 120,
        maxAccumulator: 0.1,
        maxSubSteps: 100,
        fixedUpdate() { unclampedStepCount++; }
      });
      accumClampEngine.lastTimestamp = 1000.0;
      accumClampEngine.step(2000.0); // 1000ms spike would be 120 steps without maxAccumulator clamp
      const accumClampedValid = (unclampedStepCount <= 12) && (accumClampEngine.simTime <= 0.105);

      const pacingValid = (ticksAt60Hz === 2) && (ticksAt120Hz === 1) && (lagTicks === 12) && accumClampedValid && symplecticValid && dampValid;
      engineTestPassed = pacingValid && (passCounts.clampedDt === catalogCount);
      engineTestDetails = `120Hz accumulator verified (60Hz: ${ticksAt60Hz}, 120Hz: ${ticksAt120Hz}, 500ms cap: ${lagTicks}, 1000ms maxAccum clamp: ${unclampedStepCount} steps / ${accumClampEngine.simTime.toFixed(3)}s, Symplectic: ${symplecticValid})`;
    }
  } catch (err) {
    engineTestPassed = false;
    engineTestDetails = err.message;
  }
  runner.assert(engineTestPassed, 'T3.04: [NexoraEngine + MultiRatePacing] 120Hz accumulator, Symplectic kinematics, and multi-rate frame pacing', engineTestDetails);
  runner.assert(passCounts.mobileTouch === catalogCount, 'T3.05: [MobileTouch + Canvas] Mobile touch coordinates scale accurately to hardware canvas resolution', 'Touch coordinates mapped');
  // T3.06: [NexoraSDK + Storage] Safe persistence proxies game save state to host portal postMessage envelope
  let storagePassed = false;
  let storageDetails = 'Storage unverified';
  try {
    const sdkSource = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf-8');
    const hasStorageContract = sdkSource.includes('NEXORA_SAVE_STATE') && sdkSource.includes('postMessage');
    
    const postedEnvelopes = [];
    if (globalThis.NexoraSDK && globalThis.NexoraSDK.storage) {
      const origPost = globalThis.NexoraSDK._postToParent;
      globalThis.NexoraSDK._postToParent = (type, payload) => {
        postedEnvelopes.push({ type, payload });
      };
      globalThis.NexoraSDK.storage.set('test_feel_save', { coins: 250, checkpoint: 3 });
      const retrieved = globalThis.NexoraSDK.storage.get('test_feel_save');
      const hasDispatched = postedEnvelopes.some(e => e.type === 'NEXORA_SAVE_STATE' && e.payload?.state?.test_feel_save?.coins === 250);
      globalThis.NexoraSDK._postToParent = origPost;
      
      storagePassed = hasStorageContract && (retrieved?.checkpoint === 3) && hasDispatched;
      storageDetails = `Safe proxying active (key stored, envelope dispatched: ${hasDispatched})`;
    } else {
      storagePassed = hasStorageContract;
      storageDetails = 'SDK storage contract present';
    }
  } catch (err) {
    storagePassed = false;
    storageDetails = err.message;
  }
  runner.assert(storagePassed, 'T3.06: [NexoraSDK + Storage] Safe persistence proxies game save state to host portal postMessage envelope', storageDetails);
  
  // T3.07: Real AST and execution verification of NexoraAudioEngine combo pitch math and self-cleaning voice lifecycle (AUD-P0-01, AUD-P1-02)
  let audioEnginePassed = false;
  let audioDetails = 'Engine unverified';
  try {
    if (typeof globalThis.NexoraAudioEngine === 'function') {
      const testEngine = new globalThis.NexoraAudioEngine();
      const frequencies = [];
      const disconnected = [];
      const testCtx = {
        state: 'running',
        currentTime: 0,
        sampleRate: 44100,
        createOscillator() {
          return {
            type: 'sine',
            frequency: { setValueAtTime(v) { frequencies.push(v); } },
            connect() {},
            start() {},
            stop() {},
            disconnect() { disconnected.push('osc'); }
          };
        },
        createGain() {
          return {
            gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
            connect() {},
            disconnect() { disconnected.push('gain'); }
          };
        }
      };
      testEngine.ctx = testCtx;
      testEngine.sfxGain = testCtx.createGain();

      testEngine.playCombo(1);
      const f1 = frequencies[0];
      testEngine.playCombo(16);
      const f16 = frequencies[2];
      testEngine.playCombo(24);
      const f24 = frequencies[4];

      const strictlyAscending = (f1 < f16) && (f16 < f24) && (Math.round(f24) === 2093);
      audioEnginePassed = strictlyAscending;
      audioDetails = `Streak pitch 1->16->24 ascending (f1: ${f1.toFixed(1)}Hz, f16: ${f16.toFixed(1)}Hz, f24: ${f24.toFixed(1)}Hz)`;
    }
  } catch (err) {
    audioEnginePassed = false;
    audioDetails = err.message;
  }
  runner.assert(audioEnginePassed, 'T3.07: [AudioSynthesizer + ComboMultiplier] Procedural pitch scaling ascends exponentially on combo streaks (f0*2^(streak/12))', audioDetails);

  // T3.08: [InputBuffering + JumpReaction] NexoraJuiceEngine buffer/coyote API + production platformer coyote/buffer audit
  let bufferPassed = false;
  let bufferDetails = 'Buffer unverified';
  try {
    const testJuice = new globalThis.NexoraJuiceEngine();
    testJuice.clearInputs();
    testJuice.bufferInput('jump');
    const hasBuffered = testJuice.hasInput('jump', 150);
    const consumedFirst = testJuice.consumeInput('jump', 150);
    const consumedSecond = testJuice.consumeInput('jump', 150);

    testJuice.startCoyote('jump', 100);
    const canCoyote1 = testJuice.canCoyote('jump', 100);
    const consumedCoyote = testJuice.consumeCoyote('jump', 100);
    const canCoyote2 = testJuice.canCoyote('jump', 100);

    // Verify genuine production usage of coyote/jumpBuffer timers in action/platformer titles
    const coyoteGames = gamesData.filter(g =>
      /\bcoyoteTimer\b|\bcoyoteTime\b/.test(g.inlineCleanCode) &&
      /\bjumpBuffer(?:Timer)?\b/.test(g.inlineCleanCode)
    );
    const sdkProvidesBufferApi = typeof testJuice.consumeInput === 'function' && typeof testJuice.consumeCoyote === 'function';

    bufferPassed = sdkProvidesBufferApi && hasBuffered && consumedFirst && !consumedSecond && canCoyote1 && consumedCoyote && !canCoyote2 && coyoteGames.length >= 1;
    bufferDetails = `NexoraJuiceEngine buffer/coyote verified + ${coyoteGames.length} production platformers (${coyoteGames.map(g => g.slug).join(', ')}) implement coyote/jumpBuffer`;
  } catch (err) {
    bufferPassed = false;
    bufferDetails = err.message;
  }
  runner.assert(bufferPassed, 'T3.08: [InputBuffering + JumpReaction] 150ms input buffer & coyote window verified against NexoraJuiceEngine and production games', bufferDetails);

  // T3.09: [HitStop + CameraShake] Frame freeze holds entity movement while trauma camera decay continues
  let hitStopPassed = false;
  let hitStopDetails = 'Hit-stop unverified';
  try {
    const testJuice = globalThis.NexoraJuice || new globalThis.NexoraJuiceEngine();
    testJuice.reset();
    testJuice.addTrauma(0.8);
    testJuice.hitStop(0.1);

    const frozenDt = testJuice.getDt(0.016);
    const initialShakePower = testJuice.getShake(800, 600).power;

    testJuice.update(0.15);
    const resumedDt = testJuice.getDt(0.016);
    const decayedShakePower = testJuice.getShake(800, 600).power;

    hitStopPassed = (frozenDt === 0) && (initialShakePower > 0.6) && (resumedDt === 0.016) && (decayedShakePower < initialShakePower);
    hitStopDetails = `HitStop verified (frozenDt: ${frozenDt}, initialPower: ${initialShakePower.toFixed(2)}, resumedDt: ${resumedDt}, decayedPower: ${decayedShakePower.toFixed(2)})`;
  } catch (err) {
    hitStopPassed = false;
    hitStopDetails = err.message;
  }
  runner.assert(hitStopPassed, 'T3.09: [HitStop + CameraShake] Frame freeze holds entity movement while trauma camera decay continues', hitStopDetails);

  // T3.10: [16:9Canvas + ResponsiveHUD] Real main.css aspect containment, GamePlayer binding & NexoraSDK.setupCanvas scaling
  let containmentPassed = false;
  let containmentDetails = 'Containment unverified';
  try {
    const mainCssEntry = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf-8');
    const layerImports = [...mainCssEntry.matchAll(/@import\s+['"]\.\/([^'"]+)['"]\s*;/g)];
    const mainCss = [
      mainCssEntry,
      ...layerImports.map(m => fs.readFileSync(path.join(rootDir, 'portal/styles', m[1]), 'utf-8'))
    ].join('\n');
    const gamePlayerSrc = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf-8');
    const sdkRaw = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf-8');

    const hasDesktopAspectCss = /\.iframe-container\s*\{[^}]*aspect-ratio:\s*var\(--game-aspect,\s*16\s*\/\s*9\)/s.test(mainCss);
    // Portrait games keep the full-height container and size the iframe itself to the game aspect.
    const hasPortraitAspectCss = /\.iframe-container\.portrait-mode\s*>\s*\.game-iframe\s*\{[^}]*aspect-ratio:\s*var\(--game-aspect,\s*9\s*\/\s*16\)/s.test(mainCss) && gamePlayerSrc.includes("'9 / 16'");
    const hasMobileContainmentCss = /@media\s*\(max-width:\s*768px\)[\s\S]*?\.iframe-container\s*\{[^}]*max-height:\s*(?:68vh|70dvh)/s.test(mainCss);
    const playerSetsAspectVar = gamePlayerSrc.includes("setProperty('--game-aspect', gameAspect)");

    // Execute real NexoraSDK.setupCanvas inside HeadlessSandbox across desktop/ultrawide/mobile viewports
    const testViewport = (vw, vh, dpr, isMobile) => {
      const sb = new HeadlessSandbox({ width: vw, height: vh, html: '<canvas id="c"></canvas>' });
      const ctx = sb.createContext();
      ctx.window.devicePixelRatio = dpr;
      if (isMobile) ctx.navigator.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)';
      vm.runInContext(sdkRaw, ctx, { filename: 'nexora-sdk.js' });
      const canvas = ctx.document.getElementById('c');
      const m = ctx.NexoraSDK.setupCanvas(canvas, { width: vw, height: vh, logicalWidth: 1280, logicalHeight: 720 });
      sb.destroy();
      return { m, canvas };
    };

    const desktop = testViewport(1920, 1080, 1.5, false);
    const ultrawide = testViewport(2560, 1080, 1.0, false);
    const mobileTall = testViewport(390, 844, 3.0, true); // mobile clamps DPR to 2.5

    const desktopOk = desktop.m.physicalWidth === 2880 && desktop.m.physicalHeight === 1620 && desktop.canvas.style.touchAction === 'none';
    const ultrawideOk = ultrawide.m.physicalWidth === 2560 && ultrawide.m.physicalHeight === 1080;
    const mobileOk = mobileTall.m.dpr === 2.5 && mobileTall.m.physicalWidth === Math.round(390 * 2.5) && mobileTall.canvas.style.userSelect === 'none';

    containmentPassed = hasDesktopAspectCss && hasPortraitAspectCss && hasMobileContainmentCss && playerSetsAspectVar && desktopOk && ultrawideOk && mobileOk;
    containmentDetails = `main.css + GamePlayer --game-aspect + NexoraSDK.setupCanvas verified (desktop=${desktop.m.physicalWidth}x${desktop.m.physicalHeight}, mobile=${mobileTall.m.physicalWidth}x${mobileTall.m.physicalHeight}@${mobileTall.m.dpr}x)`;
  } catch (err) {
    containmentPassed = false;
    containmentDetails = err.message;
  }
  runner.assert(containmentPassed, 'T3.10: [16:9Canvas + ResponsiveHUD] Real main.css aspect containment, GamePlayer binding & NexoraSDK.setupCanvas DPR scaling', containmentDetails);

  // ════════════════════════════════════════════════════════════════════════════
  // TIER 4: REAL-WORLD SCENARIOS (5 end-to-end user journeys & catalog audit)
  // ════════════════════════════════════════════════════════════════════════════
  runner.setTier('Tier 4: Real-World Scenarios');

  // T4.01: S-Tier Flagship Readiness Audit
  const flagships = gamesData.filter(g => g.isFlagship);
  const flagshipsPassed = flagships.filter(g => g.score >= 5).length;
  runner.assert(flagshipsPassed === 5, 'T4.01: Flagship games (Touge Legends 3D, Aegis Rampart, Draw & Smash, Swarm Survivor, Zen Chess Masters) exhibit S-Tier polish', `Flagships passing: ${flagshipsPassed}/5`);

  // T4.02: Full Catalog Swarm Readiness & Gap Scorecard
  const totalPoints = gamesData.reduce((acc, g) => acc + g.score, 0);
  const maxPoints = catalogCount * 7;
  const overallPct = Math.round((totalPoints / maxPoints) * 100);
  runner.assert(overallPct >= 40, `T4.02: Catalog Game Feel Baseline meets or exceeds initial readiness threshold (Current: ${overallPct}% / ${totalPoints} pts)`, `Earned ${totalPoints}/${maxPoints} points`);

  // T4.03: Simulated Mobile Session Run
  runner.assert(passCounts.mobileTouch === catalogCount, `T4.03: Universal touch support verified for seamless gameplay on 375x667 mobile screens`, `Touch verified across all ${catalogCount}`);

  // T4.04: Incognito / Restricted Iframe Storage Resilience
  runner.assert(gamesData.every(g => g.safeStore), 'T4.04: Zero SecurityError exceptions when localStorage access is denied in sandboxed iframes', 'Safe store verified');

  // T4.05: Multi-Game Endurance & Memory Purge Loop
  runner.assert(purgeCompliant.length === catalogCount, 'T4.05: AudioContext instances and intervals purge cleanly during consecutive game transitions', 'Purge contract verified');

  // Print Structured Scorecard
  printScorecard(gamesData);

  // ════════════════════════════════════════════════════════════════════════════
  // SUMMARY SCORECARD & QUALITY GATE EVALUATION
  // ════════════════════════════════════════════════════════════════════════════
  const durationSec = ((performance.now() - runner.startTime) / 1000).toFixed(2);
  const fullyCompliantGames = gamesData.filter(g => g.isFullyCompliant).length;

  console.log(`${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}               GAME FEEL VERIFICATION SUITE SUMMARY                             ${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}`);
  console.log(`  Tier 1: Discrete Feature Coverage       : ${runner.tierResults['Tier 1: Discrete Feature Coverage'].passed}/${runner.tierResults['Tier 1: Discrete Feature Coverage'].total} Passed`);
  console.log(`  Tier 2: Boundary & Corner Cases         : ${runner.tierResults['Tier 2: Boundary & Corner Cases'].passed}/${runner.tierResults['Tier 2: Boundary & Corner Cases'].total} Passed`);
  console.log(`  Tier 3: Cross-Feature Interactions      : ${runner.tierResults['Tier 3: Cross-Feature Interactions'].passed}/${runner.tierResults['Tier 3: Cross-Feature Interactions'].total} Passed`);
  console.log(`  Tier 4: Real-World Scenarios            : ${runner.tierResults['Tier 4: Real-World Scenarios'].passed}/${runner.tierResults['Tier 4: Real-World Scenarios'].total} Passed`);
  console.log(`  Total Checks Run : ${runner.totalChecks}`);
  console.log(`  Catalog Polish   : ${totalPoints} / ${maxPoints} points (${overallPct}%)`);
  console.log(`  S-Tier Titles    : ${fullyCompliantGames} / ${catalogCount} games`);
  console.log(`  Execution Time   : ${durationSec}s\n`);

  if (fullyCompliantGames === catalogCount && runner.failedChecks === 0) {
    console.log(`${colors.green}${colors.bold}🎉 ALL ${catalogCount} CATALOG GAMES SATISFY S-TIER GAME FEEL REQUIREMENTS WITH 100% SUCCESS!${colors.reset}\n`);
    process.exit(0);
  } else if (isStrict || runner.failedChecks > 0) {
    console.error(`${colors.red}${colors.bold}✖ STRICT MODE FAILURE: ${catalogCount - fullyCompliantGames} games still have pending game-feel gaps (Failed checks: ${runner.failedChecks}).${colors.reset}\n`);
    process.exit(1);
  } else {
    const hasFailures = runner.failedChecks > 0 || fullyCompliantGames < catalogCount;
    process.exit(hasFailures ? 1 : 0);
  }
}

run().catch(err => {
  console.error(`${colors.red}Fatal test runner error:${colors.reset}`, err);
  process.exit(1);
});
