import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { i18n, NexoraI18n, SUPPORTED_LOCALES, DEFAULT_LOCALE, TRANSLATIONS, t } from '../portal/utils/i18n.js';
import { Router } from '../portal/router/router.js';
import vm from 'vm';
import { buildLists, GAME_LANGS } from '../scripts/build-game-lang.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('--- RUNNING DOMAIN 26 i18n & RTL VERIFICATION SUITE ---');

// 1. Verify 8 core locales exist
const expectedLocales = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];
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

// 3. Verify core keys across all 9 languages
const requiredKeys = [
  'navigation.dashboard', 'navigation.collection', 'navigation.arcade',
  'navigation.action', 'navigation.puzzle', 'navigation.racing',
  'header.quests', 'header.install', 'header.search_placeholder',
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
console.log(`✓ All ${requiredKeys.length} required keys verified across all 9 languages (${requiredKeys.length * 9} checks).`);

// 4. Shorthand lookups
i18n.setLocale('es');
assert.strictEqual(i18n.t('dashboard'), 'Inicio');
assert.strictEqual(i18n.t('game_over'), 'Fin del juego');
assert.strictEqual(i18n.t('try_again'), 'Intentar de nuevo');
console.log('✓ Shorthand flat key lookups validated.');

// 5. Pluralization & Interpolation
i18n.setLocale('en');
const singular = i18n.t('quests_modal.shields', { count: 1 });
const plural = i18n.t('quests_modal.shields', { count: 5 });
assert.strictEqual(singular, '1 streak shield');
assert.strictEqual(plural, '5 streak shields');

const interpolated = i18n.t('quests_modal.active_streak', { count: 7 });
assert.strictEqual(interpolated, '7-day streak');
console.log('✓ CLDR pluralization and safe parameter interpolation validated.');

// 6. Router locale path decomposition
const dummyMount = { innerHTML: '' };
const router = new Router([], dummyMount);

const testCases = [
  { input: '/es/game/neon-drift-3d', expectedLocale: 'es', expectedClean: '/game/neon-drift-3d' },
  { input: '/ar/category/racing', expectedLocale: 'ar', expectedClean: '/category/racing' },
  { input: '/pt-br/tag/multiplayer', expectedLocale: 'pt-br', expectedClean: '/tag/multiplayer' },
  { input: '/de', expectedLocale: 'de', expectedClean: '/' },
  { input: '/game/neon-drift-3d', expectedLocale: 'en', expectedClean: '/game/neon-drift-3d' },
  { input: '/', expectedLocale: 'en', expectedClean: '/' }
];

testCases.forEach(tc => {
  const result = router._decomposeLocalePath(tc.input);
  assert.strictEqual(result.locale, tc.expectedLocale, `Locale mismatch for ${tc.input}: expected ${tc.expectedLocale}, got ${result.locale}`);
  assert.strictEqual(result.cleanPath, tc.expectedClean, `CleanPath mismatch for ${tc.input}: expected ${tc.expectedClean}, got ${result.cleanPath}`);
});
console.log('✓ Router _decomposeLocalePath validated across 6 path variations.');

// 7. Router localizePath
assert.strictEqual(router.localizePath('/game/neon-drift-3d', 'es'), '/es/game/neon-drift-3d');
assert.strictEqual(router.localizePath('/game/neon-drift-3d', 'en'), '/game/neon-drift-3d');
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
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="es" href="https://nexoraplay.pages.dev/es" />'));
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="ar" href="https://nexoraplay.pages.dev/ar" />'));
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="ja" href="https://nexoraplay.pages.dev/ja" />'));

// Check game hreflang cluster
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="es" href="https://nexoraplay.pages.dev/es/game/cyber-drifter-2099" />'));
assert(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="ar" href="https://nexoraplay.pages.dev/ar/game/cyber-drifter-2099" />'));

console.log('✓ Sitemap XML multi-locale hreflang annotations fully verified.');

// 9. Verify CSS Logical Properties and [dir="rtl"] across modular portal stylesheets
const cssPath = path.join(rootDir, 'portal', 'styles', 'main.css');
const layersDir = path.join(rootDir, 'portal', 'styles', 'layers');
let cssContent = fs.readFileSync(cssPath, 'utf8');
if (fs.existsSync(layersDir)) {
  for (const file of fs.readdirSync(layersDir).filter(f => f.endsWith('.css')).sort()) {
    cssContent += '\n' + fs.readFileSync(path.join(layersDir, file), 'utf8');
  }
}

assert(cssContent.includes('[dir="rtl"]'), 'Modular portal styles must contain [dir="rtl"] rules');
assert(cssContent.includes('border-inline-end'), 'Modular portal styles must use border-inline-end');
assert(cssContent.includes('padding-inline-start'), 'Modular portal styles must use padding-inline-start');
assert(cssContent.includes('inset-inline-end'), 'Modular portal styles must use inset-inline-end');
assert(cssContent.includes('.header-lang-dropdown'), 'Modular portal styles must contain header-lang-dropdown styles');
console.log('✓ CSS Logical Properties and RTL styling verified across modular layers.');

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
  const verifiedLocales = ['es', 'ar', 'ja', 'de', 'fr', 'pt-br', 'tr', 'hi'];
  verifiedLocales.forEach(loc => {
    const locHome = path.join(distDir, loc, 'index.html');
    assert(fs.existsSync(locHome), `Localized home route must exist on disk: dist/${loc}/index.html`);
    const locGame = path.join(distDir, loc, 'game', 'cyber-drifter-2099', 'index.html');
    assert(fs.existsSync(locGame), `Localized game route must exist on disk: dist/${loc}/game/cyber-drifter-2099/index.html`);
    // Without these, Pages redirects /es and /es/game/x to the address with a slash first
    assert(fs.existsSync(`${path.dirname(locHome)}.html`) && fs.existsSync(`${path.dirname(locGame)}.html`), `/${loc} and its game pages must be served without a redirect`);
  });
  console.log('✓ Physical existence of localized pre-rendered HTML routes validated (no phantom 404s).');
}

// 12. Verify Media Play Button Invariant in RTL Mode (DEF-26-02 / DEF-26-04)
assert(
  !cssContent.match(/\[dir="rtl"\][^{]*(?:\.card-center-play-cue|\.mobile-card-play-btn)\s+svg[^}]*transform:\s*scaleX\(-1\)/),
  'Play button (▶) must NEVER be inverted into a rewind icon (◀) in RTL'
);
assert(
  cssContent.includes('.card-center-play-cue'),
  'Bento card play cue styling must exist cleanly without RTL horizontal inversion'
);
console.log('✓ Media play button preservation in RTL validated.');

// 13. Verify Visible FAQ Section in Pre-Rendered Game HTML (DEF-12-02)
const gameHtmlPath = path.join(rootDir, 'dist', 'game', 'neon-drift-3d', 'index.html');
if (fs.existsSync(gameHtmlPath)) {
  const gameHtml = fs.readFileSync(gameHtmlPath, 'utf8');
  assert(gameHtml.includes('Frequently asked questions'), 'Pre-rendered HTML must contain visible Frequently asked questions section');
  assert(gameHtml.includes('How do you play'), 'Pre-rendered HTML must contain visible Question 1 text matching FAQPage schema');
  assert(gameHtml.includes('free to play without download?'), 'Pre-rendered HTML must contain visible Question 2 text matching FAQPage schema');
  assert(gameHtml.includes('offline or on my phone?'), 'Pre-rendered HTML must contain visible Question 3 text matching FAQPage schema');
  assert(/src="\/thumbs\/neon-drift-3d-lg\.webp"[^>]*width="800" height="600"/.test(gameHtml), 'The cover on the pre-rendered stage must name its natural 800x600 size (DEF-SEO-09)');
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

// The games speak the same languages: tables are complete, the built lists are current, every game loads them
const { lists: gameLists, problems: gameLangProblems, count: gameLines } = buildLists();
assert.deepStrictEqual(gameLangProblems, [], 'every line in scripts/game-lang must have all languages and the same {n} words');
assert.deepStrictEqual([...GAME_LANGS].sort(), expectedLocales.filter(l => l !== 'en').sort(), 'games must cover every portal language');
GAME_LANGS.forEach(loc => {
  assert.strictEqual(fs.readFileSync(path.join(rootDir, `games/shared/lang/${loc}.js`), 'utf8'), gameLists[loc], `games/shared/lang/${loc}.js is out of date: run node scripts/build-game-lang.js`);
});
const gamesDir = path.join(rootDir, 'games/active');
fs.readdirSync(gamesDir).filter(id => fs.existsSync(path.join(gamesDir, id, 'index.html'))).forEach(id => {
  const html = fs.readFileSync(path.join(gamesDir, id, 'index.html'), 'utf8');
  const at = html.indexOf('/games/shared/nexora-lang.js');
  assert(at > 0 && at < html.indexOf('/games/shared/nexora-sdk.js'), `${id} must load nexora-lang.js before anything draws words`);
});
const gameInLanguage = (loc, game = 'neon-chess') => {
  const drawn = [];
  class Ctx { fillText(text) { drawn.push(text); } }
  const page = {
    location: { search: `?seed=AB12&lang=${loc}`, pathname: `/games/active/${game}/index.html` },
    CanvasRenderingContext2D: Ctx,
    MutationObserver: class { observe() {} },
    document: { readyState: 'loading', documentElement: { appendChild() {} }, createElement: () => ({}), write() {}, addEventListener() {} }
  };
  page.window = page;
  vm.createContext(page);
  vm.runInContext(fs.readFileSync(path.join(rootDir, 'games/shared/nexora-lang.js'), 'utf8'), page);
  if (loc !== 'en') vm.runInContext(gameLists[loc], page);
  return (text) => { new Ctx().fillText(text); return drawn.pop(); };
};
const german = gameInLanguage('de');
assert.strictEqual(german('Paused'), 'Pause');
assert.strictEqual(german('Best 12,480'), 'Rekord 12.480', 'numbers are written the way German writes them');
assert.strictEqual(german('Level 3: Under the Roof'), 'Level 3: Unter dem Dach', 'words inside a line are translated too');
assert.strictEqual(german('12,480'), '12.480');
assert.strictEqual(german('+1,234,567'), '+1.234.567');
assert.strictEqual(german('3, 4 or 12,34 and 1.61'), '3, 4 or 12,34 and 1.61', 'only thousands change');
assert.strictEqual(gameInLanguage('fr')('Best 12,480'), 'Record 12\u00a0480');
assert.strictEqual(gameInLanguage('ja')('12,480'), '12,480');
assert.strictEqual(gameInLanguage('en')('12,480'), '12,480');
assert.strictEqual(gameInLanguage('hi')('+1,234,567'), '+12,34,567', 'India counts in lakhs');
assert.strictEqual(gameInLanguage('hi')('12,480 9,020'), '12,480 9,020');
assert.strictEqual(german('Anything new'), 'Anything new', 'a line without a translation stays as it is');
assert.strictEqual(german('Draw'), 'Remis', 'a game may give a word its own meaning');
assert.strictEqual(gameInLanguage('de', 'draw-to-smash')('Draw'), 'Zeichnen');
assert.strictEqual(gameInLanguage('en')('Paused'), 'Paused');
assert(gameInLanguage('ar')('Paused').startsWith('\u200f'), 'Arabic lines keep their punctuation on the right side');
console.log(`✓ All games speak ${GAME_LANGS.length + 1} languages (${gameLines} lines each).`);

console.log('\n======================================================');
console.log('ALL DOMAIN 26 i18n & RTL SUITE TESTS PASSED PERFECTLY!');
console.log('======================================================\n');
