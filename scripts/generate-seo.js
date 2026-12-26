/**
 * Nexora SEO Sitemap, Robots & Prerendered HTML Automation Generator (P1-44, P1-45)
 * Compiles search-engine-ready static HTML, rich VideoGame JSON-LD schemas,
 * sitemaps, and robots directives for Google Rich Results and edge crawlability.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { minifyGamesUnlessReadable } from './minify-games.js';
import { GAMES_DATABASE, GAME_TAGS } from '../portal/metadata/games-db.js';
import { CATEGORY_IDS, listingOf, listingSchema, smallListing } from '../portal/metadata/listing.js';
import { isLiveGame } from '../portal/components/liveGames.js';
import { SITE_CONFIG } from '../site.config.js';
import { gameShots, generateGameSchema, linkPicture, normalizeCanonical } from '../portal/metadata/seo-manager.js';
import { HomeView } from '../portal/pages/Home.js';
import { BUILD_KINDS } from '../shared/builds.js';
import { NightView } from '../portal/pages/Night.js';
import { MiniView } from '../portal/pages/Mini.js';
import { WordView } from '../portal/pages/Word.js';
import { STARTERS, smallFrame, smallRow, smallSchema, wordsOf } from '../portal/creator/starters.js';
import { BuildsView } from '../portal/pages/Builds.js';
import { LegalView } from '../portal/pages/Legal.js';
import { renderSidebar } from '../portal/components/Sidebar.js';
import { renderHeader } from '../portal/components/Header.js';
import { renderFooter } from '../portal/components/Footer.js';
import { renderMobileNav } from '../portal/components/MobileNav.js';
import { i18n } from '../portal/utils/i18n.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const domain = SITE_CONFIG.url;

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// The home page's one-line pitch for each game is written in every language; the catalog text is English only.
function localLineOf(game) {
  const key = `home_page.lines.${game.id}`;
  const line = i18n.t(key);
  return line && line !== key ? line : game.description;
}
/** What a card says about a game on the page being written now. */
function gameLineNow(game) {
  return i18n.getLocale() === 'en' ? game.description : localLineOf(game);
}

// Same rule as portal/pages/Category.js: the 2-player page also takes any game for two.
function generateSitemap() {
  console.log('Generating production sitemap.xml maps...');

  const categories = ['arcade', 'action', 'puzzle', 'racing', '2-player'];
  const legalPages = ['privacy', 'terms', 'about', 'contact', 'dmca'];
  const today = new Date().toISOString().split('T')[0];
  const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];

  function buildHreflangLinks(basePath) {
    let links = `    <xhtml:link rel="alternate" hreflang="x-default" href="${domain}${basePath}" />\n`;
    LOCALES.forEach(loc => {
      const localizedPath = loc === 'en' ? basePath : `/${loc}${basePath === '/' ? '' : basePath}`;
      links += `    <xhtml:link rel="alternate" hreflang="${loc}" href="${domain}${localizedPath}" />\n`;
    });
    return links;
  }

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <!-- Core Layout Maps (Multi-Locale Reciprocal hreflang Matrix) -->
  <url>
    <loc>${domain}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
${buildHreflangLinks('/')}  </url>
`;

  // Render static legal pages with build date <lastmod>
  legalPages.forEach(page => {
    xml += `  <url>
    <loc>${domain}/${page}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
${buildHreflangLinks(`/${page}`)}  </url>\n`;
  });

  // The word of the day
  xml += `  <url>
    <loc>${domain}/word</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
${buildHreflangLinks('/word')}  </url>\n`;

  // Game night for two
  xml += `  <url>
    <loc>${domain}/night</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
${buildHreflangLinks('/night')}  </url>\n`;

  // Roads and traps that players built
  xml += `  <url>
    <loc>${domain}/builds</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
${buildHreflangLinks('/builds')}  </url>\n`;

  // The small games, all on one page and each on its own
  xml += `  <url>
    <loc>${domain}/mini</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
${buildHreflangLinks('/mini')}  </url>\n`;
  STARTERS.forEach(({ id }) => {
    xml += `  <url>
    <loc>${domain}/mini/${id}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
${buildHreflangLinks(`/mini/${id}`)}  </url>\n`;
  });

  // Render static category portals with granular latest updatedAt
  categories.forEach(cat => {
    const catGames = listingOf('category', cat).games;
    const latestCatMod = catGames.reduce((latest, g) => {
      const d = g.updatedAt || g.releaseDate || '2025-02-15';
      return d > latest ? d : latest;
    }, '2024-01-01');

    xml += `  <url>
    <loc>${domain}/category/${cat}</loc>
    <lastmod>${latestCatMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
${buildHreflangLinks(`/category/${cat}`)}  </url>\n`;
  });

  // Render controlled tag landing pages (P2-26) with granular latest updatedAt
  GAME_TAGS.filter(tag => !CATEGORY_IDS.includes(tag)).forEach(tag => {
    const tagGames = listingOf('tag', tag).games;
    const latestTagMod = tagGames.reduce((latest, g) => {
      const d = g.updatedAt || g.releaseDate || '2025-02-15';
      return d > latest ? d : latest;
    }, '2024-01-01');

    xml += `  <url>
    <loc>${domain}/tag/${tag}</loc>
    <lastmod>${latestTagMod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
${buildHreflangLinks(`/tag/${tag}`)}  </url>\n`;
  });

  // Render dynamic HTML5 canvas game links with Google Image sitemaps and reciprocal hreflang
  GAMES_DATABASE.forEach(game => {
    const lastModDate = game.updatedAt || game.releaseDate || '2025-02-15';
    const thumbUrl = game.thumbnail.startsWith('http') ? game.thumbnail : `${domain}${linkPicture(game)}`;
    xml += `  <url>
    <loc>${domain}/game/${game.id}</loc>
    <lastmod>${lastModDate}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
${buildHreflangLinks(`/game/${game.id}`)}    <image:image>
      <image:loc>${thumbUrl}</image:loc>
      <image:title>${escapeHtml(game.title)}</image:title>
      <image:caption>Play ${escapeHtml(game.title)} free online on ${SITE_CONFIG.name}</image:caption>
    </image:image>
${gameShots(game.id).map((shot) => `    <image:image>
      <image:loc>${domain}${shot}</image:loc>
    </image:image>
`).join('')}  </url>\n`;
  });

  xml += `</urlset>`;

  // Save to root, public, and dist
  fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), xml, 'utf8');
  const publicDir = path.join(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  }
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
  }
  console.log('[ Sitemap ] sitemap.xml compiled successfully with Google Image sitemaps.');
}

function generateRobots() {
  console.log('Generating crawler robots.txt guidelines...');

  const content = `User-agent: *
Allow: /
Allow: /games/active/
Allow: /games/shared/
Allow: /assets/
Disallow: /search
Disallow: /search?*
Disallow: /favorites
Disallow: /c/
Disallow: /cartridge/
Disallow: /_archive/
Disallow: /me
Disallow: /admin

# Sitemap index (the second one is built live from the gallery: AI games, makers, tool pages)
Sitemap: ${domain}/sitemap.xml
Sitemap: ${domain}/sitemap-games.xml
`;

  fs.writeFileSync(path.join(rootDir, 'robots.txt'), content, 'utf8');
  const publicDir = path.join(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    fs.writeFileSync(path.join(publicDir, 'robots.txt'), content, 'utf8');
  }
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'robots.txt'), content, 'utf8');
  }
  // Lets a browser search the site from its address bar: type the site's name, press Tab, type "chess"
  const search = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <ShortName>${SITE_CONFIG.name}</ShortName>
  <Description>Find a free game on ${SITE_CONFIG.name}</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <Image width="192" height="192" type="image/png">${domain}/assets/logos/icon-192.png</Image>
  <Url type="text/html" template="${domain}/search?q={searchTerms}"/>
</OpenSearchDescription>
`;
  for (const dir of [publicDir, distDir]) if (fs.existsSync(dir)) fs.writeFileSync(path.join(dir, 'opensearch.xml'), search, 'utf8');
  console.log('[ Robots ] robots.txt compiled successfully with active crawler rendering allowances.');
}

function copyFolderRecursiveSync(source, target) {
  if (!fs.existsSync(source)) return;

  if (!fs.existsSync(target)) {
    fs.mkdirSync(target, { recursive: true });
  }

  const files = fs.readdirSync(source);
  files.forEach(file => {
    const curSource = path.join(source, file);
    const curTarget = path.join(target, file);
    if (fs.lstatSync(curSource).isDirectory()) {
      copyFolderRecursiveSync(curSource, curTarget);
    } else {
      fs.writeFileSync(curTarget, fs.readFileSync(curSource));
    }
  });
}

function injectNoindexToIframeGames(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      injectNoindexToIframeGames(fullPath);
    } else if (entry.name === 'index.html') {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (!content.includes('name="robots"')) {
        content = content.replace(/<head>/i, '<head>\n  <meta name="robots" content="noindex, nofollow">');
        fs.writeFileSync(fullPath, content, 'utf8');
      }
    }
  }
}

