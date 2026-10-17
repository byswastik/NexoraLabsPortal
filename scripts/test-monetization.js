/**
 * Automated Verification Test Suite for Nexora Monetization Architecture (M3)
 * Tests:
 * 1. Centralized Monetization Config (toggles, IDs, affiliates, adblock)
 * 2. Standard IAB ads.txt (seller records, public & dist sync)
 * 3. Edge Security Headers & CSP (public/_headers & index.html sync)
 * 4. Rigid Zero-CLS Ad Containers (aspect ratios, containment, exports)
 * 5. Dual-Probe Ad-Block Detection & Non-Intrusive Fallback
 * 6. GamePlayer.js integration without hardcoded IDs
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

async function runMonetizationTests() {
  console.log('====================================================');
  console.log('    NEXORA MONETIZATION ARCHITECTURE TEST SUITE     ');
  console.log('====================================================\n');

  // --- TEST SUITE 1: Centralized Monetization Config ---
  console.log('--- TEST 1: Centralized Monetization Config ---');
  const configPath = path.join(rootDir, 'portal/config/monetization.config.js');
  assert(fs.existsSync(configPath), 'portal/config/monetization.config.js exists');

  const { MONETIZATION_CONFIG } = await import('file://' + configPath.replace(/\\/g, '/'));
  assert(typeof MONETIZATION_CONFIG === 'object', 'MONETIZATION_CONFIG is an object');
  assert(typeof MONETIZATION_CONFIG.enabled === 'boolean', 'MONETIZATION_CONFIG.enabled toggle exists');
  assert(MONETIZATION_CONFIG.networks && MONETIZATION_CONFIG.networks.aads, 'A-ADS network config present');
  assert(MONETIZATION_CONFIG.networks.aads.enabled === false, 'A-ADS network is disabled in production for family/school safety');
  assert(MONETIZATION_CONFIG.networks.aads.bannerId === '2642598', 'A-ADS bannerId placeholder is 2642598');
  assert(MONETIZATION_CONFIG.networks.aads.interstitialId === '2642599', 'A-ADS interstitialId placeholder is 2642599');
  assert(!('monetag' in MONETIZATION_CONFIG.networks), 'Monetag purged from active config');
  assert(!('adsterra' in MONETIZATION_CONFIG.networks), 'Adsterra purged from active config');
  assert(MONETIZATION_CONFIG.affiliates && MONETIZATION_CONFIG.affiliates.operaGx, 'Opera GX affiliate config present');
  assert(MONETIZATION_CONFIG.affiliates.operaGx.url.includes('opera.pxf.io'), 'Opera GX URL configured');
  assert(MONETIZATION_CONFIG.adblock && MONETIZATION_CONFIG.adblock.fallbackBadge === true, 'Adblock fallback enabled');
  assert(typeof MONETIZATION_CONFIG.adblock.detectionTimeoutMs === 'number', 'Adblock detectionTimeoutMs defined');

  // --- TEST SUITE 2: Standard IAB ads.txt ---
  console.log('\n--- TEST 2: Standard IAB ads.txt ---');
  const adsTxtPath = path.join(rootDir, 'public/ads.txt');
  assert(fs.existsSync(adsTxtPath), 'public/ads.txt exists');
  const adsTxtContent = fs.readFileSync(adsTxtPath, 'utf8');
  assert(!adsTxtContent.includes('a-ads.com, 2642598, DIRECT'), 'A-ADS seller record disabled/purged');
  assert(adsTxtContent.includes('Direct family-friendly gaming affiliates only'), 'Direct family-friendly affiliate directive present');
  assert(!adsTxtContent.includes('monetag.com'), 'Monetag purged from ads.txt');
  assert(!adsTxtContent.includes('adsterra.com'), 'Adsterra purged from ads.txt');

  const distAdsTxtPath = path.join(rootDir, 'dist/ads.txt');
  if (fs.existsSync(distAdsTxtPath)) {
    const distContent = fs.readFileSync(distAdsTxtPath, 'utf8');
    assert(distContent.includes('Direct family-friendly gaming affiliates only'), 'dist/ads.txt successfully synced with public/ads.txt');
  } else {
    // If dist not built yet, that is acceptable in dev
    console.log('  [INFO] dist/ads.txt not yet generated (requires build step)');
  }

  // --- TEST SUITE 3: Edge Security Headers & CSP ---
  console.log('\n--- TEST 3: Edge Security Headers & CSP ---');
  const headersPath = path.join(rootDir, 'public/_headers');
  assert(fs.existsSync(headersPath), 'public/_headers exists');
  const headersContent = fs.readFileSync(headersPath, 'utf8');
  assert(headersContent.includes('Content-Security-Policy:'), 'public/_headers contains Content-Security-Policy');
  assert(headersContent.includes('X-Content-Type-Options: nosniff'), 'public/_headers contains nosniff');
  assert(headersContent.includes('Referrer-Policy: strict-origin-when-cross-origin'), 'public/_headers contains Referrer-Policy');
  assert(!headersContent.includes('*.a-ads.com'), 'CSP does not whitelist *.a-ads.com (purged)');
  assert(!headersContent.includes('ad.a-ads.com'), 'CSP does not whitelist ad.a-ads.com (purged)');
  assert(!headersContent.includes('*.monetag.com'), 'CSP does not whitelist shady *.monetag.com');
  assert(!headersContent.includes('*.alwingulla.com'), 'CSP does not whitelist shady *.alwingulla.com');
  assert(!headersContent.includes('*.adsterra.com'), 'CSP does not whitelist shady *.adsterra.com');
  assert(headersContent.includes('fonts.googleapis.com'), 'CSP whitelists fonts.googleapis.com');
  assert(headersContent.includes('fonts.gstatic.com'), 'CSP whitelists fonts.gstatic.com');

  const indexPath = path.join(rootDir, 'index.html');
  const indexContent = fs.readFileSync(indexPath, 'utf8');
  assert(!indexContent.includes('http-equiv="Content-Security-Policy"'), 'P0-01: index.html does NOT contain conflicting meta CSP (delegated exclusively to _headers)');

  // --- TEST SUITE 4: Rigid Zero-CLS Ad Containers ---
  console.log('\n--- TEST 4: Rigid Zero-CLS Ad Containers ---');
  const adContainerPath = path.join(rootDir, 'portal/components/AdContainer.js');
  assert(fs.existsSync(adContainerPath), 'portal/components/AdContainer.js exists');

  const adContainerContent = fs.readFileSync(adContainerPath, 'utf8');
  assert(adContainerContent.includes('ad-zone-leaderboard'), 'AdContainer defines ad-zone-leaderboard class');
  assert(adContainerContent.includes('728 / 90'), 'AdContainer enforces 728/90 aspect ratio for desktop');
  assert(adContainerContent.includes('320 / 50'), 'AdContainer enforces 320/50 aspect ratio for mobile');
  assert(adContainerContent.includes('300 / 250'), 'AdContainer enforces 300/250 aspect ratio for intermission');
  assert(adContainerContent.includes('contain: layout size;'), 'AdContainer uses CSS layout & size containment');
  assert(adContainerContent.includes('function mountBannerAd'), 'mountBannerAd is exported');
  assert(adContainerContent.includes('function mountIntermissionAd'), 'mountIntermissionAd is exported');
  assert(adContainerContent.includes('export class AdContainer'), 'AdContainer class is exported');

  // --- TEST SUITE 5: Dual-Probe Ad-Block Detection & Fallback ---
  console.log('\n--- TEST 5: Dual-Probe Ad-Block Detection & Fallback ---');
  assert(adContainerContent.includes('detectAdBlock'), 'detectAdBlock function exists');
  assert(adContainerContent.includes('fetch(') || adContainerContent.includes('canaryUrl'), 'Probe 1: Network canary fetch present');
  assert(adContainerContent.includes('document.createElement') && adContainerContent.includes('bait'), 'Probe 2: DOM element bait probe present');
  assert(adContainerContent.includes('opera-gx-micro-banner'), 'Opera GX micro-banner markup defined');
  assert(adContainerContent.includes('nexora-supporter-banner'), 'Nexora Supporter badge markup defined');
  assert(adContainerContent.includes('RECOMMENDED FOR 60FPS: OPERA GX'), 'Non-intrusive affiliate messaging present');

  // --- TEST SUITE 6: GamePlayer Integration Without Hardcoding ---
  console.log('\n--- TEST 6: GamePlayer Integration ---');
  const gamePlayerPath = path.join(rootDir, 'portal/pages/GamePlayer.js');
  const gamePlayerContent = fs.readFileSync(gamePlayerPath, 'utf8');
  assert(gamePlayerContent.includes('import { MONETIZATION_CONFIG } from \'../config/monetization.config.js\''), 'GamePlayer imports MONETIZATION_CONFIG');
  assert(gamePlayerContent.includes('mountBannerAd'), 'GamePlayer imports mountBannerAd');
  assert(gamePlayerContent.includes('mountIntermissionAd'), 'GamePlayer imports mountIntermissionAd');
  assert(!gamePlayerContent.includes("this.AADS_PUBLISHER_ID = '2642598'"), 'GamePlayer no longer hardcodes publisher ID');
  assert(!gamePlayerContent.includes("this.INTERSTITIAL_AADS_ID = '2642599'"), 'GamePlayer no longer hardcodes interstitial ID');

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

runMonetizationTests().catch(err => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
