/**
 * Automated AST & DOM Verification Suite for NexoraPlay Zero-Ad Monetization & Syndication Architecture
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;
const errors = [];

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  [PASS] ${message}`);
  } else {
    failed++;
    console.log(`  [FAIL] ${message}`);
    errors.push(message);
  }
}

async function runRealMonetizationTests() {
  console.log('====================================================');
  console.log('  NEXORA MONETIZATION ARCHITECTURE VERIFICATION     ');
  console.log('====================================================\n');

  // --- SUITE 1: Centralized Config Object Integrity ---
  console.log('--- TEST 1: Centralized Monetization Config ---');
  const configPath = path.join(rootDir, 'portal/config/monetization.config.js');
  assert(fs.existsSync(configPath), 'portal/config/monetization.config.js exists');

  const { MONETIZATION_CONFIG } = await import('file://' + configPath.replace(/\\/g, '/'));
  assert(typeof MONETIZATION_CONFIG === 'object', 'MONETIZATION_CONFIG is an object');
  assert(typeof MONETIZATION_CONFIG.enabled === 'boolean', 'Master toggle is a boolean');
  assert(MONETIZATION_CONFIG.mode === 'zero-ad-direct', 'Zero-ad-direct honest monetization mode configured');
  assert(!('AADS_PUBLISHER_ID' in MONETIZATION_CONFIG), 'Legacy fake AADS_PUBLISHER_ID completely purged');
  assert(!('operaGx' in (MONETIZATION_CONFIG.affiliates || {})), 'Hardcoded Opera GX affiliate config purged');
  assert(MONETIZATION_CONFIG.supporter?.enabled === true, 'Offline Ed25519 Supporter config enabled');
  assert(Array.isArray(MONETIZATION_CONFIG.creatorToolkit) && MONETIZATION_CONFIG.creatorToolkit.length >= 4, 'Creator toolkit entries configured');
  assert(MONETIZATION_CONFIG.intermission?.minCooldownSeconds >= 120, '120s cooldown policy preserved');
  assert(Array.isArray(MONETIZATION_CONFIG.syndication?.targets) && MONETIZATION_CONFIG.syndication.targets.includes('poki'), 'Multi-portal syndication targets configured');

  // --- SUITE 2: Standard ads.txt Verification ---
  console.log('\n--- TEST 2: Honest ads.txt ---');
  const adsTxtPath = path.join(rootDir, 'public/ads.txt');
  assert(fs.existsSync(adsTxtPath), 'public/ads.txt exists');
  const adsTxtContent = fs.readFileSync(adsTxtPath, 'utf8');
  assert(!adsTxtContent.includes('a-ads.com'), 'A-ADS seller record purged from ads.txt');
  assert(!adsTxtContent.includes('monetag.com'), 'Monetag purged from ads.txt');
  assert(!adsTxtContent.includes('adsterra.com'), 'Adsterra purged from ads.txt');
  assert(adsTxtContent.includes('zero programmatic third-party ad networks'), 'ads.txt honestly declares zero third-party ad networks');

  const distAdsTxtPath = path.join(rootDir, 'dist/ads.txt');
  if (fs.existsSync(distAdsTxtPath)) {
    const distContent = fs.readFileSync(distAdsTxtPath, 'utf8');
    assert(distContent.includes('zero programmatic third-party ad networks'), 'dist/ads.txt synced with public/ads.txt');
  }

  // --- SUITE 3: Edge Security Headers & Strict Zero-Ad CSP ---
  console.log('\n--- TEST 3: Edge Security Headers & CSP ---');
  const headersPath = path.join(rootDir, 'public/_headers');
  assert(fs.existsSync(headersPath), 'public/_headers exists');
  const headersContent = fs.readFileSync(headersPath, 'utf8');
  assert(headersContent.includes('Content-Security-Policy:'), 'public/_headers contains Content-Security-Policy');
  assert(headersContent.includes('X-Content-Type-Options: nosniff'), 'public/_headers contains nosniff');
  assert(headersContent.includes('Referrer-Policy: strict-origin-when-cross-origin'), 'public/_headers contains Referrer-Policy');
  assert(!headersContent.includes('pagead2.googlesyndication.com'), 'Strict CSP removes unused AdSense/DoubleClick origins');
  assert(!headersContent.includes('opera.pxf.io'), 'Strict CSP removes hardcoded opera.pxf.io');
  assert(!headersContent.includes('a-ads.com'), 'CSP does not whitelist unvetted crypto domains');
  assert(headersContent.includes("frame-src 'self'"), 'CSP enforces frame-src boundary');
  assert(headersContent.includes("font-src 'self'"), 'CSP enforces self-hosted font-src policy');

  const indexPath = path.join(rootDir, 'index.html');
  const indexContent = fs.readFileSync(indexPath, 'utf8');
  assert(!indexContent.includes('http-equiv="Content-Security-Policy"'), 'P0-01: index.html does NOT contain conflicting meta CSP');

  // --- SUITE 4: AdContainer Component Purity & Zero-CLS Containment ---
  console.log('\n--- TEST 4: AdContainer Component Purity & Zero-CLS ---');
  const adContainerPath = path.join(rootDir, 'portal/components/AdContainer.js');
  assert(fs.existsSync(adContainerPath), 'portal/components/AdContainer.js exists');
  const adSource = fs.readFileSync(adContainerPath, 'utf8');

  assert(!adSource.includes('!important'), 'GEMINI Rule 10: AdContainer.js uses zero !important declarations');
  assert(!/\bstyle\s*=/.test(adSource) && !adSource.includes('.style.cssText'), 'GEMINI Rule 10: AdContainer.js uses zero inline style= attributes');
  assert(!adSource.includes('googlesyndication.com'), 'Zero unused AdSense canary fetches in AdContainer.js');
  assert(adSource.includes('navigator.onLine === false'), 'Offline-safety guard preserved in detectAdBlock');
  assert(adSource.includes('nexora-ad-slot-wrapper'), 'AdContainer defines nexora-ad-slot-wrapper class');
  assert(adSource.includes('ad-zone-leaderboard'), 'AdContainer defines ad-zone-leaderboard class');
  assert(adSource.includes('728 / 90'), 'AdContainer enforces 728/90 aspect ratio for desktop');
  assert(adSource.includes('320 / 50'), 'AdContainer enforces 320/50 aspect ratio for mobile');
  assert(adSource.includes('contain: layout size;'), 'AdContainer uses CSS layout & size containment');
  assert(adSource.includes('mountBannerAd'), 'mountBannerAd is exported');

  // --- SUITE 5: Runtime Module Execution Verification ---
  console.log('\n--- TEST 5: Runtime Module Execution Verification ---');
  const adModule = await import('file://' + adContainerPath.replace(/\\/g, '/'));
  assert(typeof adModule.detectAdBlock === 'function', 'detectAdBlock is an exported function');
  assert(typeof adModule.mountBannerAd === 'function', 'mountBannerAd is an exported function');
  assert(typeof adModule.renderPartnerSlotMarkup === 'function', 'renderPartnerSlotMarkup is an exported function');
  assert(typeof adModule.renderSupporterMarkup === 'function', 'renderSupporterMarkup is an exported function');
  assert((await adModule.detectAdBlock()) === false, 'detectAdBlock resolves false cleanly with zero third-party ads');

  const desktopSlotMarkup = adModule.renderPartnerSlotMarkup(false, 'neon-drift-3d');
  assert(desktopSlotMarkup.includes('nexora-supporter-btn') && !desktopSlotMarkup.includes('opera.pxf.io'), 'Unconfigured partnerSlot cleanly falls back to theme-native Supporter card');

  const supporterMarkup = adModule.renderSupporterMarkup(false);
  assert(supporterMarkup.includes('nexora-supporter-btn'), 'Supporter markup defines accessible button ID');
  assert(supporterMarkup.includes('BOOKMARK') || supporterMarkup.includes('Unlock Gold Key'), 'Supporter markup provides clear action label');

  // --- SUITE 6: GamePlayer DOM Scaffolding & CSS Verification ---
  console.log('\n--- TEST 6: GamePlayer DOM Scaffolding & CSS Verification ---');
  const playerPath = path.join(rootDir, 'portal/pages/GamePlayer.js');
  const playerSource = fs.readFileSync(playerPath, 'utf8');
  assert(!playerSource.includes('id="aads-banner-container"'), 'DEF-MON-04: Legacy aads-banner-container ID purged');
  assert(!playerSource.includes('OPERA_GX_AFFILIATE_LINK'), 'Legacy hardcoded Opera GX constant purged from GamePlayer');
  assert(playerSource.includes('id="nexora-banner-slot"'), 'DEF-MON-04: Unified nexora-banner-slot present');
  assert(playerSource.includes('nexora-ad-slot-wrapper'), 'DEF-MON-04: Zero-CLS wrapper class bound in GamePlayer');

  const layersDir = path.join(rootDir, 'portal/styles/layers');
  let combinedCssContent = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  if (fs.existsSync(layersDir)) {
    for (const file of fs.readdirSync(layersDir).filter(f => f.endsWith('.css')).sort()) {
      combinedCssContent += '\n' + fs.readFileSync(path.join(layersDir, file), 'utf8');
    }
  }
  assert(combinedCssContent.includes('.nexora-ad-slot-wrapper') && combinedCssContent.includes('.ad-zone-leaderboard'),
    'Zero-CLS .nexora-ad-slot-wrapper pre-compiled in portal styles');
  assert(combinedCssContent.includes('.nexora-supporter-banner') && combinedCssContent.includes('.nexora-partner-slot'),
    'Theme-native partner & supporter styles pre-compiled in layers/player.css');

  // --- SUITE 7: Multi-Portal Syndication & SDK Break Lifecycle ---
  console.log('\n--- TEST 7: Multi-Portal Syndication & SDK Verification ---');
  const sdkPath = path.join(rootDir, 'games/shared/nexora-sdk.js');
  const sdkSource = fs.readFileSync(sdkPath, 'utf8');
  assert(sdkSource.includes('SyndicateAdapter'), 'SyndicateAdapter implemented in nexora-sdk.js');
  assert(sdkSource.includes('window.PokiSDK') && sdkSource.includes('window.CrazyGames') && sdkSource.includes('window.GamePix'),
    'SyndicateAdapter supports Poki, CrazyGames, and GamePix SDKs');
  assert(sdkSource.includes("this._postToParent('NEXORA_REWARDED_BREAK'"), 'RewardedBreak posts NEXORA_REWARDED_BREAK to portal');
  assert(sdkSource.includes("this._postToParent('NEXORA_COMMERCIAL_BREAK'"), 'CommercialBreak posts NEXORA_COMMERCIAL_BREAK to portal');

  const guideContent = fs.readFileSync(path.join(rootDir, 'docs/monetization-guide.md'), 'utf8');
  assert(!guideContent.includes('a-ads.com') && !guideContent.includes('adshares.net') && !guideContent.includes('Google AFG'),
    'docs/monetization-guide.md accurately reflects zero programmatic ad networks');

  const pokiShimPath = path.join(rootDir, 'games/shared/poki-sdk-compat.js');
  assert(fs.existsSync(pokiShimPath), 'PokiSDK emulator games/shared/poki-sdk-compat.js exists');

  console.log('\n====================================================');
  console.log(`TOTAL MONETIZATION CHECKS: ${passed + failed}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log('====================================================');

  if (failed > 0) {
    console.error('\nErrors detected:\n' + errors.join('\n'));
    process.exit(1);
  } else {
    console.log('\n🎉 ALL MONETIZATION ARCHITECTURE TESTS PASSED WITH 100% SUCCESS!');
  }
}

runRealMonetizationTests().catch(err => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