function syncGamesDirectory() {
  const gamesSrc = path.join(rootDir, 'games');
  const gamesDest = path.join(rootDir, 'dist', 'games');

  try {
    // Never leak games/templates/ into production dist/games/
    const templatesDest = path.join(gamesDest, 'templates');
    if (fs.existsSync(templatesDest)) {
      fs.rmSync(templatesDest, { recursive: true, force: true });
    }
    copyFolderRecursiveSync(path.join(gamesSrc, 'active'), path.join(gamesDest, 'active'));
    copyFolderRecursiveSync(path.join(gamesSrc, 'shared'), path.join(gamesDest, 'shared'));
    injectNoindexToIframeGames(path.join(gamesDest, 'active'));
    minifyGamesUnlessReadable(path.join(gamesDest, 'active'), path.join(gamesDest, 'shared'));
    console.log('[ Games Sync ] games/active and games/shared mirrored to /dist/games (templates excluded, noindex active).');
  } catch (err) {
    console.error('Failed to mirror games directory to dist:', err);
  }
}

function gameFilesHash() {
  const hash = crypto.createHash('sha256');
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else hash.update(entry.name).update(fs.readFileSync(full));
    }
  };
  for (const dir of ['games/active', 'games/shared', 'public/vendor', 'public/starters']) if (fs.existsSync(path.join(rootDir, dir))) walk(path.join(rootDir, dir));
  return hash.digest('hex');
}

function syncServiceWorker() {
  const swSrc = path.join(rootDir, 'sw.js');
  const swDest = path.join(rootDir, 'dist', 'sw.js');

  try {
    if (fs.existsSync(swSrc)) {
      let swContent = fs.readFileSync(swSrc, 'utf8');
      const distAssetsDir = path.join(rootDir, 'dist', 'assets');
      if (fs.existsSync(distAssetsDir)) {
        // Precache all critical route chunks (main, metadata, view-player, view-home, etc.)
        const assetFiles = fs.readdirSync(distAssetsDir)
          .filter(f => /\.(js|css)$/.test(f) && !f.includes('.map'))
          .sort();
        // One visitor reads one language: main.js stores that one, the other six stay on the server.
        const extraAssets = assetFiles.filter(f => !/^(locale-|Admin\.)/.test(f)).map(f => `  '/assets/${f}'`);
        // Strip unbundled dev paths from production sw.js
        swContent = swContent.replace(/\s*'\/(?:portal\/[^\r\n']+|styles\/[^\r\n']+)',?/g, '');
        if (extraAssets.length > 0 && swContent.includes('const PRECACHE_SHELL = [')) {
          swContent = swContent.replace(
            'const PRECACHE_SHELL = [',
            `const PRECACHE_SHELL = [\n${extraAssets.join(',\n')},`
          );
        }
        const buildHash = crypto
          .createHash('sha256')
          .update(assetFiles.join('|') + '|' + swContent)
          // The offline page has no hash in its name, so a change to it must renew the shell cache itself.
          .update(['offline.html', 'offline.js'].map(f => fs.readFileSync(path.join(rootDir, 'public', f), 'utf8')).join('|'))
          // Games have no hash in their names either: a release that changes one renews the saved copies.
          .update(gameFilesHash())
          .digest('hex')
          .slice(0, 8);
        swContent = swContent.replace(
          /const SHELL_VERSION = '(v\d+\.\d+\.\d+)(?:-[a-z0-9]+)?';/,
          `const SHELL_VERSION = '$1-${buildHash}';`
        );
      }
      fs.writeFileSync(swDest, swContent, 'utf8');
    }
    console.log('[ PWA Sync ] sw.js mirrored to dist successfully with hashed production assets.');
  } catch (err) {
    console.error('Failed to mirror sw.js to dist:', err);
  }
}

