import fs from 'fs';
import assert from 'assert';
import vm from 'vm';

console.log('Testing Domain 22: Offline Vault, Service Worker & PWA Architecture...');

// 1. Verify sw.js
const sw = fs.readFileSync('sw.js', 'utf8');
new vm.Script(sw);
assert(sw.includes('ignoreSearch: true'), 'sw.js must match game packages using ignoreSearch: true');
assert(sw.includes('nexora-games-v1'), 'sw.js must decouple GAMES_CACHE from portal shell versions');
assert(sw.includes('PRECACHE_ALL_GAMES'), 'sw.js must support PRECACHE_ALL_GAMES');
assert(sw.includes('SYNC_OFFLINE_VAULT'), 'sw.js must support SYNC_OFFLINE_VAULT');
assert(sw.includes('matter.min.js'), 'sw.js must precache matter.min.js');
assert(sw.includes('nexora-audio.js'), 'sw.js must precache nexora-audio.js');
assert(sw.includes('nexora-juice.js'), 'sw.js must precache nexora-juice.js');
assert(sw.includes('nexora-touch.js'), 'sw.js must precache nexora-touch.js');
assert(sw.includes('AbortController'), 'sw.js must protect navigation from Lie-Fi with AbortController timeout');
console.log('✔ sw.js integrity verified');

// 2. Verify offline.html & public/offline.html
['offline.html', 'public/offline.html'].forEach(filePath => {
  const offline = fs.readFileSync(filePath, 'utf8');
  assert(!/LOCAL OFFLINE PROTOCOL ENGAGED|Matrix Offline Mode|REBOOT MATRIX/i.test(offline), `${filePath} must be free of AI sci-fi jargon`);
  assert(offline.includes('target="_top"'), `${filePath} must prevent nested iframe inception with target="_top"`);
  assert(offline.includes('AudioContext'), `${filePath} must include procedural audio synthesis`);
  assert(offline.includes('OFFLINE ARCADE MODE'), `${filePath} must feature human arcade terminology`);
});
console.log('✔ offline.html and public/offline.html verified');

// 3. Verify PwaPrompt.js
const pwaModule = await import('../portal/components/PwaPrompt.js');
const pwa = fs.readFileSync('portal/components/PwaPrompt.js', 'utf8');
assert(pwa.includes('nexora_pwa_snooze_until'), 'PwaPrompt must implement 7-day snooze rather than permanent dismissal');
assert(pwa.includes('Escape'), 'PwaPrompt must handle Escape key dismissal and listener cleanup');
assert(typeof pwaModule.showIosSafariSheet === 'function', 'PwaPrompt must support iOS Safari Add to Home Screen instructions');
assert(typeof pwaModule.canInstallPwa === 'function', 'PwaPrompt must export canInstallPwa helper');
console.log('✔ PwaPrompt.js verified');

// 4. Verify prefetcher.js
const prefetcherModule = await import('../portal/utils/prefetcher.js');
const prefetcher = fs.readFileSync('portal/utils/prefetcher.js', 'utf8');
assert(typeof prefetcherModule.Prefetcher.syncAllGames === 'function', 'Prefetcher must implement syncAllGames for catalog pre-caching');
assert(prefetcher.includes('matter.min.js'), 'Prefetcher must include matter.min.js in syncAllGames');
console.log('✔ portal/utils/prefetcher.js verified');

// 5. Verify manifest.webmanifest
const manifest = JSON.parse(fs.readFileSync('public/manifest.webmanifest', 'utf8'));
assert(manifest.id, 'manifest must specify unique id');
assert(manifest.display_override, 'manifest must specify display_override');
assert(manifest.shortcuts && manifest.shortcuts.length >= 3, 'manifest must specify app shortcuts');
console.log('✔ public/manifest.webmanifest verified');

console.log('\nAll Domain 22 test verifications passed cleanly!');
