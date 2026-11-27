import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { i18n, NexoraI18n, SUPPORTED_LOCALES, DEFAULT_LOCALE, TRANSLATIONS, t } from '../portal/utils/i18n.js';
import { Router } from '../portal/router/router.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('--- RUNNING DOMAIN 26 i18n & RTL VERIFICATION SUITE ---');

// 1. Verify 8 core locales exist
const expectedLocales = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja'];
expectedLocales.forEach(loc => {
  assert(SUPPORTED_LOCALES[loc], `Missing supported locale: ${loc}`);
  assert(TRANSLATIONS[loc], `Missing translations dictionary for: ${loc}`);
});
console.log('✓ All 8 supported locales present in SUPPORTED_LOCALES and TRANSLATIONS.');

// 2. Verify Arabic is RTL
assert.strictEqual(SUPPORTED_LOCALES.ar.dir, 'rtl', 'Arabic must have dir="rtl"');
i18n.setLocale('ar');
assert.strictEqual(i18n.isRTL(), true, 'isRTL() must return true for Arabic');
assert.strictEqual(i18n.getDirection(), 'rtl', 'getDirection() must return "rtl" for Arabic');
i18n.setLocale('en');
assert.strictEqual(i18n.isRTL(), false, 'isRTL() must return false for English');
assert.strictEqual(i18n.getDirection(), 'ltr', 'getDirection() must return "ltr" for English');
console.log('✓ RTL direction handling validated for Arabic and English.');

// 3. Verify core keys across all 8 languages
const requiredKeys = [
  'navigation.dashboard', 'navigation.collection', 'navigation.arcade',
  'navigation.action', 'navigation.puzzle', 'navigation.racing',
  'header.quests', 'header.shuffle', 'header.install', 'header.search_placeholder',
  'hud.mute', 'hud.reload', 'hud.fullscreen', 'hud.theater', 'hud.lights_out',
  'hud.share', 'hud.back_to_dashboard',
  'modals.quests_title', 'modals.challenge_title', 'modals.install_title', 'modals.cookie_title',
  'labels.new_record', 'labels.game_over', 'labels.try_again', 'labels.level', 'labels.score'
];

expectedLocales.forEach(loc => {
  i18n.setLocale(loc);
  requiredKeys.forEach(k => {
    const val = i18n.t(k);
    assert(val && val !== k, `Missing translation for ${k} in locale ${loc}`);
  });
});
console.log(`✓ All ${requiredKeys.length} required keys verified across all 8 languages (${requiredKeys.length * 8} checks).`);

// 4. Shorthand lookups
i18n.setLocale('es');
assert.strictEqual(i18n.t('dashboard'), 'Panel');
assert.strictEqual(i18n.t('game_over'), 'Fin del Juego');
assert.strictEqual(i18n.t('try_again'), 'Intentar de Nuevo');
console.log('✓ Shorthand flat key lookups validated.');

// 5. Pluralization & Interpolation
i18n.setLocale('en');
const singular = i18n.t('quests_modal.shields', { count: 1 });
const plural = i18n.t('quests_modal.shields', { count: 5 });
assert.strictEqual(singular, '1 Shield');
assert.strictEqual(plural, '5 Shields');

const interpolated = i18n.t('quests_modal.active_streak', { count: 7 });
assert.strictEqual(interpolated, '7-Day Active Login Streak');
console.log('✓ CLDR pluralization and safe parameter interpolation validated.');

// 6. Router locale path decomposition
const dummyMount = { innerHTML: '' };
const router = new Router([], dummyMount);

const testCases = [
  { input: '/es/game/cyber-runner', expectedLocale: 'es', expectedClean: '/game/cyber-runner' },
  { input: '/ar/category/racing', expectedLocale: 'ar', expectedClean: '/category/racing' },
  { input: '/pt-br/tag/multiplayer', expectedLocale: 'pt-br', expectedClean: '/tag/multiplayer' },
  { input: '/de', expectedLocale: 'de', expectedClean: '/' },
  { input: '/game/cyber-runner', expectedLocale: 'en', expectedClean: '/game/cyber-runner' },
  { input: '/', expectedLocale: 'en', expectedClean: '/' }
];

testCases.forEach(tc => {
  const result = router._decomposeLocalePath(tc.input);
  assert.strictEqual(result.locale, tc.expectedLocale, `Locale mismatch for ${tc.input}: expected ${tc.expectedLocale}, got ${result.locale}`);
  assert.strictEqual(result.cleanPath, tc.expectedClean, `CleanPath mismatch for ${tc.input}: expected ${tc.expectedClean}, got ${result.cleanPath}`);
});
console.log('✓ Router _decomposeLocalePath validated across 6 path variations.');

// 7. Router localizePath
assert.strictEqual(router.localizePath('/game/cyber-runner', 'es'), '/es/game/cyber-runner');
assert.strictEqual(router.localizePath('/game/cyber-runner', 'en'), '/game/cyber-runner');
assert.strictEqual(router.localizePath('/', 'ar'), '/ar');
assert.strictEqual(router.localizePath('/', 'en'), '/');
console.log('✓ Router localizePath validated.');

// 8. Verify sitemap.xml multi-locale hreflang annotations
const sitemapPath = path.join(rootDir, 'public', 'sitemap.xml');
assert(fs.existsSync(sitemapPath), 'public/sitemap.xml must exist');
const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');