function getLegalPageContent(section, loc = 'en') {
  i18n.setLocale(loc);
  const titleKeyMap = {
    privacy: 'seo.legal_privacy',
    terms: 'seo.legal_terms',
    about: 'seo.legal_about',
    contact: 'seo.legal_contact',
    dmca: 'seo.legal_dmca'
  };
  const sectionTitle = i18n.t(titleKeyMap[section] || 'seo.legal_privacy');
  const homeHref = loc === 'en' ? '/' : `/${loc}`;
  const backLabel = i18n.t('seo.breadcrumb_back');
  const lastUpdated = i18n.t('seo.last_updated');

  let legalBodyHtml = '';
  const prevWindow = globalThis.window;
  if (typeof globalThis.window === 'undefined') {
    globalThis.window = { location: { pathname: `/${section}` } };
  }
  try {
    const legalView = new LegalView({ section }, null);
    legalBodyHtml = legalView.renderSectionContent();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }

  return `
    <main class="page-container legal-page-container prerender-shell prerender-shell--narrow">
      <nav aria-label="Breadcrumb" class="prerender-breadcrumb">
        <a href="${homeHref}">&larr; ${escapeHtml(backLabel)}</a>
      </nav>
      <h1 class="prerender-title">${escapeHtml(sectionTitle)}</h1>
      <p class="prerender-subtitle">${escapeHtml(lastUpdated)}</p>
      <div class="prerender-surface glass-panel legal-content-card">
        ${legalBodyHtml}
      </div>
    </main>
  `;
}

function wrapInPortalShell(innerHtml, currentPath = '/', locale = 'en') {
  const prevLocale = i18n.getLocale();
  i18n.setLocale(locale);
  const cleanPath = locale !== 'en' && currentPath.startsWith(`/${locale}`)
    ? (currentPath.slice(locale.length + 1) || '/')
    : currentPath;
  const sidebarHtml = renderSidebar(cleanPath);
  const headerHtml = renderHeader('', cleanPath);
  const footerHtml = renderFooter();
  const mobileNavHtml = renderMobileNav(cleanPath);
  i18n.setLocale(prevLocale);
  const isRtl = locale === 'ar';

  return linksIn(locale, `
    <div class="portal-container${isRtl ? ' rtl-mode' : ''}" data-prerendered="true"${isRtl ? ' dir="rtl"' : ''}>
      <div id="portal-sidebar-mount">${sidebarHtml}</div>
      <main class="main-viewport">
        <div id="portal-header-mount">${headerHtml}</div>
        <div id="app-viewport-mount" tabindex="-1">
          ${innerHtml}
        </div>
        <div id="portal-footer-mount">${footerHtml}</div>
      </main>
    </div>
    <div id="portal-mobile-nav-mount">${mobileNavHtml}</div>
  `);
}

/**
 * A translated page leads to translated pages, also for a search engine and for a press before the page's
 * code is there. The code itself writes plain addresses and adds the language on a press, so main.js takes
 * the language off these again when it starts.
 */
