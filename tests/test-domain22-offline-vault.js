import fs from 'fs';
import assert from 'assert';
import vm from 'vm';

console.log('Testing Domain 22: Offline Vault, Service Worker & PWA Architecture...');

// 1. Verify sw.js & public/sw.js
['sw.js', 'public/sw.js'].forEach((swPath) => {
  const sw = fs.readFileSync(swPath, 'utf8');
  new vm.Script(sw);
  assert(sw.includes('ignoreSearch: true'), `${swPath} must match game packages using ignoreSearch: true`);
  assert(sw.includes('nexora-games-v1'), `${swPath} must decouple GAMES_CACHE from portal shell versions`);
  assert(sw.includes('PRECACHE_ALL_GAMES'), `${swPath} must support PRECACHE_ALL_GAMES`);
  assert(sw.includes('SYNC_OFFLINE_VAULT'), `${swPath} must support SYNC_OFFLINE_VAULT`);
  assert(sw.includes('matter.min.js'), `${swPath} must precache matter.min.js`);
  assert(sw.includes('nexora-audio.js'), `${swPath} must precache nexora-audio.js`);
  assert(sw.includes('nexora-juice.js'), `${swPath} must precache nexora-juice.js`);
  assert(sw.includes('nexora-touch.js'), `${swPath} must precache nexora-touch.js`);
  assert(sw.includes('AbortController'), `${swPath} must protect navigation from Lie-Fi with AbortController timeout`);

  // Hardened 4-Tier Partitioned Cache Model (DEF-P0-02)
  assert(sw.includes('SHARED_CACHE'), `${swPath} must declare SHARED_CACHE partition`);
  assert(sw.includes('THUMBS_CACHE'), `${swPath} must declare THUMBS_CACHE partition`);
  assert(sw.includes('trimThumbnails'), `${swPath} must isolate thumbnail pruning from core app scripts`);

  // Background Revalidation event.waitUntil lock (DEF-P0-01)
  assert(sw.includes('event.waitUntil(networkFetch)'), `${swPath} must wrap Stale-While-Revalidate network fetch in event.waitUntil`);

  // iOS Safari 50MB Quota Guardrail (DEF-P1-05)
  assert(sw.includes('safeCachePut'), `${swPath} must route cache writes through safeCachePut`);
  assert(sw.includes('QuotaExceededError'), `${swPath} must catch QuotaExceededError`);

  // Non-Corrupting MIME Fallbacks (DEF-P1-04)
  assert(sw.includes('image/png'), `${swPath} must return non-corrupting PNG fallback for images`);
  assert(sw.includes('application/json'), `${swPath} must return non-corrupting JSON fallback for json requests`);
});
console.log('✔ sw.js and public/sw.js integrity verified');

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
assert(pwa.includes('minimal-ui'), 'PwaPrompt must recognize minimal-ui in isStandaloneMode');
assert(pwa.includes('fullscreen'), 'PwaPrompt must recognize fullscreen in isStandaloneMode');
console.log('✔ PwaPrompt.js verified');

// 4. Verify prefetcher.js
const prefetcherModule = await import('../portal/utils/prefetcher.js');
const prefetcher = fs.readFileSync('portal/utils/prefetcher.js', 'utf8');
assert(typeof prefetcherModule.Prefetcher.syncAllGames === 'function', 'Prefetcher must implement syncAllGames for catalog pre-caching');
assert(prefetcher.includes('matter.min.js'), 'Prefetcher must include matter.min.js in syncAllGames');
console.log('✔ portal/utils/prefetcher.js verified');

// 5. Verify manifest.webmanifest and manifest.json
['public/manifest.webmanifest', 'public/manifest.json'].forEach((manifestPath) => {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert(manifest.id, `${manifestPath} must specify unique id`);
  assert(manifest.display_override, `${manifestPath} must specify display_override`);
  assert(manifest.shortcuts && manifest.shortcuts.length >= 3, `${manifestPath} must specify app shortcuts`);
  
  // Verify offline vault shortcut
  const offlineShortcut = manifest.shortcuts.find(s => s.url.includes('filter=offline'));
  assert(offlineShortcut, `${manifestPath} must include filter=offline shortcut`);

  // Verify maskable icon references
  const maskableIcon = manifest.icons.find(i => i.purpose && i.purpose.includes('maskable'));
  assert(maskableIcon, `${manifestPath} must specify a maskable icon`);
  const iconPath = 'public' + maskableIcon.src;
  assert(fs.existsSync(iconPath), `${manifestPath} maskable icon path must exist on disk: ${iconPath}`);
});
console.log('✔ public/manifest.webmanifest and manifest.json verified');

// 6. Verify Home.js offline filter and shortcut routing
const homeSource = fs.readFileSync('portal/pages/Home.js', 'utf8');
assert(homeSource.includes('pill-filter-offline'), 'Home.js must render offline vault filter pill');
assert(homeSource.includes("cat === 'offline'"), 'Home.js must implement offline category filtering');
assert(homeSource.includes("filter=offline"), 'Home.js must handle ?filter=offline routing');
console.log('✔ portal/pages/Home.js offline filter and routing verified');

// 7. Verify vite.config.js production bundle injection
const viteSource = fs.readFileSync('vite.config.js', 'utf8');
assert(viteSource.includes('assetsDir'), 'vite.config.js must inspect assetsDir for production bundles');
assert(viteSource.includes('PRECACHE_SHELL'), 'vite.config.js must inject production bundles into PRECACHE_SHELL');
console.log('✔ vite.config.js production bundle injection verified');

console.log('\nAll Domain 22 test verifications passed cleanly!');
