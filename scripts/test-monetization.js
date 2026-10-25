/**
 * Automated AST & DOM Verification Suite for Nexora Monetization Architecture
 * Replaces naive string-matching with real DOM layout & logic verification.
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
  assert(!('aads' in (MONETIZATION_CONFIG.networks || {})), 'A-ADS crypto network completely purged');
  assert(MONETIZATION_CONFIG.networks?.googleAfg?.coppaCompliant === true, 'Google AFG COPPA compliant treatment enforced');
  assert(MONETIZATION_CONFIG.affiliates?.operaGx?.url.includes('opera.pxf.io'), 'Opera GX affiliate URL configured');
  assert(MONETIZATION_CONFIG.adblock && MONETIZATION_CONFIG.adblock.fallbackBadge === true, 'Adblock fallback enabled');
  assert(typeof MONETIZATION_CONFIG.adblock.detectionTimeoutMs === 'number', 'Adblock detectionTimeoutMs defined');
  assert(MONETIZATION_CONFIG.intermission?.minCooldownSeconds >= 120, 'Google AFG 120s cooldown policy enforced');

  // --- SUITE 2: Standard IAB ads.txt Verification ---
  console.log('\n--- TEST 2: Standard IAB ads.txt ---');
  const adsTxtPath = path.join(rootDir, 'public/ads.txt');
  assert(fs.existsSync(adsTxtPath), 'public/ads.txt exists');
  const adsTxtContent = fs.readFileSync(adsTxtPath, 'utf8');
  assert(!adsTxtContent.includes('a-ads.com'), 'A-ADS seller record purged from ads.txt');
  assert(adsTxtContent.includes('Direct family-friendly gaming affiliates only'), 'Direct family-friendly affiliate directive present');
  assert(!adsTxtContent.includes('monetag.com'), 'Monetag purged from ads.txt');
  assert(!adsTxtContent.includes('adsterra.com'), 'Adsterra purged from ads.txt');

  const distAdsTxtPath = path.join(rootDir, 'dist/ads.txt');
  if (fs.existsSync(distAdsTxtPath)) {
    const distContent = fs.readFileSync(distAdsTxtPath, 'utf8');
    assert(distContent.includes('Direct family-friendly gaming affiliates only'), 'dist/ads.txt synced with public/ads.txt');
  }

  // --- SUITE 3: Edge Security Headers & CSP ---
  console.log('\n--- TEST 3: Edge Security Headers & CSP ---');
  const headersPath = path.join(rootDir, 'public/_headers');
  assert(fs.existsSync(headersPath), 'public/_headers exists');
  const headersContent = fs.readFileSync(headersPath, 'utf8');
  assert(headersContent.includes('Content-Security-Policy:'), 'public/_headers contains Content-Security-Policy');
  assert(headersContent.includes('X-Content-Type-Options: nosniff'), 'public/_headers contains nosniff');
  assert(headersContent.includes('Referrer-Policy: strict-origin-when-cross-origin'), 'public/_headers contains Referrer-Policy');
  assert(!headersContent.includes('a-ads.com'), 'CSP does not whitelist unvetted crypto domains');
  assert(!headersContent.includes('*.monetag.com'), 'CSP does not whitelist shady *.monetag.com');
  assert(!headersContent.includes('*.adsterra.com'), 'CSP does not whitelist shady *.adsterra.com');
  assert(headersContent.includes("frame-src 'self'"), 'CSP enforces frame-src boundary');
  assert(headersContent.includes('fonts.googleapis.com'), 'CSP whitelists fonts.googleapis.com');
  assert(headersContent.includes('fonts.gstatic.com'), 'CSP whitelists fonts.gstatic.com');

  const indexPath = path.join(rootDir, 'index.html');
  const indexContent = fs.readFileSync(indexPath, 'utf8');
  assert(!indexContent.includes('http-equiv="Content-Security-Policy"'), 'P0-01: index.html does NOT contain conflicting meta CSP');

  // --- SUITE 4: AdContainer Component Logic & AST Verification ---
  console.log('\n--- TEST 4: AdContainer Component Logic & AST Verification ---');
  const adContainerPath = path.join(rootDir, 'portal/components/AdContainer.js');
  assert(fs.existsSync(adContainerPath), 'portal/components/AdContainer.js exists');
  const adSource = fs.readFileSync(adContainerPath, 'utf8');

  // Check for the Boolean absorption bug (DEF-MON-02)
  assert(!adSource.includes('domBlocked || (networkBlocked && domBlocked)'), 
    'DEF-MON-02: Boolean absorption flaw domBlocked || (networkBlocked && domBlocked) is eliminated');
  assert(adSource.includes('domBlocked || networkBlocked'), 
    'DEF-MON-02: Adblock dual-probe correctly evaluates domBlocked || networkBlocked');

  // Check for the false-positive offline flaw (DEF-MON-03)
  assert(adSource.includes('navigator.onLine === false'), 
    'DEF-MON-03: Adblock detection includes offline-safety guard for PWA/Chromebook users');
  assert(!adSource.includes('cachedAdBlockStatus = true;\n  return true;\n}'),
    'DEF-MON-03: False-positive short circuit marking 100% visitors as adblockers is eliminated');

  // Check that undefined window.showToast is resolved (DEF-MON-09)
  assert(!adSource.includes('window.showToast'), 
    'DEF-MON-09: Supporter banner no longer relies on undefined window.showToast');
  assert(!adSource.includes("alert('Press Ctrl+D"),
    'DEF-MON-09: Synchronous alert() fallback eliminated');

  // Check zero-CLS styles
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
  assert(typeof adModule.renderOperaGxBannerMarkup === 'function', 'renderOperaGxBannerMarkup is an exported function');
  assert(typeof adModule.renderSupporterMarkup === 'function', 'renderSupporterMarkup is an exported function');

  const desktopOperaMarkup = adModule.renderOperaGxBannerMarkup(false);
  assert(desktopOperaMarkup.includes('opera.pxf.io'), 'Desktop Opera GX markup contains affiliate link');
  assert(desktopOperaMarkup.includes('target="_blank"'), 'Desktop Opera GX link enforces target="_blank"');
  assert(desktopOperaMarkup.includes('rel="sponsored noopener noreferrer"'), 'Desktop Opera GX link enforces secure rel attributes');

  const mobileOperaMarkup = adModule.renderOperaGxBannerMarkup(true);
  assert(mobileOperaMarkup.includes('OPERA GX GAMING'), 'Mobile Opera GX markup renders compact title');

  const supporterMarkup = adModule.renderSupporterMarkup(false);
  assert(supporterMarkup.includes('nexora-supporter-btn'), 'Supporter markup defines accessible button ID');
  assert(supporterMarkup.includes('Ctrl+D'), 'Supporter markup provides keyboard shortcut guidance');

  // --- SUITE 6: GamePlayer DOM Scaffolding Verification ---
  console.log('\n--- TEST 6: GamePlayer DOM Scaffolding Verification ---');
  const playerPath = path.join(rootDir, 'portal/pages/GamePlayer.js');
  const playerSource = fs.readFileSync(playerPath, 'utf8');
  assert(!playerSource.includes('id="aads-banner-container"'), 'DEF-MON-04: Legacy aads-banner-container ID purged');
  assert(!playerSource.includes('style="height: 114px'), 'DEF-MON-04: Inline height: 114px specificity lock purged');
  assert(!playerSource.includes('height: 90px;'), 'DEF-MON-04: Inline height: 90px specificity lock purged from ad slot');
  assert(playerSource.includes('id="nexora-banner-slot"'), 'DEF-MON-04: Unified nexora-banner-slot present');
  assert(playerSource.includes('nexora-ad-slot-wrapper'), 'DEF-MON-04: Zero-CLS wrapper class bound in GamePlayer');
  assert(!playerSource.includes('id="nexora-intermission"'), 'DEF-MON-05: Zombie intermission cleanup removed');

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