export function linksIn(locale, html) {
  if (locale === 'en') return html;
  return html.replace(/<a\b[^>]*>/g, (tag) => (!/\sdata-link[\s>=]/.test(tag) ? tag
    : tag.replace(/(\shref=")(\/[^"]*)"/, (all, before, to) => (to === `/${locale}` || to.startsWith(`/${locale}/`) ? all : `${before}/${locale}${to === '/' ? '' : to}"`))));
}

function addBodyClass(htmlString, className) {
  if (/<body\s+class="/i.test(htmlString)) {
    return htmlString.replace(/<body(\s+class=")([^"]*)(")/i, (m, pre, cls, post) =>
      cls.split(/\s+/).includes(className) ? m : `<body${pre}${cls ? `${cls} ` : ''}${className}${post}`);
  }
  return htmlString.replace(/<body(?=[\s>])/i, `<body class="${className}"`);
}

function replaceAppMount(htmlString, replacement) {
  if (htmlString.includes('<div id="app"></div>')) {
    return htmlString.replace('<div id="app"></div>', `<div id="app">${replacement}</div>`);
  }
  const startTag = '<div id="app">';
  const startIdx = htmlString.indexOf(startTag);
  if (startIdx !== -1) {
    const endMarker = '<!-- Main JavaScript';
    const markerIdx = htmlString.indexOf(endMarker, startIdx);
    const searchLimit = markerIdx !== -1 ? markerIdx : htmlString.indexOf('</body>', startIdx);
    if (searchLimit !== -1) {
      const lastCloseDiv = htmlString.lastIndexOf('</div>', searchLimit);
      if (lastCloseDiv !== -1) {
        return htmlString.slice(0, startIdx) + `<div id="app">${replacement}</div>` + htmlString.slice(lastCloseDiv + 6);
      }
    }
  }
  return htmlString;
}

export function serializeJsonLd(schema) {
  return JSON.stringify(schema)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/<\/script/gi, '<\\/script');
}

function injectDynamicSchema(html, schema) {
  const schemaString = serializeJsonLd(schema);
  const scriptTag = `<script type="application/ld+json" id="seo-schema-dynamic">${schemaString}</script>`;
  if (html.includes('<script type="application/ld+json" id="seo-schema-dynamic"></script>')) {
    return html.replace('<script type="application/ld+json" id="seo-schema-dynamic"></script>', scriptTag);
  }
  if (/<script type="application\/ld\+json" id="seo-schema-dynamic">[\s\S]*?<\/script>/.test(html)) {
    return html.replace(/<script type="application\/ld\+json" id="seo-schema-dynamic">[\s\S]*?<\/script>/, scriptTag);
  }
  return html.replace('</head>', `  ${scriptTag}\n</head>`);
}

// Search results show about 155 characters of a description; cut longer ones at a word.
function clampMetaDescription(text, max = 158) {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:·-]+$/, '')}…`;
}

let localeChunkMap = null;
// The app fetches a language's words before it starts; a preload hint lets the browser get them alongside the main code.
function localeChunkFor(locale) {
  if (!localeChunkMap) {
    localeChunkMap = {};
    try {
      const assetsDir = path.join(rootDir, 'dist', 'assets');
      for (const file of fs.readdirSync(assetsDir)) {
        const m = file.match(/^locale-([a-z-]+)\.[A-Za-z0-9_-]+\.js$/);
        if (m) localeChunkMap[m[1]] = `/assets/${file}`;
      }
    } catch (_) {}
  }
  return localeChunkMap[locale] || null;
}

// main.js only asks for a page's own code once it is running. Naming that file in the page's head
// lets the browser fetch both together, which saves a round trip before Play works on a slow phone.
let pageChunkNames = null;
function pageChunkFor(name) {
  if (!pageChunkNames) {
    try {
      pageChunkNames = fs.readdirSync(path.join(rootDir, 'dist', 'assets')).filter(f => f.endsWith('.js'));
    } catch (_) {
      pageChunkNames = [];
    }
  }
  const file = pageChunkNames.find(f => f.startsWith(`${name}.`));
  return file ? `/assets/${file}` : null;
}

function applyMetaReplacements(html, { title, desc: fullDesc, canonical, image = null, robots = null, pageChunk = null }, locale = 'en') {
  const desc = clampMetaDescription(fullDesc);
  const localeChunk = locale !== 'en' ? localeChunkFor(locale) : null;
  const isRtl = locale === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';

  let updated = html
    .replace(/<html(\s+[^>]*)?>/i, `<html lang="${locale}" dir="${dir}" data-theme="oled">`)
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
    .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${canonical}">`)
    .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
    .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
    .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${canonical}">`)
    .replace(/<meta (?:name|property)="twitter:title" content=".*?">/, `<meta name="twitter:title" content="${title}">`)
    .replace(/<meta (?:name|property)="twitter:description" content=".*?">/, `<meta name="twitter:description" content="${desc}">`)
    .replace(/<meta (?:name|property)="twitter:url" content=".*?">/, `<meta name="twitter:url" content="${canonical}">`);

  if (localeChunk && !updated.includes(localeChunk)) {
    updated = updated.replace('</head>', `  <link rel="modulepreload" crossorigin href="${localeChunk}">\n</head>`);
  }

  const pageChunkHref = pageChunk ? pageChunkFor(pageChunk) : null;
  if (pageChunkHref && !updated.includes(pageChunkHref)) {
    // Pages built on request reuse the home page's HTML and swap this hint for the file they need
    // (shared/page-shell.js), so the home page carries their names beside its own.
    const others = pageChunk !== 'view-home' ? '' : Object.entries({
      game: 'CartridgePlay', list: 'Explore', jam: 'Jam', maker: 'CreatorProfile', advertise: 'Advertise'
    }).map(([page, name]) => [page, pageChunkFor(name)]).filter(([, href]) => href)
      .map(([page, href]) => ` data-${page}="${href}"`).join('');
    updated = updated.replace('</head>', `  <link rel="modulepreload" crossorigin href="${pageChunkHref}"${others ? ` data-page-code${others}` : ''}>\n</head>`);
  }

  // The cards and the games API, which the home page and every page built from it on request read first
  const common = pageChunk === 'view-home' ? pageChunkFor('creator-core') : null;
  if (common && !updated.includes(common)) {
    updated = updated.replace('</head>', `  <link rel="modulepreload" crossorigin href="${common}">\n</head>`);
  }

  if (isRtl && !updated.includes('rtl-mode')) {
    updated = updated.replace(/<body(\s+class=")([^"]*)(")/i, '<body$1$2 rtl-mode$3')
      .replace(/<body(?!\s+class=)/i, '<body class="rtl-mode"');
  }

  if (image) {
    const fullImg = image.startsWith('http') ? image : `${domain}${image}`;
    if (/<meta property="og:image" content=".*?">/.test(updated)) {
      updated = updated.replace(/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${fullImg}">`);
    } else {
      updated = updated.replace('</head>', `  <meta property="og:image" content="${fullImg}">\n</head>`);
    }
    if (/<meta (?:name|property)="twitter:image" content=".*?">/.test(updated)) {
      updated = updated.replace(/<meta (?:name|property)="twitter:image" content=".*?">/, `<meta name="twitter:image" content="${fullImg}">`);
    } else {
      updated = updated.replace('</head>', `  <meta name="twitter:image" content="${fullImg}">\n</head>`);
    }
  }

  if (robots) {
    if (/<meta name="robots" content=".*?">/.test(updated)) {
      updated = updated.replace(/<meta name="robots" content=".*?">/, `<meta name="robots" content="${robots}">`);
    } else {
      updated = updated.replace('</head>', `  <meta name="robots" content="${robots}">\n</head>`);
    }
  }

  // Cleanly replace or inject route-specific reciprocal hreflang links (DEF-12-01, DEF-26-01)
  updated = updated.replace(/\s*<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
  const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];
  try {
    const u = new URL(canonical);
    let basePath = u.pathname;
    for (const loc of LOCALES) {
      if (loc === 'en') continue;
      if (basePath === `/${loc}` || basePath === `/${loc}/`) {
        basePath = '/';
        break;
      } else if (basePath.startsWith(`/${loc}/`)) {
        basePath = basePath.slice(loc.length + 1);
        break;
      }
    }
    let hreflangTags = `  <link rel="alternate" hreflang="x-default" href="${domain}${basePath}">\n`;
    LOCALES.forEach(loc => {
      const locPath = loc === 'en' ? basePath : `/${loc}${basePath === '/' ? '' : basePath}`;
      hreflangTags += `  <link rel="alternate" hreflang="${loc}" href="${domain}${locPath}">\n`;
    });
    updated = updated.replace('</head>', `${hreflangTags}</head>`);
  } catch (_) {}

  return updated;
}

function getLocalizedSchema(schema, loc, canonical, localizedGame = null) {
  if (!schema) return schema;
  const cloned = JSON.parse(JSON.stringify(schema));
  const homeUrl = loc === 'en' ? `${domain}/` : `${domain}/${loc}`;
  i18n.setLocale(loc);
  const homeLabel = i18n.t('seo.breadcrumb_home');
  if (Array.isArray(cloned['@graph'])) {
    cloned['@graph'].forEach(node => {
      if (node['@type'] && (Array.isArray(node['@type']) ? node['@type'].includes('VideoGame') : node['@type'] === 'VideoGame')) {
        node.inLanguage = loc;
        node.url = canonical;
        node['@id'] = `${canonical}#game`;
        if (localizedGame?.desc) node.description = localizedGame.desc;
        if (node.potentialAction?.target) {
          node.potentialAction.target.urlTemplate = canonical;
        }
      } else if (node['@type'] === 'CollectionPage' || node['@type'] === 'WebPage') {
        node.url = canonical;
        node['@id'] = `${canonical}#page`;
        node.inLanguage = loc;
      } else if (node['@type'] === 'FAQPage') {
        node['@id'] = `${canonical}#faq`;
        node.inLanguage = loc;
      } else if (node['@type'] === 'BreadcrumbList') {
        node['@id'] = `${canonical}#breadcrumb`;
        if (Array.isArray(node.itemListElement) && node.itemListElement.length > 0) {
          node.itemListElement[0].name = homeLabel;
          node.itemListElement[0].item = homeUrl;
          if (localizedGame?.catName && node.itemListElement.length > 1) {
            node.itemListElement[1].name = localizedGame.catName;
            node.itemListElement[1].item = localizedGame.catUrl;
          }
          node.itemListElement[node.itemListElement.length - 1].item = canonical;
        }
      }
    });
  }
  return cloned;
}

// Cloudflare Pages answers /game/x with a redirect to /game/x/ when only x/index.html exists: one more
// round trip for every visitor, and not the address the page itself names as its own. With x.html
// beside it, /game/x is served at once. The folder stays for links that end in a slash.
function writePage(dir, html) {
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  if (path.resolve(dir) !== path.join(rootDir, 'dist')) fs.writeFileSync(`${dir}.html`, html, 'utf8');
}

/** public/404.html in another language: the same page, its few words from the locale file. */
function writeNotFoundPage(dir, loc) {
  const words = {
    'Page not found | ': `${i18n.t('pages.not_found_title')} | `,
    "We couldn't find that page": i18n.t('pages.not_found_title'),
    'The link may be old or mistyped. Every game is still one click away.': i18n.t('pages.not_found_desc'),
    'Back to the games': i18n.t('common.all_games'),
    '>Racing<': `>${i18n.t('common.categories.racing')}<`,
    '>Action<': `>${i18n.t('common.categories.action')}<`,
    '>Puzzle<': `>${i18n.t('common.categories.puzzle')}<`,
    '>Arcade<': `>${i18n.t('common.categories.arcade')}<`,
    '>Made with AI<': `>${i18n.t('navigation.made_with_ai')}<`
  };
  let html = fs.readFileSync(path.join(rootDir, 'public', '404.html'), 'utf8');
  for (const [en, own] of Object.entries(words)) {
    if (!html.includes(en)) throw new Error(`public/404.html no longer has the words "${en}"`);
    html = html.replace(en, () => own);
  }
  html = html
    .replace('<html lang="en"', `<html lang="${loc}"${loc === 'ar' ? ' dir="rtl"' : ''}`)
    .replace(/href="\/(game|category|explore)/g, `href="/${loc}/$1`)
    .replace(/href="\/" target/g, `href="/${loc}" target`);
  fs.writeFileSync(path.join(dir, '404.html'), html, 'utf8');
}

async function generatePreRenderedRoutes() {
  console.log('Generating pre-rendered SEO static routes...');
  const distDir = path.join(rootDir, 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  
  if (!fs.existsSync(indexHtmlPath)) {
    console.warn('dist/index.html not found. Run vite build first.');
    return;
  }

  let template = fs.readFileSync(indexHtmlPath, 'utf8');
  // Ensure production pre-rendered HTML stays 100% CSP-compliant (no inline onload= handlers under script-src 'self')
  template = template.replace(
    /<link rel="preload" as="style" href="(\/assets\/main\.[^"]+\.css)" onload="[^"]*">\s*(?:<noscript><link rel="stylesheet" href="\1"><\/noscript>)?/g,
    '<link rel="stylesheet" crossorigin href="$1">'
  );
  const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];

  // 1. Generate for Legal Pages across all 9 locales
  const legalPages = [
    { slug: 'privacy', key: 'seo.legal_privacy' },
    { slug: 'terms', key: 'seo.legal_terms' },
    { slug: 'about', key: 'seo.legal_about' },
    { slug: 'contact', key: 'seo.legal_contact' },
    { slug: 'dmca', key: 'seo.legal_dmca' }
  ];

  legalPages.forEach(p => {
    LOCALES.forEach(loc => {
      i18n.setLocale(loc);
      const isEn = loc === 'en';
      const locTitle = i18n.t(p.key);
      const fullTitle = `${locTitle} | ${SITE_CONFIG.name}`;
      const desc = i18n.t('seo.legal_desc', { title: locTitle, site: SITE_CONFIG.name });
      const legalContent = getLegalPageContent(p.slug, loc);
      const canonical = isEn ? `${domain}/${p.slug}` : `${domain}/${loc}/${p.slug}`;
      const routePath = isEn ? `/${p.slug}` : `/${loc}/${p.slug}`;
      const homeUrl = isEn ? `${domain}/` : `${domain}/${loc}`;

      const legalSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${canonical}#webpage`,
            "name": fullTitle,
            "description": desc,
            "url": canonical,
            "inLanguage": loc,
            "isPartOf": {
              "@type": "WebSite",
              "name": SITE_CONFIG.name,
              "url": domain
            }
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${canonical}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": i18n.t('seo.breadcrumb_home'), "item": homeUrl },
              { "@type": "ListItem", "position": 2, "name": locTitle, "item": canonical }
            ]
          }
        ]
      };

      let html = applyMetaReplacements(template, {
        title: fullTitle,
        desc,
        canonical,
        pageChunk: 'view-legal'
      }, loc);
      html = injectDynamicSchema(html, legalSchema);
      html = replaceAppMount(html, wrapInPortalShell(legalContent, routePath, loc));

      const pageDir = isEn ? path.join(distDir, p.slug) : path.join(distDir, loc, p.slug);
      if (!fs.existsSync(pageDir)) fs.mkdirSync(pageDir, { recursive: true });
      writePage(pageDir, html);
    });
  });

  // 2. Categories and tags across all 9 locales, from the same words the pages themselves use
  const categories = CATEGORY_IDS;
  for (const [kind, id] of [...CATEGORY_IDS.map(c => ['category', c]), ...GAME_TAGS.map(t => ['tag', t])]) {
    for (const loc of LOCALES) {
      i18n.setLocale(loc);
      const isEn = loc === 'en';
      const listing = listingOf(kind, id);
      const routePath = isEn ? `/${kind}/${id}` : `/${loc}/${kind}/${id}`;
      const gameLinkPrefix = isEn ? '/game' : `/${loc}/game`;
      const listingHtml = `
        <main class="${kind}-prerender-layout prerender-shell">
          <nav aria-label="Breadcrumb" class="prerender-breadcrumb">
            <a href="${isEn ? '/' : `/${loc}`}">${escapeHtml(i18n.t('seo.breadcrumb_home'))}</a> &gt; 
            <span class="prerender-breadcrumb-current">${escapeHtml(listing.title)}</span>
          </nav>
          <header class="prerender-header">
            <h1 class="prerender-title">${escapeHtml(listing.title)}</h1>
            <p class="prerender-lead">${escapeHtml(listing.seoDesc)}</p>
          </header>
          <section aria-label="${escapeHtml(listing.title)}">
            <div class="prerender-card-grid">
              ${listing.games.map(g => `
                <a href="${gameLinkPrefix}/${g.id}" class="prerender-game-card">
                  <img src="${g.thumbnail}" alt="${escapeHtml(g.title)}" width="240" height="150" loading="lazy" class="prerender-card-thumb" />
                  <div class="prerender-card-body">
                    <h2 class="prerender-card-title">${escapeHtml(g.title)}</h2>
                    <p class="prerender-card-desc">${escapeHtml(gameLineNow(g))}</p>
                  </div>
                </a>
              `).join('')}
            </div>
          </section>
          ${kind === 'category' ? smallRow(id) : ''}
        </main>
      `;

      let html = applyMetaReplacements(template, {
        title: listing.seoTitle,
        desc: listing.seoDesc,
        canonical: normalizeCanonical(routePath, domain),
        image: listing.games[0]?.thumbnail || null,
        pageChunk: kind === 'category' ? 'Category' : 'Tag'
      }, loc);
      html = injectDynamicSchema(html, listingSchema(listing, loc));
      html = replaceAppMount(html, wrapInPortalShell(listingHtml, routePath, loc));

      const dir = path.join(distDir, routePath);
      fs.mkdirSync(dir, { recursive: true });
      writePage(dir, html);
    }
  }

  // 3. Generate for Games across all 9 locales (with visible FAQ section matching schema DEF-12-02)
  GAMES_DATABASE.forEach(game => {
    const relatedGames = GAMES_DATABASE
      .filter(g => g.category === game.category && g.id !== game.id)
      .slice(0, 4);

    const controlsText = (game.controls && (game.controls.summary || game.controls.touch)) || (typeof game.controls === 'string' ? game.controls : 'Touchscreen taps or keyboard arrows/WASD');

    LOCALES.forEach(loc => {
      i18n.setLocale(loc);
      const isEn = loc === 'en';
      const catName = i18n.t(`seo.cat_${game.category}`);
      const summaryKey = `game_controls.${game.id}.summary`;
      const localSummary = i18n.t(summaryKey);
      const localControlsText = String(localSummary && localSummary !== summaryKey ? localSummary : controlsText).trim();
      const howKey = `game_howto.${game.id}`;
      const howVal = i18n.t(howKey);
      const localHowTo = typeof howVal === 'string' && howVal !== howKey ? howVal : (game.howToPlay || game.description);
      const canonical = isEn ? `${domain}/game/${game.id}` : `${domain}/${loc}/game/${game.id}`;
      const routePath = isEn ? `/game/${game.id}` : `/${loc}/game/${game.id}`;
      const gameLinkPrefix = isEn ? '/game' : `/${loc}/game`;
      const catLinkPrefix = isEn ? '/category' : `/${loc}/category`;
      const homeLink = isEn ? '/' : `/${loc}`;
      const homeLabel = i18n.t('seo.breadcrumb_home');

      const title = i18n.t('seo.game_title', { title: game.title, site: SITE_CONFIG.name });
      const gameLine = localLineOf(game);
      const desc = i18n.t('seo.game_desc', { title: game.title, site: SITE_CONFIG.name, desc: gameLine });
      const image = game.thumbnail.startsWith('http') ? game.thumbnail : `${domain}${linkPicture(game)}`;

      const faq = [1, 2, 3, 4].map((n) => [
        i18n.t(`seo.faq_q${n}`, { title: game.title }),
        i18n.t(`seo.faq_a${n}`, { title: game.title, cat: catName, controls: localControlsText.replace(/[.。]+$/, '') })
      ]);
      if (isLiveGame(game.id)) faq.unshift([i18n.t('seo.faq_live_q', { title: game.title }), i18n.t('seo.faq_live_a', { button: i18n.t('live.button') })]);
      if (BUILD_KINDS[game.id]?.kind === 'road') faq.unshift([i18n.t('seo.faq_road_q'), i18n.t('seo.faq_road_a')]);
      if (BUILD_KINDS[game.id]?.kind === 'trap') faq.unshift([i18n.t('seo.faq_trap_q'), i18n.t('seo.faq_trap_a')]);
      if (BUILD_KINDS[game.id]?.kind === 'puzzle') faq.unshift([i18n.t('seo.faq_puzzle_q'), i18n.t('seo.faq_puzzle_a')]);
      if (BUILD_KINDS[game.id]?.kind === 'word') faq.unshift([i18n.t('seo.faq_word_q'), i18n.t('seo.faq_word_a')]);
      if (BUILD_KINDS[game.id]?.kind === 'room') faq.unshift([i18n.t('seo.faq_room_q'), i18n.t('seo.faq_room_a')]);
      if (game.id === 'neon-chess') faq.unshift([i18n.t('seo.faq_friend_q'), i18n.t('seo.faq_friend_a')]);

      const schema = getLocalizedSchema(generateGameSchema(game, faq), loc, canonical, {
        desc,
        catName,
        catUrl: `${domain}${catLinkPrefix}/${game.category}`
      });

      // Same shape as the player's frame (portal/pages/GamePlayer.js), so nothing moves when it takes over.
      const stageShape = String(game.aspectRatio || (game.orientation === 'portrait' ? '9 / 16' : '16 / 9')).replace(/\s*[:/]\s*/, ' / ');
      const [stageW, stageH] = stageShape.split(' / ').map(Number);
      const stageIsTall = game.orientation === 'portrait' || stageW < stageH;

      const gameContent = `
        <main class="page-container player-wrapper prerendered-game-layout">
          <div class="player-ambient" aria-hidden="true"><img class="player-ambient-img" src="/glow/${game.id}.webp" alt="" width="96" height="54"></div>
          <div class="back-btn-container">
            <a href="${homeLink}" class="control-btn player-back-btn">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
              <span>${escapeHtml(i18n.t('hud.back_to_dashboard'))}</span>
            </a>
          </div>
          <!-- The stage as the player draws it, with the cover on it until the game is there. -->
          <div class="player-stage-grid">
            <div class="player-stage-main">
              <div class="pocket-console-hud">
                <a href="${homeLink}" class="pocket-hud-btn" aria-label="${escapeHtml(i18n.t('pocket_hud.back'))}">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
                </a>
                <span class="pocket-hud-title">${escapeHtml(game.title)}</span>
              </div>
              <div class="iframe-container${stageIsTall ? ' portrait-mode' : ''} shell-stage" style="--game-aspect: ${stageShape}">
                <img class="shell-stage-back" src="/glow/${game.id}.webp" alt="" width="96" height="54">
                <img class="shell-stage-cover shell-stage-cover--art" src="${game.thumbnail.replace(/\.webp$/, '-lg.webp')}" alt="${escapeHtml(game.title)}" width="800" height="600" fetchpriority="high">
                <p class="shell-stage-name">${escapeHtml(game.title)}</p>
                <span class="shell-stage-bar" aria-hidden="true"></span>
              </div>
            </div>
          </div>
          <div class="prerender-shell prerender-shell--game">
          <nav aria-label="Breadcrumb" class="prerender-breadcrumb">
            <a href="${homeLink}">${escapeHtml(homeLabel)}</a> &gt; 
            <a href="${catLinkPrefix}/${game.category}">${escapeHtml(catName)}</a> &gt; 
            <span class="prerender-breadcrumb-current">${escapeHtml(game.title)}</span>
          </nav>

          <header class="prerender-game-header">
            <div>
              <h1 class="prerender-title">${escapeHtml(game.title)}</h1>
              <div class="prerender-meta-row">
                <span class="prerender-kid-badge">${escapeHtml(i18n.t('seo.kid_safe_badge'))}</span>
                <span>${escapeHtml(i18n.t('seo.by_creator', { creator: game.creator || SITE_CONFIG.author }))}</span>
                <span>•</span>
                <span>${escapeHtml(i18n.t('player.made_by_nexora'))}</span>
                <span>•</span>
                <span>${escapeHtml(i18n.t('seo.category_label'))} <a href="${catLinkPrefix}/${game.category}">${escapeHtml(catName)}</a></span>
                <span>•</span>
                <span>${escapeHtml(i18n.t('seo.updated_label'))} ${escapeHtml(game.updatedAt || '2026')}</span>
              </div>
            </div>
          </header>

          <article class="prerender-surface prerender-article">
            <h2>${escapeHtml(i18n.t('seo.about_game', { title: game.title }))}</h2>
            <p>${escapeHtml(isEn ? game.description : gameLine)}</p>
            
            <h2>${escapeHtml(i18n.t('seo.how_to_play'))}</h2>
            <p>${escapeHtml(localHowTo)}</p>

            <h2>${escapeHtml(i18n.t('common.player_controls.pictures'))}</h2>
            <div class="game-shots">
              ${gameShots(game.id).map((shot, i) => `<img class="game-shot" src="${shot}" alt="${escapeHtml(game.title)} ${i + 1}" width="800" height="450" loading="lazy" decoding="async">`).join('')}
            </div>

            <h2>${escapeHtml(i18n.t('seo.controls_keybindings'))}</h2>
            <p>${escapeHtml(localControlsText)}</p>

            <div class="prerender-tag-list">
              ${(game.tags || []).map(tag => `<span class="prerender-tag-pill">#${escapeHtml(tag)}</span>`).join('')}
            </div>
          </article>

          <!-- Visible FAQ Section Matching Schema.org FAQPage (DEF-12-02) -->
          <section class="game-faq-section prerender-surface prerender-faq-card">
            <h2>${escapeHtml(i18n.t('seo.faq_heading'))}</h2>
            ${faq.map(([q, a]) => `
            <div class="faq-item prerender-faq-item">
              <h3>${escapeHtml(q)}</h3>
              <p>${escapeHtml(a)}</p>
            </div>`).join('')}
          </section>

          <section aria-label="Related Games" class="prerender-related-section">
            <h2 class="prerender-related-heading">${escapeHtml(i18n.t('seo.more_free_games', { cat: catName }))}</h2>
            <div class="prerender-card-grid prerender-card-grid--related">
              ${relatedGames.map(rel => `
                <a href="${gameLinkPrefix}/${rel.id}" class="prerender-game-card">
                  <img src="${rel.thumbnail}" alt="${escapeHtml(rel.title)}" width="200" height="120" class="prerender-card-thumb prerender-card-thumb--sm" loading="lazy" />
                  <div class="prerender-card-body">
                    <h3 class="prerender-card-title">${escapeHtml(rel.title)}</h3>
                    <p class="prerender-card-desc prerender-card-desc--single">${escapeHtml(gameLineNow(rel))}</p>
                  </div>
                </a>
              `).join('')}
            </div>
          </section>
          </div>
        </main>
      `;

      let html = applyMetaReplacements(template, {
        title,
        desc,
        canonical,
        image,
        pageChunk: 'view-player'
      }, loc);
      html = injectDynamicSchema(html, schema);
      html = replaceAppMount(html, wrapInPortalShell(gameContent, routePath, loc));
      // main.js sets body.on-game-page on boot, which hides the mobile header. Without it in the
      // static HTML the header paints first and then disappears, shifting the page (DEF-39-01).
      html = addBodyClass(html, 'on-game-page');

      const gameDir = isEn ? path.join(distDir, 'game', game.id) : path.join(distDir, loc, 'game', game.id);
      if (!fs.existsSync(gameDir)) fs.mkdirSync(gameDir, { recursive: true });
      writePage(gameDir, html);
    });
  });
  
  // 4. Pre-render Search and Favorites Shells across all 9 locales
  LOCALES.forEach(loc => {
    i18n.setLocale(loc);
    const isEn = loc === 'en';
    const searchCanonical = isEn ? `${domain}/search` : `${domain}/${loc}/search`;
    const searchDir = isEn ? path.join(distDir, 'search') : path.join(distDir, loc, 'search');
    let searchHtml = applyMetaReplacements(template, {
      title: i18n.t('seo.search_title', { site: SITE_CONFIG.name }),
      desc: i18n.t('seo.search_desc', { site: SITE_CONFIG.name }),
      canonical: searchCanonical,
      pageChunk: 'Search',
      robots: 'noindex, follow'
    }, loc);
    if (!fs.existsSync(searchDir)) fs.mkdirSync(searchDir, { recursive: true });
    writePage(searchDir, searchHtml);

    const favCanonical = isEn ? `${domain}/favorites` : `${domain}/${loc}/favorites`;
    const favDir = isEn ? path.join(distDir, 'favorites') : path.join(distDir, loc, 'favorites');
    let favHtml = applyMetaReplacements(template, {
      title: i18n.t('seo.favorites_title', { site: SITE_CONFIG.name }),
      desc: i18n.t('seo.favorites_desc', { site: SITE_CONFIG.name }),
      canonical: favCanonical,
      pageChunk: 'Favorites',
      robots: 'noindex, nofollow'
    }, loc);
    if (!fs.existsSync(favDir)) fs.mkdirSync(favDir, { recursive: true });
    writePage(favDir, favHtml);
  });

  // The players' roads and traps: the frame of the page, the list itself comes from the server
  for (const loc of LOCALES) {
    i18n.setLocale(loc);
    const base = loc === 'en' ? '' : `/${loc}`;
    const buildsDir = path.join(distDir, loc === 'en' ? '' : loc, 'builds');
    const buildsHtml = replaceAppMount(applyMetaReplacements(template, {
      title: i18n.t('builds.seo_title'), desc: i18n.t('builds.seo_desc'), canonical: `${domain}${base}/builds`, pageChunk: 'Builds'
    }, loc), wrapInPortalShell(await new BuildsView().render(), `${base}/builds`, loc));
    if (!fs.existsSync(buildsDir)) fs.mkdirSync(buildsDir, { recursive: true });
    writePage(buildsDir, buildsHtml);
  }

  // The small games: what each one is, with its picture; the game itself comes with the page's own code
  for (const loc of LOCALES) {
    i18n.setLocale(loc);
    const base = loc === 'en' ? '' : `/${loc}`;
    const words = JSON.parse(fs.readFileSync(path.join(rootDir, `public/starters/words-${loc}.json`), 'utf8'));
    const miniDir = path.join(distDir, loc === 'en' ? '' : loc, 'mini');
    fs.mkdirSync(miniDir, { recursive: true });
    writePage(miniDir, replaceAppMount(injectDynamicSchema(applyMetaReplacements(template, {
      title: i18n.t('pages.mini_seo', { count: STARTERS.length }), desc: i18n.t('pages.mini_text'), canonical: `${domain}${base}/mini`, image: `${domain}/og/mini.jpg`, pageChunk: 'Mini'
    }, loc), listingSchema(smallListing(), loc)), wrapInPortalShell(await new MiniView(null, null, { still: true }).render(), `${base}/mini`, loc)));
    for (const { id } of STARTERS) {
      const w = wordsOf(words, id);
      const html = replaceAppMount(injectDynamicSchema(applyMetaReplacements(template, {
        title: `${w.seo} | ${SITE_CONFIG.name}`, desc: w.about, canonical: `${domain}${base}/mini/${id}`, image: `${domain}/og/mini-${id}.jpg`, pageChunk: 'CartridgePlay'
      }, loc), smallSchema(id, w, { site: domain, locale: loc })), wrapInPortalShell(smallFrame(id, w), `${base}/mini/${id}`, loc));
      fs.mkdirSync(path.join(miniDir, id), { recursive: true });
      writePage(path.join(miniDir, id), html);
    }
  }

  // The word of the day, without a day: its clues come with the page's own code
  for (const loc of LOCALES) {
    i18n.setLocale(loc);
    const base = loc === 'en' ? '' : `/${loc}`;
    const wordDir = path.join(distDir, loc === 'en' ? '' : loc, 'word');
    fs.mkdirSync(wordDir, { recursive: true });
    writePage(wordDir, replaceAppMount(applyMetaReplacements(template, {
      title: i18n.t('word.seo_title'), desc: i18n.t('word.seo_desc'), canonical: `${domain}${base}/word`, image: `${domain}/og/word.jpg`, pageChunk: 'Word'
    }, loc), wrapInPortalShell(await new WordView(null, null, { still: true }).render(), `${base}/word`, loc)));
  }

  // Game night: its first screen, the way a newcomer finds it
  for (const loc of LOCALES) {
    i18n.setLocale(loc);
    const base = loc === 'en' ? '' : `/${loc}`;
    const nightDir = path.join(distDir, loc === 'en' ? '' : loc, 'night');
    const nightHtml = replaceAppMount(applyMetaReplacements(template, {
      title: i18n.t('night.seo_title'), desc: i18n.t('night.seo_desc'), canonical: `${domain}${base}/night`, pageChunk: 'Night'
    }, loc), wrapInPortalShell(await new NightView().render(), `${base}/night`, loc));
    if (!fs.existsSync(nightDir)) fs.mkdirSync(nightDir, { recursive: true });
    writePage(nightDir, nightHtml);
  }

  // 5. Pre-render Root Homepage Shell across all 9 locales (DEF-BOOT-03, DEF-01-01, DEF-01-02, DEF-26-01)
  console.log('[ Pre-render ] Compiling instant-boot root homepage shells into dist/ and localized subdirectories...');
  for (const loc of LOCALES) {
    i18n.setLocale(loc);
    const isEn = loc === 'en';
    const homeView = new HomeView({}, {});
    const homeHtml = await homeView.render();
    const homeCanonical = isEn ? `${domain}/` : `${domain}/${loc}`;
    const routePath = isEn ? '/' : `/${loc}`;
    const homePrerenderMarkup = wrapInPortalShell(homeHtml, routePath, loc);

    let rootHtml = applyMetaReplacements(template, {
      title: i18n.t('seo.home_title', { site: SITE_CONFIG.name }),
      desc: i18n.t('seo.home_desc'),
      canonical: homeCanonical,
      pageChunk: 'view-home'
    }, loc);
    rootHtml = replaceAppMount(rootHtml, homePrerenderMarkup);

    const homeDir = isEn ? distDir : path.join(distDir, loc);
    if (!fs.existsSync(homeDir)) fs.mkdirSync(homeDir, { recursive: true });
    writePage(homeDir, rootHtml);

    // Addresses with no page of their own (/me, /cartridge/...) are answered with this plain frame
    // (public/_redirects). They used to get the home page, which showed for a moment first.
    let frameHtml = applyMetaReplacements(template, {
      title: SITE_CONFIG.name,
      desc: i18n.t('seo.home_desc'),
      canonical: homeCanonical,
      robots: 'noindex, follow'
    }, loc);
    frameHtml = replaceAppMount(frameHtml, wrapInPortalShell(
      '<div class="page-container shell-frame"><div class="skeleton-bento"></div></div>', isEn ? '/app-shell' : `/${loc}/app-shell`, loc));
    // Pages answers a wrong address with the nearest 404.html above it, so each language has its own.
    if (!isEn) writeNotFoundPage(homeDir, loc);

    const frameDir = path.join(homeDir, 'app-shell');
    if (!fs.existsSync(frameDir)) fs.mkdirSync(frameDir, { recursive: true });
    fs.writeFileSync(path.join(frameDir, 'index.html'), frameHtml, 'utf8');
  }
  i18n.setLocale('en');
  console.log(`[ Pre-render ] dist/index.html and localized homepages compiled with ${GAMES_DATABASE.length} instant-boot game cards.`);

  const totalGames = GAMES_DATABASE.length;
  const locCount = LOCALES.length;
  console.log(`[ Pre-render ] ${totalGames * locCount} game routes (${totalGames}x${locCount}), ${categories.length * locCount} category routes (${categories.length}x${locCount}), ${GAME_TAGS.length * locCount} tag routes (${GAME_TAGS.length}x${locCount}), ${legalPages.length * locCount} legal pages (${legalPages.length}x${locCount}), search, favorites, and ${locCount} homepages pre-rendered successfully across all ${locCount} locales.`);
}

// Fire automation triggers
try {
  generateSitemap();
  generateRobots();
  syncGamesDirectory();
  syncServiceWorker();
  await generatePreRenderedRoutes();
  console.log('Nexora SEO Automation handshake resolved successfully!');
} catch (err) {
  console.error('Critical Fail during sitemap compile:', err);
}