assert(sitemapXml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'), 'Sitemap must declare xmlns:xhtml namespace');
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="x-default"'), 'Sitemap must contain x-default alternates');

expectedLocales.forEach(loc => {
  assert(sitemapXml.includes(`hreflang="${loc}"`), `Sitemap must include hreflang="${loc}"`);
});

// Check homepage hreflang cluster
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="es" href="https://nexoraplay.com/es" />'));
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="ar" href="https://nexoraplay.com/ar" />'));
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="ja" href="https://nexoraplay.com/ja" />'));

// Check game hreflang cluster
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="es" href="https://nexoraplay.com/es/game/cyber-drifter-2099" />'));
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="ar" href="https://nexoraplay.com/ar/game/cyber-drifter-2099" />'));

console.log('✓ Sitemap XML multi-locale hreflang annotations fully verified.');

// 9. Verify CSS Logical Properties and [dir="rtl"] in main.css
const cssPath = path.join(rootDir, 'portal', 'styles', 'main.css');
const cssContent = fs.readFileSync(cssPath, 'utf8');

assert(cssContent.includes('[dir="rtl"]'), 'main.css must contain [dir="rtl"] rules');
assert(cssContent.includes('border-inline-end'), 'main.css must use border-inline-end');
assert(cssContent.includes('padding-inline-start'), 'main.css must use padding-inline-start');
assert(cssContent.includes('inset-inline-end'), 'main.css must use inset-inline-end');
assert(cssContent.includes('.header-lang-dropdown'), 'main.css must contain header-lang-dropdown styles');
console.log('✓ CSS Logical Properties and RTL styling verified in main.css.');

// 10. Verify ShareCardModal typography stack and font loading barrier
const shareCardPath = path.join(rootDir, 'portal', 'components', 'ShareCardModal.js');
const shareCardContent = fs.readFileSync(shareCardPath, 'utf8');

assert(shareCardContent.includes('Noto Sans Arabic'), 'ShareCardModal must include Noto Sans Arabic in font stack');
assert(shareCardContent.includes('Noto Sans JP'), 'ShareCardModal must include Noto Sans JP in font stack');
assert(shareCardContent.includes('ctx.direction'), 'ShareCardModal must configure ctx.direction');
assert(shareCardContent.includes('document.fonts.load'), 'ShareCardModal must await document.fonts.load');
console.log('✓ ShareCardModal typography stack and BiDi direction verified.');

// 11. Verify Real Multi-Locale Pre-rendered Filesystem Presence (DEF-12-01 & DEF-26-01)
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  const verifiedLocales = ['es', 'ar', 'ja', 'de', 'fr', 'pt-br', 'tr'];
  verifiedLocales.forEach(loc => {
    const locHome = path.join(distDir, loc, 'index.html');
    assert(fs.existsSync(locHome), `Localized home route must exist on disk: dist/${loc}/index.html`);
    const locGame = path.join(distDir, loc, 'game', 'cyber-drifter-2099', 'index.html');
    assert(fs.existsSync(locGame), `Localized game route must exist on disk: dist/${loc}/game/cyber-drifter-2099/index.html`);
  });
  console.log('✓ Physical existence of localized pre-rendered HTML routes validated (no phantom 404s).');
}

// 12. Verify Media Play Button Invariant in RTL Mode (DEF-26-02 / DEF-26-04)
assert(
  !cssContent.match(/\[dir="rtl"\][^{]*\.btn-carousel-play\s+svg[^}]*transform:\s*scaleX\(-1\)/),
  'Play button (▶) must NEVER be inverted into a rewind icon (◀) in RTL'
);
assert(
  cssContent.includes('.btn-carousel-play svg') && cssContent.includes('transform: none !important'),
  'Play button must be explicitly protected with transform: none in RTL'
);
console.log('✓ Media play button preservation in RTL validated.');

// 13. Verify Visible FAQ Section in Pre-Rendered Game HTML (DEF-12-02)
const gameHtmlPath = path.join(rootDir, 'dist', 'game', 'cyber-runner', 'index.html');
if (fs.existsSync(gameHtmlPath)) {
  const gameHtml = fs.readFileSync(gameHtmlPath, 'utf8');
  assert(gameHtml.includes('Frequently Asked Questions'), 'Pre-rendered HTML must contain visible Frequently Asked Questions section');
  assert(gameHtml.includes('How do you play'), 'Pre-rendered HTML must contain visible Question 1 text matching FAQPage schema');
  assert(gameHtml.includes('free to play without download?'), 'Pre-rendered HTML must contain visible Question 2 text matching FAQPage schema');
  assert(gameHtml.includes('offline on school Chromebook or mobile?'), 'Pre-rendered HTML must contain visible Question 3 text matching FAQPage schema');
  assert(gameHtml.includes('width="400" height="300"'), 'Pre-rendered thumbnail must specify natural 400x300 dimensions (DEF-SEO-09)');
  console.log('✓ Visible FAQ text alignment with FAQPage structured data schema verified.');
}

// 14. Verify robots.txt Crawler Rendering Directives (DEF-12-01 / DEF-SEO-03)
const robotsPath = path.join(rootDir, 'public', 'robots.txt');
assert(fs.existsSync(robotsPath), 'public/robots.txt must exist');
const robotsContent = fs.readFileSync(robotsPath, 'utf8');
assert(!robotsContent.includes('Disallow: /games/\n'), 'robots.txt must NOT disallow /games/ block (breaks noindex & WRS rendering)');
assert(robotsContent.includes('Allow: /games/active/'), 'robots.txt must explicitly allow /games/active/ for Googlebot Chromium WRS');
assert(robotsContent.includes('Allow: /assets/'), 'robots.txt must explicitly allow /assets/');
console.log('✓ robots.txt crawler accessibility and WRS rendering directives verified.');

console.log('\n======================================================');
console.log('ALL DOMAIN 26 i18n & RTL SUITE TESTS PASSED PERFECTLY!');
console.log('======================================================\n');
