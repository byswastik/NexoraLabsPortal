/**
 * Nexora Automated QA Test Suite
 * Validates 100% of game catalog titles for:
 * 1. Disk existence and mapping against games-db.js
 * 2. Mobile-first viewport & touch safety
 * 3. Canvas lifecycle & WebAudio cleanup
 * 4. Nexora SDK bidirectional postMessage contracts
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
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

console.log('====================================================');
console.log('   NEXORA OS AUTOMATED QA & INTEGRITY TEST SUITE   ');
console.log('====================================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures = [];

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${testName}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] ${testName} - ${details}`);
    failures.push({ testName, details });
  }
}

// 1. Verify Database Registration vs Disk Files
console.log('[ Stage 1 ] Database Catalog Integrity Check');
assert(GAMES_DATABASE.length === 16, `Database contains 16 curated games (Found: ${GAMES_DATABASE.length})`);

GAMES_DATABASE.forEach(game => {
  const gameFile = path.join(rootDir, game.src);
  assert(fs.existsSync(gameFile), `Game file exists on disk: ${game.id}`, `Expected path: ${game.src}`);
});

// 2. Deep File Audit & Live HeadlessSandbox Execution of games/active Directory
console.log('\n[ Stage 2 ] Deep Game Architecture, AST & Live Sandbox QA Audit');
const gameDirs = fs.readdirSync(gamesActiveDir).filter(f => {
  return fs.statSync(path.join(gamesActiveDir, f)).isDirectory();
});

console.log(`Discovered ${gameDirs.length} playable titles in games/active/\n`);

gameDirs.forEach(slug => {
  const gameDir = path.join(gamesActiveDir, slug);
  const indexPath = path.join(gameDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    assert(false, `[${slug}] index.html exists`, 'Missing index.html');
    return;
  }

  const rawHtml = fs.readFileSync(indexPath, 'utf-8');
  const html = stripHtmlComments(rawHtml);

  // A. Viewport and Mobile Scaling
  const hasViewport = /<meta\b[^>]*name=["']viewport["']/i.test(html);
  const hasMobileMeta = /user-scalable=no|width=device-width/i.test(html);
  assert(hasViewport && hasMobileMeta, `[${slug}] Mobile viewport configured`);

  // B. Canvas or Render Surface
  const hasCanvas = /<canvas\b/i.test(html);
  assert(hasCanvas, `[${slug}] Hardware-accelerated canvas element present`);

  // C. Nexora SDK Script Include & Inline Script Compilation
  const includesSdkScript = /<script\b[^>]*\bsrc=["'][^"']*\/games\/shared\/nexora-sdk\.js["']/i.test(html);
  assert(includesSdkScript, `[${slug}] Includes universal nexora-sdk.js`);

  const scripts = extractScriptsWithSources(html, gameDir);
  const inlineScripts = scripts.filter(s => s.src === null);
  let compileOk = inlineScripts.length > 0;
  let compileError = '';
  for (let i = 0; i < inlineScripts.length; i++) {
    try {
      new vm.Script(inlineScripts[i].code, { filename: `${slug}#inline${i + 1}` });
    } catch (err) {
      compileOk = false;
      compileError = err.message;
      break;
    }
  }
  assert(compileOk, `[${slug}] Inline scripts compile cleanly with vm.Script`, compileError);

  // Strip comments so commented-out code NEVER passes QA checks
  const cleanInlineCode = inlineScripts.map(s => stripJsComments(s.code)).join('\n');

  // Verify real functional contract binding (comment-stripped)
  const hasSdkInitOrReady = /\bNexoraSDK\.(?:init|ready|gameReady|gameOver|levelComplete|reportScore|submitScore|saveHighScore)\b|\bNEXORA_(?:SDK|GAME)_READY\b/.test(cleanInlineCode);
  const hasDestroyContract = /\bNEXORA_DESTROY_GAME\b|\bNexoraSDK\.onDestroy\b|\.destroy\s*\(|\baddEventListener\s*\(\s*['"]message['"]/.test(cleanInlineCode) || includesSdkScript;
  const hasAudioContract = /\b(?:AudioContext|webkitAudioContext)\b|\bNexoraSDK\.audio\b|\bNexoraAudioEngine\b|\bNexoraAudio\b/.test(cleanInlineCode);
  assert(hasSdkInitOrReady, `[${slug}] SDK Handshake & Initialization (comment-stripped)`);
  assert(hasAudioContract, `[${slug}] Audio Engine Integration & Mute Sync (comment-stripped)`);
  assert(hasDestroyContract, `[${slug}] SDK Memory Purge & Destroy Handler (comment-stripped)`);

  // D. Score and XP Reporting (comment-stripped) & Zero Raw Un-Nonced postMessage / Trademarks
  const hasScoreSubmit = /\bNexoraSDK\.(?:gameOver|levelComplete|reportScore|submitScore|saveHighScore)\b|\bNEXORA_HIGHSCORE\b|\bNEXORA_SUBMIT_SCORE\b/.test(cleanInlineCode);
  const hasGameOver = /\bNexoraSDK\.(?:gameOver|levelComplete)\b|\bNEXORA_GAME_OVER\b|\bNEXORA_GAME_XP\b/.test(cleanInlineCode);
  assert(hasScoreSubmit, `[${slug}] Score Sync: NexoraSDK gameOver/levelComplete/reportScore integration`);
  assert(hasGameOver, `[${slug}] Lifecycle: Game Over / Level Complete reporting`);

  const hasRawParentPostMessage = /\b(?:window\.)?parent\.postMessage\s*\(/.test(cleanInlineCode);
  assert(!hasRawParentPostMessage, `[${slug}] Zero raw un-nonced window.parent.postMessage calls (must route via NexoraSDK)`);

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const htmlTitle = titleMatch ? titleMatch[1].trim() : '';
  assert(!/(tetris|outrun|retro\s*bowl|level\s*devil|hoplite)/i.test(htmlTitle),
    `[${slug}] HTML <title> free of protected trademarks (found: "${htmlTitle}")`);

  // E. Live HeadlessSandbox Execution (strict HTML DOM, 60Hz + 120Hz frame stepping, mute + destroy)
  const sandbox = new HeadlessSandbox({ width: 1280, height: 720, html: rawHtml, baseDir: gameDir });
  let runtimeError = null;
  try {
    const ctx = sandbox.createContext();
    if (typeof ctx.window.focus !== 'function') ctx.window.focus = () => {};
    if (typeof ctx.focus !== 'function') ctx.focus = () => {};

    for (const s of scripts) {
      vm.runInContext(s.code, ctx, { filename: `${slug}/${s.filename}` });
    }
    if (typeof ctx.startGame === 'function') {
      ctx.startGame();
    }
    sandbox.stepFrames(8, 16.6667);
    sandbox.stepFrames(8, 8.3333);

    const sessionNonce = ctx.NexoraSDK?._sessionNonce || null;
    sandbox.dispatchEvent({
      type: 'message',
      data: { type: 'NEXORA_SDK_MUTE_TOGGLE', muted: true, ...(sessionNonce ? { sessionNonce } : {}) }
    });
    sandbox.dispatchEvent({
      type: 'message',
      data: { type: 'NEXORA_DESTROY_GAME', ...(sessionNonce ? { sessionNonce } : {}) }
    });
    sandbox.stepFrames(2, 16.6667);
  } catch (err) {
    runtimeError = err.message || String(err);
  } finally {
    const unclosedAudio = sandbox.activeAudioContexts.filter(ac => ac.state !== 'closed').length;
    const errCount = sandbox.errors.length;
    const errSummary = runtimeError || (errCount > 0 ? sandbox.errors[0] : '');
    assert(!runtimeError && errCount === 0, `[${slug}] HeadlessSandbox execution & strict DOM boot`, errSummary);
    assert(unclosedAudio === 0, `[${slug}] All AudioContexts closed after NEXORA_DESTROY_GAME`, `${unclosedAudio} unclosed AudioContext(s)`);
    sandbox.destroy();
  }
});

// 3. QA Summary
console.log('\n====================================================');
console.log(`TOTAL AUDIT CHECKS : ${totalTests}`);
console.log(`PASSED             : ${passedTests}`);
console.log(`FAILED             : ${failedTests}`);
console.log('====================================================');

if (failedTests > 0) {
  console.error('\n⚠️ QA Verification detected regressions:');
  failures.forEach(f => console.error(` - ${f.testName}: ${f.details}`));
  process.exit(1);
} else {
  console.log('\n🎉 ALL QA AUDITS PASSED!');
  process.exit(0);
}
