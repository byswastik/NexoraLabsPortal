/**
 * Nexora Automated Codebase Bug-Testing Engine
 * Programmatically validates all files, structures, metadata, and compilation assets.
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { stripJsComments, stripHtmlComments } from './headless-sandbox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function collectDeclaredGlobals(jsCode, targetSet) {
  const clean = stripJsComments(jsCode);
  const declPatterns = [
    /\bclass\s+([A-Z][a-zA-Z0-9_]*)\b/g,
    /\bfunction\s*\*?\s+([A-Z][a-zA-Z0-9_]*)\b/g,
    /(?:const|let|var)\s+([A-Z][a-zA-Z0-9_]*)\b/g,
    /(?:window|global|globalThis|self)\.([A-Z][a-zA-Z0-9_]*)\s*=/g,
    /^\s*([A-Z][a-zA-Z0-9_]*)\s*=\s*(?:class|function|window\.|globalThis\.|\()/gm
  ];
  for (const re of declPatterns) {
    let m;
    while ((m = re.exec(clean)) !== null) {
      targetSet.add(m[1]);
    }
  }
  // Destructured declarations: const { Foo, Bar: Baz } = ...
  const destructRe = /(?:const|let|var)\s*\{([^}]+)\}\s*=/g;
  let dm;
  while ((dm = destructRe.exec(clean)) !== null) {
    dm[1].split(',').forEach(part => {
      const alias = part.includes(':') ? part.split(':')[1] : part;
      const ident = alias.trim().split(/[=\s]/)[0];
      if (/^[A-Z][a-zA-Z0-9_]*$/.test(ident)) targetSet.add(ident);
    });
  }
  return clean;
}

const TRADEMARKED_TITLE_RE = /(tetris|outrun|retro\s*bowl|level\s*devil|hoplite)/i;

function resolveExternalScriptPath(srcPath, gameDir) {
  let resolved;
  if (srcPath.startsWith('/')) {
    resolved = path.join(rootDir, srcPath.replace(/^\//, ''));
  } else {
    resolved = path.resolve(gameDir, srcPath);
  }
  if (!fs.existsSync(resolved)) {
    const alt = path.join(rootDir, srcPath);
    if (fs.existsSync(alt)) resolved = alt;
  }
  return resolved;
}

console.log('====================================================');
console.log('    NEXORA AUTOMATED CODEBASE BUG-TESTING ENGINE   ');
console.log('====================================================\n');

let totalTests = 0;
let failedTests = 0;
const errors = [];

function assert(condition, message) {
  totalTests++;
  if (condition) {
    // console.log(`[PASS] ${message}`);
  } else {
    failedTests++;
    console.log(`[FAIL] ${message}`);
    errors.push(message);
  }
}

function testSyntax() {
  console.log('\n--- MODULE 1: JAVASCRIPT SYNTAX INTEGRITY CHECKS ---');
  function getJsFiles(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    const list = fs.readdirSync(dir);
    for (const file of list) {
      if (file === 'node_modules' || file === 'dist' || file.startsWith('.')) continue;
      const full = path.join(dir, file);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        results = results.concat(getJsFiles(full));
      } else if (file.endsWith('.js')) {
        results.push(full);
      }
    }
    return results;
  }

  const scanDirs = [
    path.join(rootDir, 'portal'),
    path.join(rootDir, 'scripts'),
    path.join(rootDir, 'games', 'shared')
  ];
  let allJsFiles = [];
  for (const dir of scanDirs) {
    allJsFiles = allJsFiles.concat(getJsFiles(dir));
  }
  ['sw.js', 'playwright.config.js'].forEach(f => {
    const p = path.join(rootDir, f);
    if (fs.existsSync(p)) allJsFiles.push(p);
  });

  allJsFiles.forEach(fullPath => {
    const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
    try {
      execSync(`node --check "${fullPath}"`);
      assert(true, `Syntax check passed for: ${relPath}`);
    } catch (err) {
      assert(false, `Syntax error detected in ${relPath}:\n${err.message}`);
    }
  });
}

async function testDatabase() {
  console.log('\n--- MODULE 2: GAMES DATABASE SCHEMA VALIDATION ---');
  const dbPath = path.join(rootDir, 'portal/metadata/games-db.js');
  if (!fs.existsSync(dbPath)) {
    assert(false, 'Games database file missing!');
    return;
  }

  const { GAMES_DATABASE } = await import('file://' + dbPath.replace(/\\/g, '/'));
  assert(Array.isArray(GAMES_DATABASE), 'GAMES_DATABASE must be an Array');
  assert(GAMES_DATABASE.length === 16, 'GAMES_DATABASE must contain exactly 16 curated games');
  
  const ids = new Set();
  const validCategories = ['arcade', 'action', 'puzzle', 'racing'];

  GAMES_DATABASE.forEach(game => {
    const { id, title, category, creator, description, thumbnail, tags, src } = game;
    if (ids.has(id)) assert(false, `Duplicate game ID: ${id}`);
    else ids.add(id);

    assert(typeof id === 'string' && id.trim() !== '', `Game [${title}] id valid`);
    assert(typeof title === 'string' && title.trim() !== '', `Game [${id}] title valid`);
    assert(!TRADEMARKED_TITLE_RE.test(title), `Game [${id}] catalog title free of protected trademarks: "${title}"`);
    assert(validCategories.includes(category), `Game [${id}] category valid`);
    assert(typeof creator === 'string' && creator.trim() !== '', `Game [${id}] creator valid`);
    assert(typeof description === 'string' && description.length > 10, `Game [${id}] description valid`);
    assert(typeof thumbnail === 'string', `Game [${id}] thumbnail valid`);
    assert(Array.isArray(tags) && tags.length >= 2, `Game [${id}] tags valid`);
    assert(typeof src === 'string' && src.startsWith('/games/active/'), `Game [${id}] src valid`);

    const physicalHtml = path.join(rootDir, 'games/active', id, 'index.html');
    assert(fs.existsSync(physicalHtml), `Game file exists: games/active/${id}/index.html`);

    const previewWebm = path.join(rootDir, 'public/previews', `${id}.webm`);
    assert(fs.existsSync(previewWebm), `Game [${id}] real WebM hover preview exists: public/previews/${id}.webm`);

    const thumbWebp = path.join(rootDir, 'public/thumbs', `${id}.webp`);
    assert(fs.existsSync(thumbWebp), `Game [${id}] WebP thumbnail exists: public/thumbs/${id}.webp`);

    if (fs.existsSync(physicalHtml)) {
      const htmlContent = fs.readFileSync(physicalHtml, 'utf8');
      const strippedHtml = stripHtmlComments(htmlContent);
      assert(strippedHtml.includes('<meta name="viewport"'), `Game [${id}] has viewport tag`);
      assert(strippedHtml.includes('<canvas'), `Game [${id}] has canvas element`);
      assert(strippedHtml.includes('<script'), `Game [${id}] has script tag`);
      assert(/<script[^>]+src=["'][^"']*\/games\/shared\/nexora-sdk\.js["']/i.test(strippedHtml), `Game [${id}] includes universal nexora-sdk.js v2.0`);
      assert(/<link\b[^>]*href=["'][^"']*\/games\/shared\/nexora-game-ui\.css["']/i.test(strippedHtml), `Game [${id}] links shared studio stylesheet nexora-game-ui.css`);
      assert(!/Segoe UI/i.test(htmlContent), `Game [${id}] has zero Segoe UI font fallbacks (GEMINI.md Rule 8)`);

      // Resolve declared symbols/globals from actually imported <script src="..."> tags in this HTML
      const gameDir = path.dirname(physicalHtml);
      const declaredInScope = new Set();
      const srcScriptTags = [...strippedHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)];
      for (const sm of srcScriptTags) {
        const resolved = resolveExternalScriptPath(sm[1], gameDir);
        assert(fs.existsSync(resolved), `Game [${id}] external script exists on disk: ${sm[1]}`);
        if (fs.existsSync(resolved)) {
          const extCode = fs.readFileSync(resolved, 'utf8');
          collectDeclaredGlobals(extCode, declaredInScope);
        }
      }

      // Compile inline script blocks with vm.Script to catch any syntax errors in all 50 games
      const scriptBlocks = [...strippedHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
      assert(scriptBlocks.length > 0, `Game [${id}] has inline game logic script`);

      const cleanedBlocks = [];
      let compileOk = true;
      let compileErr = '';
      for (const match of scriptBlocks) {
        try {
          new vm.Script(match[1], { filename: `games/active/${id}/index.html` });
          const cleanCode = collectDeclaredGlobals(match[1], declaredInScope);
          cleanedBlocks.push(cleanCode);
        } catch (syntaxErr) {
          compileOk = false;
          compileErr = syntaxErr.message;
        }
      }
      assert(compileOk, `Game [${id}] inline JavaScript compiles cleanly${compileErr ? ': ' + compileErr : ''}`);

      // Verify all instantiated classes are genuine browser globals, local declarations, or exported by imported <script src>
      const standardWebGlobals = new Set([
        'AudioContext', 'webkitAudioContext', 'Image', 'Date', 'Set', 'Map', 'WeakMap', 'WeakSet',
        'OffscreenCanvas', 'Worker', 'Promise', 'Blob', 'FileReader', 'Uint8Array', 'Uint8ClampedArray',
        'Float32Array', 'Float64Array', 'Int8Array', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array',
        'ArrayBuffer', 'DataView', 'Path2D', 'URL', 'URLSearchParams', 'RegExp', 'Option', 'ImageData',
        'Array', 'Object', 'Function', 'Boolean', 'Number', 'String', 'Symbol', 'Error', 'TypeError',
        'RangeError', 'IntersectionObserver', 'ResizeObserver', 'MutationObserver', 'Event', 'CustomEvent', 'AbortController'
      ]);

      const combinedClean = cleanedBlocks.join('\n');
      const instantiated = [...combinedClean.matchAll(/\bnew\s+([A-Z][a-zA-Z0-9_]*)\s*\(/g)].map(m => m[1]);
      for (const className of instantiated) {
        if (standardWebGlobals.has(className)) continue;
        assert(declaredInScope.has(className), `Game [${id}] instantiates undeclared class [${className}]`);
      }

      const combinedAllScripts = combinedClean + '\n' + srcScriptTags.map(m => m[1]).join('\n');
      assert(combinedAllScripts.includes('nexora-sdk.js') || /\baddEventListener\s*\(\s*['"]message['"]/.test(combinedClean), `Game [${id}] has message listener or SDK bridge`);
      assert(combinedAllScripts.includes('nexora-sdk.js') || /\bNexoraSDK\b/.test(combinedClean) || /postMessage\s*\(/.test(combinedClean), `Game [${id}] emits portal telemetry`);

      const titleMatch = strippedHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const htmlTitle = titleMatch ? titleMatch[1].trim() : '';
      assert(!TRADEMARKED_TITLE_RE.test(htmlTitle), `Game [${id}] HTML <title> free of protected trademarks (found: "${htmlTitle}")`);
      assert(!/\b(?:window\.)?parent\.postMessage\s*\(/.test(combinedClean), `Game [${id}] uses NexoraSDK instead of raw un-nonced window.parent.postMessage`);
    }
  });
}

function testComponents() {
  console.log('\n--- MODULE 3: PORTAL COMPONENTS & TRACK 1 ARCHITECTURE CHECK ---');
  const components = [
    'Header', 'Sidebar', 'MobileNav', 'GameCard', 'Toast', 'PwaPrompt', 
    'CommandPalette', 'TouchController', 'DailyQuestsModal', 'Leaderboard', 
    'Reviews', 'ShareCardModal', 'NextGameDrawer'
  ];

  components.forEach(comp => {
    const fullPath = path.join(rootDir, 'portal/components', `${comp}.js`);
    assert(fs.existsSync(fullPath), `Component ${comp} exists`);
  });

  // Verify SDK v2.0, shared studio UI CSS & Protocol v2.0.0 upgrades
  assert(fs.existsSync(path.join(rootDir, 'games/shared/nexora-game-ui.css')), 'Shared studio stylesheet exists: games/shared/nexora-game-ui.css');
  const protocolCode = fs.readFileSync(path.join(rootDir, 'games/shared/protocol.js'), 'utf8');
  assert(protocolCode.includes("PROTOCOL_VERSION = '2.0.0'"), 'Protocol upgraded to v2.0.0');
  assert(protocolCode.includes('NEXORA_LEVEL_COMPLETE'), 'Protocol defines NEXORA_LEVEL_COMPLETE');
  assert(protocolCode.includes('NEXORA_SCREENSHOT_CAPTURED'), 'Protocol defines NEXORA_SCREENSHOT_CAPTURED');
  assert(protocolCode.includes('NEXORA_CHALLENGE_INIT'), 'Protocol defines NEXORA_CHALLENGE_INIT');

  const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
  assert(sdkCode.includes('_hookWebAudio'), 'NexoraSDK v2.0 hooks WebAudio AudioContext prototype');
  assert(sdkCode.includes('_hookRequestAnimationFrame'), 'NexoraSDK v2.0 hooks requestAnimationFrame for universal pause/resume');
  assert(sdkCode.includes('captureScreenshot'), 'NexoraSDK v2.0 implements live canvas screenshot capture');
  assert(sdkCode.includes('_handleRestartCommand'), 'NexoraSDK v2.0 implements universal restart command handler');
  assert(sdkCode.includes('levelComplete'), 'NexoraSDK v2.0 implements levelComplete telemetry');
  assert(sdkCode.includes('setSeed') && sdkCode.includes('random'), 'NexoraSDK v2.0 implements Mulberry32 seeded PRNG');

  const drawerCode = fs.readFileSync(path.join(rootDir, 'portal/components/NextGameDrawer.js'), 'utf8');
  assert(!drawerCode.includes('Auto-launching in'), 'NextGameDrawer removed hostile auto-redirect countdown');

  const shareCode = fs.readFileSync(path.join(rootDir, 'portal/components/ShareCardModal.js'), 'utf8');
  assert(shareCode.includes('createChallengeUrl') && shareCode.includes('parseChallengeFromUrl'), 'ShareCardModal supports stateless ?challenge= URLs');

  const playerCode = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert(playerCode.includes('challenge-mode-banner'), 'GamePlayer renders Challenge Mode banner');
  assert(playerCode.includes('speedrun-hud-overlay'), 'GamePlayer renders Millisecond Speedrun Split Timer HUD');
  assert(playerCode.includes('QuestManager.recordPlayTime'), 'GamePlayer wires playtime heartbeat to QuestManager');
  assert(!/id=["']mobile-fs-prompt["']/.test(playerCode), 'GamePlayer removed overlapping #mobile-fs-prompt pill (P0-5)');

  // P0-1: LevelUpModal must never assign read-only getter Node.prototype.parentNode
  const levelUpPath = path.join(rootDir, 'portal/components/LevelUpModal.js');
  const levelUpCode = fs.readFileSync(levelUpPath, 'utf8');
  assert(!/\.parentNode\s*=/.test(stripJsComments(levelUpCode)), 'LevelUpModal.js must not assign read-only getter .parentNode');
}

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripAtMediaReducedMotion(css) {
  const re = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/gi;
  let result = '';
  let lastIndex = 0;
  let match;
  while ((match = re.exec(css)) !== null) {
    result += css.slice(lastIndex, match.index);
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    lastIndex = i;
    re.lastIndex = i;
  }
  result += css.slice(lastIndex);
  return result;
}

function testStylesAndPwa() {
  console.log('\n--- MODULE 4: CSS, ZERO-!IMPORTANT, ZERO-INLINE-STYLE & PWA VALIDATION ---');
  const cssPath = path.join(rootDir, 'portal/styles/main.css');
  const layersDir = path.join(rootDir, 'portal/styles/layers');
  assert(fs.existsSync(cssPath), 'portal/styles/main.css exists');
  assert(fs.existsSync(layersDir), 'portal/styles/layers directory exists');

  let combinedCss = '';
  const cssFiles = [];
  if (fs.existsSync(cssPath)) {
    cssFiles.push(cssPath);
  }
  if (fs.existsSync(layersDir)) {
    const layerFiles = fs.readdirSync(layersDir)
      .filter(f => f.endsWith('.css'))
      .sort()
      .map(f => path.join(layersDir, f));
    assert(layerFiles.length > 0, 'portal/styles/layers contains modular cascade layer CSS files');
    cssFiles.push(...layerFiles);
  }

  for (const file of cssFiles) {
    combinedCss += '\n' + fs.readFileSync(file, 'utf8');
  }

  assert(combinedCss.includes('--bg-canvas'), 'Modular CSS defines --bg-canvas master surface token');
  assert(combinedCss.includes('[data-theme="oled"]'), 'Modular CSS defines [data-theme="oled"] Midnight OLED theme');

  // Zero !important Guardrail (GEMINI.md Rule 10)
  const importantOffenders = [];
  for (const file of cssFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    let stripped = stripCssComments(fs.readFileSync(file, 'utf8'));
    stripped = stripped.replace(/\.hidden\s*,\s*\[hidden\]\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/gi, '');
    stripped = stripAtMediaReducedMotion(stripped);
    const remaining = stripped.match(/!important/gi);
    if (remaining && remaining.length > 0) {
      importantOffenders.push(`${rel} (${remaining.length})`);
    }
  }
  assert(
    importantOffenders.length === 0,
    `Zero !important Guardrail: 0 disallowed !important declarations remain${importantOffenders.length ? ' (offenders: ' + importantOffenders.join(', ') + ')' : ''}`
  );

  // Zero Inline Layout style="..." Guardrail (GEMINI.md Rule 10)
  const portalTemplateFiles = [
    'portal/components/Header.js',
    'portal/components/GameCard.js',
    'portal/components/Footer.js',
    'portal/components/MobileNav.js',
    'portal/pages/Home.js',
    'portal/pages/Category.js',
    'portal/pages/Favorites.js',
    'portal/pages/Search.js',
    'portal/pages/Tag.js',
    'portal/pages/NotFound.js',
    'portal/pages/Legal.js',
    'portal/pages/GamePlayer.js',
    'portal/components/ConsentBanner.js',
    'portal/components/CommandPalette.js',
    'portal/components/DailyQuestsModal.js',
    'portal/components/PwaPrompt.js',
    'portal/components/ShareCardModal.js',
    'portal/components/Leaderboard.js',
    'portal/components/Reviews.js',
    'portal/components/NextGameDrawer.js'
  ];

  const inlineStyleOffenders = [];
  for (const relPath of portalTemplateFiles) {
    const fullPath = path.join(rootDir, relPath);
    assert(fs.existsSync(fullPath), `Portal template file exists: ${relPath}`);
    if (!fs.existsSync(fullPath)) continue;
    const cleanJs = stripJsComments(fs.readFileSync(fullPath, 'utf8'));
    const styleAttrRe = /\bstyle\s*=\s*(["'])([\s\S]*?)\1/g;
    let m;
    while ((m = styleAttrRe.exec(cleanJs)) !== null) {
      const decls = m[2].split(';').map(s => s.trim()).filter(Boolean);
      const onlyCssVars = decls.length > 0 && decls.every(d => /^--[a-zA-Z0-9_-]+\s*:/.test(d));
      if (!onlyCssVars) {
        inlineStyleOffenders.push(`${relPath}: style="${m[2].slice(0, 60)}"`);
      }
    }
  }
  assert(
    inlineStyleOffenders.length === 0,
    `Zero Inline Layout style="..." Guardrail across 20 portal templates${inlineStyleOffenders.length ? ' (offenders: ' + inlineStyleOffenders.slice(0, 5).join('; ') + ')' : ''}`
  );

  const manifestPath = path.join(rootDir, 'public', 'manifest.webmanifest');
  assert(fs.existsSync(manifestPath), 'manifest.webmanifest exists');
  assert(!fs.existsSync(path.join(rootDir, 'public', 'manifest.json')), 'Duplicate public/manifest.json deleted');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert(manifest.name && manifest.icons?.length >= 2, 'manifest has valid name and icons');
  }
  const swPath = path.join(rootDir, 'sw.js');
  assert(fs.existsSync(swPath), 'sw.js exists');
  assert(!fs.existsSync(path.join(rootDir, 'public', 'sw.js')), 'Duplicate public/sw.js deleted');
  if (fs.existsSync(swPath)) {
    const swCode = fs.readFileSync(swPath, 'utf8');
    assert(swCode.includes('PRECACHE_ALL_GAMES'), 'sw.js supports PRECACHE_ALL_GAMES for 100% offline play');
    assert(!/og-image\.jpg|icon-512\.png|icon-maskable-512\.png|manifest\.json|nexora-audio\.js|nexora-juice\.js|nexora-touch\.js|rapier3d-compat\.mjs/.test(swCode),
      'sw.js precache excludes bloated og-image/512px icons, manifest.json, rapier3d, and dead shared modules');
  }
}

function testProductionSync() {
  console.log('\n--- MODULE 5: PRODUCTION BUILD INTEGRITY CHECKS ---');
  const distDir = path.join(rootDir, 'dist');
  assert(fs.existsSync(distDir), '/dist folder exists');
  if (!fs.existsSync(distDir)) return;

  assert(!fs.existsSync(path.join(distDir, 'games', 'templates')), 'dist/games/templates must NOT leak into production build');
  assert(!fs.existsSync(path.join(distDir, 'manifest.json')), 'dist/manifest.json must not exist');
  assert(fs.existsSync(path.join(distDir, 'manifest.webmanifest')), 'dist/manifest.webmanifest exists');

  const distPrivacy = path.join(distDir, 'privacy', 'index.html');
  assert(fs.existsSync(distPrivacy), 'dist/privacy/index.html exists');
  if (fs.existsSync(distPrivacy)) {
    const privHtml = fs.readFileSync(distPrivacy, 'utf8');
    assert(privHtml.includes('nexoraplay.pages.dev') && privHtml.includes('zero programmatic third-party ad networks'),
      'dist/privacy/index.html matches LegalView & SITE_CONFIG');
    assert(!/nexoraplay\.com|privacy@nexoraplay\.com|privacy-conscious ad networks/i.test(privHtml),
      'dist/privacy/index.html free of stale domain/email/ad-network contradictions');
  }

  const criticalDistFiles = [
    'dist/index.html',
    'dist/sitemap.xml',
    'dist/robots.txt',
    'dist/sw.js',
    'dist/_routes.json',
    'dist/previews/neon-drift-3d.webm',
    'dist/games/shared/nexora-sdk.js',
    'dist/games/shared/protocol.js'
  ];

  criticalDistFiles.forEach(file => {
    assert(fs.existsSync(path.join(rootDir, file)), `Production build sync: ${file}`);
  });
}

async function run() {
  try {
    testSyntax();
    await testDatabase();
    testComponents();
    testStylesAndPwa();
    testProductionSync();

    console.log('\n====================================================');
    console.log('                   TEST REPORT SUMMARY              ');
    console.log('====================================================');
    console.log(`TOTAL SUITE CHECKS COMPLETED: ${totalTests}`);
    console.log(`SUCCESSFUL CHECKS: ${totalTests - failedTests}`);
    console.log(`DETECTED BUGS / FAILURES: ${failedTests}`);
    
    if (failedTests > 0) {
      console.log('\n❌ DETECTED BUG LOGS:');
      errors.forEach((err, idx) => {
        console.log(`  ${idx + 1}. [BUG] ${err}`);
      });
      process.exit(1);
    } else {
      console.log(`\nAutomated Codebase Contract Checks: All ${totalTests} checks passed. Visual audit required for release readiness per GEMINI.md Rule 1.`);
      process.exit(0);
    }
  } catch (err) {
    console.error('\n❌ Unhandled exception during testing cycle:', err);
    process.exit(1);
  }
}

run();
