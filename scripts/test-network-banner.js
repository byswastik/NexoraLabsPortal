/**
 * The ad network's banners: only filled-in banner units show, only after the player allows
 * advertising, always in a sandboxed frame that cannot reach the page or move it.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window = globalThis.window || {};
const { networkUnit, liveNetworkUnit, hasBannerNetwork, renderNetworkBanner } = await import('../portal/components/NetworkBanner.js');
const { MONETIZATION_CONFIG } = await import('../portal/config/monetization.config.js');

let passed = 0;
async function check(name, fn) { await fn(); passed++; console.log(`✔ [PASS] ${name}`); }

const cfg = (unit) => ({ enabled: true, bannerNetwork: { units: { leaderboard: { width: 728, height: 90, ...unit } } } });
const GOOD = { key: 'abcdef0123456789abcdef0123456789', src: '//www.example-ads.com/abcdef0123456789abcdef0123456789/invoke.js' };

await check('the shipped config has no network units, so no network banner shows', () => {
  assert.equal(hasBannerNetwork(MONETIZATION_CONFIG), false);
  for (const s of ['leaderboard', 'rectangle', 'mobile']) assert.equal(networkUnit(s), null);
});

await check('a unit needs a sane key, a banner size and an https script address', () => {
  assert.equal(networkUnit('leaderboard', cfg(GOOD)).src, 'https://www.example-ads.com/abcdef0123456789abcdef0123456789/invoke.js');
  assert.equal(networkUnit('leaderboard', cfg({ ...GOOD, key: 'bad key"><script>' })), null);
  assert.equal(networkUnit('leaderboard', cfg({ ...GOOD, src: 'http://www.example-ads.com/x.js' })), null);
  assert.equal(networkUnit('leaderboard', cfg({ ...GOOD, src: 'javascript:alert(1)' })), null);
  assert.equal(networkUnit('leaderboard', cfg({ ...GOOD, src: 'https://user:pw@www.example-ads.com/x.js' })), null);
  assert.equal(networkUnit('leaderboard', { ...cfg(GOOD), bannerNetwork: { units: { leaderboard: { ...GOOD, width: 160, height: 600 } } } }), null, 'only the three banner sizes');
  assert.equal(networkUnit('leaderboard', { ...cfg(GOOD), enabled: false }), null, 'the master switch turns it off');
});

await check('nothing shows until the player allows advertising', () => {
  assert.equal(liveNetworkUnit('leaderboard', { config: cfg(GOOD), allowed: false }), null);
  assert.ok(liveNetworkUnit('leaderboard', { config: cfg(GOOD), allowed: true }));
  window.NexoraConsent = { hasConsent: () => { throw new Error('storage blocked'); } };
  assert.equal(liveNetworkUnit('leaderboard', { config: cfg(GOOD) }), null, 'a failing consent check shows nothing');
});

await check('the banner frame is sandboxed with no same-origin rights and no way to move the page', () => {
  const html = renderNetworkBanner(networkUnit('leaderboard', cfg(GOOD)));
  const sandbox = html.match(/sandbox="([^"]*)"/)[1].split(/\s+/);
  assert.deepEqual(sandbox.sort(), ['allow-popups', 'allow-popups-to-escape-sandbox', 'allow-scripts']);
  assert.doesNotMatch(html, /allow-same-origin|allow-top-navigation|allow-forms/);
  assert.match(html, /src="\/ad\/frame\/#k=abcdef/);
  assert.match(html, /class="network-banner-label"/);
  assert.equal(renderNetworkBanner(null), '');
});

await check('the frame page loads only its own files and has its own policy', () => {
  const page = fs.readFileSync('public/ad/frame/index.html', 'utf8');
  assert.doesNotMatch(page, /<script>(?!<)/, 'no inline script in the frame page');
  const headers = fs.readFileSync('public/_headers', 'utf8');
  const block = headers.split('\n/ad/*\n')[1].split('\n\n')[0];
  assert.match(block, /Content-Security-Policy: default-src 'none'/);
  assert.match(block, /frame-ancestors 'self'/);
  assert.match(block, /X-Robots-Tag: noindex/);
  assert.match(block, /; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox/, 'the page is sandboxed even when opened on its own');
  assert.doesNotMatch(block, /sandbox[^\n]*allow-same-origin/);
  const js = fs.readFileSync('public/ad/frame/frame.js', 'utf8');
  assert.match(js, /protocol !== 'https:'/);
  assert.match(js, /self\.origin !== 'null' \|\| window\.top === window\) return;/, 'the frame script refuses to run outside a sandboxed frame');
});

console.log(`SUMMARY: ${passed} network banner checks passed.`);
