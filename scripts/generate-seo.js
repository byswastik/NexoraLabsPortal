/**
 * Nexora SEO Sitemap, Robots & Prerendered HTML Automation Generator (P1-44, P1-45)
 * Compiles search-engine-ready static HTML, rich VideoGame JSON-LD schemas,
 * sitemaps, and robots directives for Google Rich Results and edge crawlability.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GAMES_DATABASE, TAGS_METADATA, getTagDetails } from '../portal/metadata/games-db.js';
import { SITE_CONFIG } from '../site.config.js';
import { generateGameSchema, normalizeCanonical } from '../portal/metadata/seo-manager.js';
import { HomeView } from '../portal/pages/Home.js';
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

function generateSitemap() {
  console.log('Generating production sitemap.xml maps...');

  const categories = ['arcade', 'action', 'puzzle', 'racing'];
  const legalPages = ['privacy', 'terms', 'about', 'contact', 'dmca'];
  const today = new Date().toISOString().split('T')[0];
  const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja'];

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

  // Render static legal pages
  legalPages.forEach(page => {
    xml += `  <url>
    <loc>${domain}/${page}</loc>
    <lastmod>2026-10-20</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
${buildHreflangLinks(`/${page}`)}  </url>\n`;
  });

  // Render static category portals with granular latest updatedAt
  categories.forEach(cat => {
    const catGames = GAMES_DATABASE.filter(g => g.category.toLowerCase() === cat.toLowerCase());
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
  Object.keys(TAGS_METADATA).forEach(tag => {
    const tagGames = GAMES_DATABASE.filter(g => Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === tag.toLowerCase()));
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
    const thumbUrl = game.thumbnail.startsWith('http') ? game.thumbnail : `${domain}${game.thumbnail}`;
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
  </url>\n`;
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
Allow: /portal/
Disallow: /search
Disallow: /search?*
Disallow: /favorites
Disallow: /_archive/

# Sitemap index
Sitemap: ${domain}/sitemap.xml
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
    copyFolderRecursiveSync(gamesSrc, gamesDest);
    injectNoindexToIframeGames(path.join(gamesDest, 'active'));
    console.log('[ Games Sync ] Games directory mirrored to /dist/games with noindex crawler isolation.');
  } catch (err) {
    console.error('Failed to mirror games directory to dist:', err);
  }
}

function syncServiceWorker() {
  const swSrc = path.join(rootDir, 'sw.js');
  const swDest = path.join(rootDir, 'dist', 'sw.js');
  const offlineSrc = path.join(rootDir, 'offline.html');
  const offlineDest = path.join(rootDir, 'dist', 'offline.html');

  try {
    if (fs.existsSync(swSrc)) {
      let swContent = fs.readFileSync(swSrc, 'utf8');
      const distAssetsDir = path.join(rootDir, 'dist', 'assets');
      if (fs.existsSync(distAssetsDir)) {
        // Precache all critical route chunks (main, metadata, view-player, view-home, etc.)
        const assetFiles = fs.readdirSync(distAssetsDir).filter(f => {
          return /\.(js|css)$/.test(f) && !f.includes('.map');
        });
        const extraAssets = assetFiles.map(f => `  '/assets/${f}'`);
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
          .digest('hex')
          .slice(0, 8);
        swContent = swContent.replace(
          /const SHELL_VERSION = 'v2\.2\.0(?:-[a-z0-9]+)?';/,
          `const SHELL_VERSION = 'v2.2.0-${buildHash}';`
        );
      }
      fs.writeFileSync(swDest, swContent, 'utf8');
    }
    if (fs.existsSync(offlineSrc)) {
      fs.writeFileSync(offlineDest, fs.readFileSync(offlineSrc));
    }
    console.log('[ PWA Sync ] sw.js and offline.html mirrored to dist successfully with hashed production assets.');
  } catch (err) {
    console.error('Failed to mirror sw.js or offline.html to dist:', err);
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

  const bodyMap = {
    privacy: `
      <h2>1. Introduction & Overview</h2>
      <p>NexoraPlay ("we", "us", or "our") operates the instant browser gaming platform at <strong>nexoraplay.com</strong>. We respect your privacy and are committed to protecting it in accordance with applicable data protection laws, including GDPR, UK GDPR, CCPA, and COPPA.</p>
      <p>NexoraPlay is designed to minimize data collection. You can play all 50+ games on our platform without creating an account, submitting an email address, or transmitting personal credentials.</p>
      <h2>2. Information Stored Locally</h2>
      <p>To provide high-performance game state, personal records, and volume settings, our platform stores small key-value data directly in your browser's local storage. This data never leaves your device.</p>
      <h2>3. Game Sandboxing & Security</h2>
      <p>All catalog games on NexoraPlay execute within isolated browser iframe sandboxes. Games cannot access your camera, microphone, geolocation, or parent portal credentials.</p>
      <h2>4. Advertising & Consent Management</h2>
      <p>We work with privacy-conscious ad networks and support Google-certified CMP controls. You can update your consent settings at any time via the Cookie Settings link in the footer.</p>
      <h2>5. Children's Privacy</h2>
      <p>NexoraPlay is family-friendly and kid-safe by design. We do not knowingly collect personal identifiable information from children under 13. For any inquiries, contact <a href="mailto:privacy@nexoraplay.com">privacy@nexoraplay.com</a>.</p>
    `,
    terms: `
      <h2>1. Acceptance of Terms</h2>
      <p>By accessing NexoraPlay (nexoraplay.com), you agree to be bound by these Terms of Service and all applicable digital laws and regulations.</p>
      <h2>2. Permitted Use</h2>
      <p>NexoraPlay grants you a revocable, personal, non-commercial entertainment license to play games hosted on the platform via modern web browsers.</p>
      <h2>3. Intellectual Property Rights</h2>
      <p>All platform software, user interface design, visual branding, audio generators, and original games are proprietary creations of NexoraPlay or distributed under authorized agreements.</p>
      <h2>4. Disclaimer & Limitation of Liability</h2>
      <p>The platform and games are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind.</p>
    `,
    about: `
      <h2>The NexoraPlay Mission</h2>
      <p>NexoraPlay was founded with a clear conviction: <strong>web games should be fast, responsive, and instantly playable on any screen without friction</strong>.</p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin: 20px 0;">
        <div style="background: rgba(255,255,255,0.04); padding: 16px; border-radius: 8px;">
          <h3>⚡ Sub-Second Boot Times</h3>
          <p>Native HTML5 Canvas and lightweight WebGL rendering that boots under 500 milliseconds.</p>
        </div>
        <div style="background: rgba(255,255,255,0.04); padding: 16px; border-radius: 8px;">
          <h3>🛡️ Safe Sandboxed Runtimes</h3>
          <p>Every game executes within an isolated iframe sandbox with automatic lifecycle memory cleanup.</p>
        </div>
        <div style="background: rgba(255,255,255,0.04); padding: 16px; border-radius: 8px;">
          <h3>📱 True Responsive Play</h3>
          <p>Precision touch controls on smartphones, keyboard/mouse ergonomics on desktop, and tablet layouts.</p>
        </div>
      </div>
    `,
    contact: `
      <h2>Get In Touch</h2>
      <p>Whether you have feedback on a game, want to report a bug, or are an independent game developer, we'd love to hear from you.</p>
      <ul style="line-height: 2;">
        <li>General Support: <a href="mailto:support@nexoraplay.com">support@nexoraplay.com</a></li>
        <li>Developer Submissions: <a href="mailto:developers@nexoraplay.com">developers@nexoraplay.com</a></li>
        <li>Legal & DMCA Notices: <a href="mailto:dmca@nexoraplay.com">dmca@nexoraplay.com</a></li>
      </ul>
    `,
    dmca: `
      <h2>DMCA Copyright Policy & Takedown Notices</h2>
      <p>NexoraPlay adheres strictly to the Digital Millennium Copyright Act (17 U.S.C. § 512, "DMCA"). It is our policy to promptly respond to clear notices of alleged copyright infringement.</p>
      <p>To file a notice, email our Designated Agent at <a href="mailto:dmca@nexoraplay.com">dmca@nexoraplay.com</a> with the subject "DMCA Takedown Notice" and the specific URL and ownership documentation.</p>
    `
  };

  return `
    <main class="page-container legal-page-container" style="max-width: 900px; margin: 0 auto; padding: 32px 16px 64px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.7;">
      <nav aria-label="Breadcrumb" style="font-size: 0.85rem; margin-bottom: 16px;">
        <a href="${homeHref}" style="color: #00f3ff; text-decoration: none;">&larr; ${escapeHtml(backLabel)}</a>
      </nav>
      <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">${escapeHtml(sectionTitle)}</h1>
      <p style="color: #64748b; font-size: 0.9rem; margin-bottom: 24px;">${escapeHtml(lastUpdated)}</p>
      <div style="background: rgba(13, 17, 28, 0.8); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 28px;">
        ${bodyMap[section] || bodyMap.privacy}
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
  const headerHtml = renderHeader('');
  const footerHtml = renderFooter();
  const mobileNavHtml = renderMobileNav(cleanPath);
  i18n.setLocale(prevLocale);
  const isRtl = locale === 'ar';

  return `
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
  `;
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

function applyMetaReplacements(html, { title, desc, canonical, image = null, robots = null }, locale = 'en') {
  const isRtl = locale === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';

  let updated = html
    .replace(/<html(\s+[^>]*)?>/i, `<html lang="${locale}" dir="${dir}">`)
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
    .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${canonical}">`)
    .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
    .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
    .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${canonical}">`)
    .replace(/<meta (?:name|property)="twitter:title" content=".*?">/, `<meta name="twitter:title" content="${title}">`)
    .replace(/<meta (?:name|property)="twitter:description" content=".*?">/, `<meta name="twitter:description" content="${desc}">`)
    .replace(/<meta (?:name|property)="twitter:url" content=".*?">/, `<meta name="twitter:url" content="${canonical}">`);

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
  const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja'];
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
        if (localizedGame && Array.isArray(node.mainEntity) && node.mainEntity.length >= 3) {
          node.mainEntity[0].name = localizedGame.q1;
          node.mainEntity[0].acceptedAnswer.text = localizedGame.a1;
          node.mainEntity[1].name = localizedGame.q2;
          node.mainEntity[1].acceptedAnswer.text = localizedGame.a2;
          node.mainEntity[2].name = localizedGame.q3;
          node.mainEntity[2].acceptedAnswer.text = localizedGame.a3;
        }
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
  const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja'];

  // 1. Generate for Legal Pages across all 8 locales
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
        canonical
      }, loc);
      html = injectDynamicSchema(html, legalSchema);
      html = replaceAppMount(html, wrapInPortalShell(legalContent, routePath, loc));

      const pageDir = isEn ? path.join(distDir, p.slug) : path.join(distDir, loc, p.slug);
      if (!fs.existsSync(pageDir)) fs.mkdirSync(pageDir, { recursive: true });
      fs.writeFileSync(path.join(pageDir, 'index.html'), html, 'utf8');
    });
  });

  // 2. Generate for Categories across all 8 locales
  const categories = ['arcade', 'action', 'puzzle', 'racing'];
  categories.forEach(cat => {
    const catGames = GAMES_DATABASE.filter(g => g.category.toLowerCase() === cat.toLowerCase());

    LOCALES.forEach(loc => {
      i18n.setLocale(loc);
      const isEn = loc === 'en';
      const catName = i18n.t(`seo.cat_${cat}`);
      const canonical = isEn ? `${domain}/category/${cat}` : `${domain}/${loc}/category/${cat}`;
      const routePath = isEn ? `/category/${cat}` : `/${loc}/category/${cat}`;
      const title = i18n.t('seo.category_title', { cat: catName, site: SITE_CONFIG.name });
      const desc = i18n.t('seo.category_desc', { cat: catName, site: SITE_CONFIG.name });
      const homeLabel = i18n.t('seo.breadcrumb_home');
      const homeUrl = isEn ? `${domain}/` : `${domain}/${loc}`;
      const freeOnlineCatHeading = i18n.t('seo.free_online_games', { cat: catName });
      const gamesSuffixLabel = i18n.t('seo.games_suffix', { cat: catName });

      const categorySchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${canonical}#category`,
            "name": freeOnlineCatHeading,
            "description": desc,
            "url": canonical,
            "inLanguage": loc,
            "numberOfItems": catGames.length,
            "isPartOf": {
              "@type": "WebSite",
              "name": SITE_CONFIG.name,
              "url": domain
            }
          },
          {
            "@type": "ItemList",
            "@id": `${canonical}#itemlist`,
            "name": gamesSuffixLabel,
            "itemListElement": catGames.slice(0, 24).map((g, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "name": g.title,
              "url": isEn ? `${domain}/game/${g.id}` : `${domain}/${loc}/game/${g.id}`
            }))
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${canonical}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": homeLabel, "item": homeUrl },
              { "@type": "ListItem", "position": 2, "name": gamesSuffixLabel, "item": canonical }
            ]
          }
        ]
      };

      const gameLinkPrefix = isEn ? '/game' : `/${loc}/game`;
      const homeLink = isEn ? '/' : `/${loc}`;
      const categoryHtml = `
        <main class="category-prerender-layout" style="max-width: 1200px; margin: 0 auto; padding: 24px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
            <a href="${homeLink}" style="color: #00f3ff; text-decoration: none;">${escapeHtml(homeLabel)}</a> &gt; 
            <span style="color: #ffffff;">${escapeHtml(gamesSuffixLabel)}</span>
          </nav>
          <header style="margin-bottom: 28px;">
            <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">${escapeHtml(freeOnlineCatHeading)}</h1>
            <p style="color: #94a3b8; font-size: 1rem; margin: 0; max-width: 800px; line-height: 1.6;">${escapeHtml(desc)}</p>
          </header>
          <section aria-label="${escapeHtml(gamesSuffixLabel)}">
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px;">
              ${catGames.map(g => `
                <a href="${gameLinkPrefix}/${g.id}" style="display: block; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; overflow: hidden; text-decoration: none; transition: transform 0.2s ease;">
                  <img src="${g.thumbnail}" alt="${escapeHtml(g.title)}" width="240" height="150" loading="lazy" style="width: 100%; height: 140px; object-fit: cover; display: block;" />
                  <div style="padding: 12px;">
                    <h2 style="font-size: 1rem; font-weight: 700; color: #ffffff; margin: 0 0 6px 0;">${escapeHtml(g.title)}</h2>
                    <p style="font-size: 0.8rem; color: #94a3b8; margin: 0; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${escapeHtml(g.description)}</p>
                  </div>
                </a>
              `).join('')}
            </div>
          </section>
        </main>
      `;

      let html = applyMetaReplacements(template, {
        title,
        desc,
        canonical,
        image: catGames[0]?.thumbnail || null
      }, loc);
      html = injectDynamicSchema(html, categorySchema);
      html = replaceAppMount(html, wrapInPortalShell(categoryHtml, routePath, loc));

      const catDir = isEn ? path.join(distDir, 'category', cat) : path.join(distDir, loc, 'category', cat);
      if (!fs.existsSync(catDir)) fs.mkdirSync(catDir, { recursive: true });
      fs.writeFileSync(path.join(catDir, 'index.html'), html, 'utf8');
    });
  });

  // 2b. Generate for Controlled Tags across all 8 locales
  Object.keys(TAGS_METADATA).forEach(tag => {
    const details = getTagDetails(tag);
    const tagGames = GAMES_DATABASE.filter(g => Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === tag.toLowerCase()));

    LOCALES.forEach(loc => {
      i18n.setLocale(loc);
      const isEn = loc === 'en';
      const canonical = isEn ? `${domain}/tag/${tag}` : `${domain}/${loc}/tag/${tag}`;
      const routePath = isEn ? `/tag/${tag}` : `/${loc}/tag/${tag}`;
      const title = i18n.t('seo.tag_title', { tag: details.title, site: SITE_CONFIG.name });
      const desc = i18n.t('seo.tag_desc', { tag: details.title, site: SITE_CONFIG.name });
      const homeLabel = i18n.t('seo.breadcrumb_home');
      const homeUrl = isEn ? `${domain}/` : `${domain}/${loc}`;

      const tagSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `${canonical}#tag`,
            "name": title,
            "description": desc,
            "url": canonical,
            "inLanguage": loc,
            "numberOfItems": tagGames.length,
            "isPartOf": {
              "@type": "WebSite",
              "name": SITE_CONFIG.name,
              "url": domain
            }
          },
          {
            "@type": "ItemList",
            "@id": `${canonical}#itemlist`,
            "name": details.title,
            "itemListElement": tagGames.slice(0, 24).map((g, idx) => ({
              "@type": "ListItem",
              "position": idx + 1,
              "name": g.title,
              "url": isEn ? `${domain}/game/${g.id}` : `${domain}/${loc}/game/${g.id}`
            }))
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${canonical}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": homeLabel, "item": homeUrl },
              { "@type": "ListItem", "position": 2, "name": details.title, "item": canonical }
            ]
          }
        ]
      };

      const gameLinkPrefix = isEn ? '/game' : `/${loc}/game`;
      const homeLink = isEn ? '/' : `/${loc}`;
      const tagHtml = `
        <main class="tag-prerender-layout" style="max-width: 1200px; margin: 0 auto; padding: 24px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
            <a href="${homeLink}" style="color: #00f3ff; text-decoration: none;">${escapeHtml(homeLabel)}</a> &gt; 
            <span style="color: #ffffff;">${escapeHtml(details.title)}</span>
          </nav>
          <header style="margin-bottom: 28px;">
            <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">${escapeHtml(i18n.t('seo.free_online_games', { cat: details.title }))}</h1>
            <p style="color: #94a3b8; font-size: 1rem; margin: 0; max-width: 800px; line-height: 1.6;">${escapeHtml(desc)}</p>
          </header>
          <section aria-label="${escapeHtml(details.title)}">
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px;">
              ${tagGames.map(g => `
                <a href="${gameLinkPrefix}/${g.id}" style="display: block; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; overflow: hidden; text-decoration: none; transition: transform 0.2s ease;">
                  <img src="${g.thumbnail}" alt="${escapeHtml(g.title)}" width="240" height="150" loading="lazy" style="width: 100%; height: 140px; object-fit: cover; display: block;" />
                  <div style="padding: 12px;">
                    <h2 style="font-size: 1rem; font-weight: 700; color: #ffffff; margin: 0 0 6px 0;">${escapeHtml(g.title)}</h2>
                    <p style="font-size: 0.8rem; color: #94a3b8; margin: 0; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${escapeHtml(g.description)}</p>
                  </div>
                </a>
              `).join('')}
            </div>
          </section>
        </main>
      `;

      let html = applyMetaReplacements(template, {
        title,
        desc,
        canonical,
        image: tagGames[0]?.thumbnail || null
      }, loc);
      html = injectDynamicSchema(html, tagSchema);
      html = replaceAppMount(html, wrapInPortalShell(tagHtml, routePath, loc));

      const tagDir = isEn ? path.join(distDir, 'tag', tag) : path.join(distDir, loc, 'tag', tag);
      if (!fs.existsSync(tagDir)) fs.mkdirSync(tagDir, { recursive: true });
      fs.writeFileSync(path.join(tagDir, 'index.html'), html, 'utf8');
    });
  });

  // 3. Generate for Games across all 8 locales (with visible FAQ section matching schema DEF-12-02)
  GAMES_DATABASE.forEach(game => {
    const relatedGames = GAMES_DATABASE
      .filter(g => g.category === game.category && g.id !== game.id)
      .slice(0, 4);

    const baseSchema = generateGameSchema(game);
    const controlsText = (game.controls && (game.controls.summary || game.controls.touch)) || (typeof game.controls === 'string' ? game.controls : 'Touchscreen taps or keyboard arrows/WASD');

    LOCALES.forEach(loc => {
      i18n.setLocale(loc);
      const isEn = loc === 'en';
      const catName = i18n.t(`seo.cat_${game.category}`);
      const canonical = isEn ? `${domain}/game/${game.id}` : `${domain}/${loc}/game/${game.id}`;
      const routePath = isEn ? `/game/${game.id}` : `/${loc}/game/${game.id}`;
      const gameLinkPrefix = isEn ? '/game' : `/${loc}/game`;
      const catLinkPrefix = isEn ? '/category' : `/${loc}/category`;
      const homeLink = isEn ? '/' : `/${loc}`;
      const homeLabel = i18n.t('seo.breadcrumb_home');

      const title = i18n.t('seo.game_title', { title: game.title, site: SITE_CONFIG.name });
      const desc = i18n.t('seo.game_desc', { title: game.title, site: SITE_CONFIG.name, desc: game.description });
      const image = game.thumbnail.startsWith('http') ? game.thumbnail : `${domain}${game.thumbnail}`;

      const q1 = i18n.t('seo.faq_q1', { title: game.title });
      const a1 = i18n.t('seo.faq_a1', { title: game.title, cat: catName, controls: controlsText });
      const q2 = i18n.t('seo.faq_q2', { title: game.title });
      const a2 = i18n.t('seo.faq_a2', { title: game.title });
      const q3 = i18n.t('seo.faq_q3', { title: game.title });
      const a3 = i18n.t('seo.faq_a3', { title: game.title });

      const schema = getLocalizedSchema(baseSchema, loc, canonical, {
        desc,
        catName,
        catUrl: `${domain}${catLinkPrefix}/${game.category}`,
        q1, a1, q2, a2, q3, a3
      });

      const gameContent = `
        <main class="prerendered-game-layout" style="max-width: 1100px; margin: 0 auto; padding: 24px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
            <a href="${homeLink}" style="color: #00f3ff; text-decoration: none;">${escapeHtml(homeLabel)}</a> &gt; 
            <a href="${catLinkPrefix}/${game.category}" style="color: #00f3ff; text-decoration: none;">${escapeHtml(catName)}</a> &gt; 
            <span style="color: #ffffff;">${escapeHtml(game.title)}</span>
          </nav>

          <header style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; flex-wrap: wrap;">
            <div>
              <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">${escapeHtml(game.title)}</h1>
              <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; font-size: 0.85rem; color: #94a3b8;">
                <span style="padding: 2px 8px; border-radius: 4px; background: rgba(0, 243, 255, 0.1); color: #00f3ff; border: 1px solid rgba(0, 243, 255, 0.3);">${escapeHtml(i18n.t('seo.kid_safe_badge'))}</span>
                <span>${escapeHtml(i18n.t('seo.by_creator', { creator: game.creator || SITE_CONFIG.author }))}</span>
                <span>•</span>
                <span>${escapeHtml(i18n.t('seo.category_label'))} <a href="${catLinkPrefix}/${game.category}" style="color: #00f3ff; text-decoration: none;">${escapeHtml(catName)}</a></span>
                <span>•</span>
                <span>${escapeHtml(i18n.t('seo.updated_label'))} ${escapeHtml(game.updatedAt || '2026')}</span>
              </div>
            </div>
            <div>
              <a href="${gameLinkPrefix}/${game.id}" style="display: inline-block; padding: 12px 28px; background: #00f3ff; color: #07090e; font-weight: 700; border-radius: 8px; text-decoration: none; font-size: 1rem; box-shadow: 0 0 20px rgba(0, 243, 255, 0.35);">
                ${escapeHtml(i18n.t('seo.play_game_now', { title: game.title }))}
              </a>
            </div>
          </header>

          <div style="margin-bottom: 28px; text-align: center; border-radius: 12px; overflow: hidden; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08);">
            <img src="${game.thumbnail}" alt="${escapeHtml(game.title)} gameplay screenshot" width="400" height="300" style="max-width: 100%; height: auto; display: block; margin: 0 auto; object-fit: cover;" />
          </div>

          <article style="background: rgba(13, 17, 28, 0.7); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 24px; margin-bottom: 28px;">
            <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 0; margin-bottom: 12px;">${escapeHtml(i18n.t('seo.about_game', { title: game.title }))}</h2>
            <p style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(game.description)}</p>
            
            <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 24px; margin-bottom: 12px;">${escapeHtml(i18n.t('seo.how_to_play'))}</h2>
            <div style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(game.howToPlay || game.description)}</div>

            <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 24px; margin-bottom: 12px;">${escapeHtml(i18n.t('seo.controls_keybindings'))}</h2>
            <p style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(controlsText)}</p>

            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              ${(game.tags || []).map(tag => `<span style="padding: 4px 10px; border-radius: 6px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 0.8rem; color: #94a3b8;">#${escapeHtml(tag)}</span>`).join('')}
            </div>
          </article>

          <!-- Visible FAQ Section Matching Schema.org FAQPage (DEF-12-02) -->
          <section class="game-faq-section" style="margin-top: 28px; padding: 24px; background: rgba(13, 17, 28, 0.7); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px;">
            <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 0; margin-bottom: 16px;">${escapeHtml(i18n.t('seo.faq_heading'))}</h2>
            <div class="faq-item" style="margin-bottom: 16px;">
              <h3 style="font-size: 1rem; color: #00f3ff; margin-bottom: 6px;">${escapeHtml(q1)}</h3>
              <p style="color: #94a3b8; font-size: 0.9rem; line-height: 1.6; margin: 0;">${escapeHtml(a1)}</p>
            </div>
            <div class="faq-item" style="margin-bottom: 16px;">
              <h3 style="font-size: 1rem; color: #00f3ff; margin-bottom: 6px;">${escapeHtml(q2)}</h3>
              <p style="color: #94a3b8; font-size: 0.9rem; line-height: 1.6; margin: 0;">${escapeHtml(a2)}</p>
            </div>
            <div class="faq-item">
              <h3 style="font-size: 1rem; color: #00f3ff; margin-bottom: 6px;">${escapeHtml(q3)}</h3>
              <p style="color: #94a3b8; font-size: 0.9rem; line-height: 1.6; margin: 0;">${escapeHtml(a3)}</p>
            </div>
          </section>

          <section aria-label="Related Games" style="margin-top: 36px;">
            <h2 style="font-size: 1.3rem; color: #ffffff; margin-bottom: 16px;">${escapeHtml(i18n.t('seo.more_free_games', { cat: catName }))}</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px;">
              ${relatedGames.map(rel => `
                <a href="${gameLinkPrefix}/${rel.id}" style="display: block; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; overflow: hidden; text-decoration: none;">
                  <img src="${rel.thumbnail}" alt="${escapeHtml(rel.title)}" width="200" height="120" style="width: 100%; height: 120px; object-fit: cover; display: block;" loading="lazy" />
                  <div style="padding: 10px;">
                    <h3 style="margin: 0; font-size: 0.95rem; color: #ffffff; font-weight: 600;">${escapeHtml(rel.title)}</h3>
                    <p style="margin: 4px 0 0 0; font-size: 0.8rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(rel.description)}</p>
                  </div>
                </a>
              `).join('')}
            </div>
          </section>
        </main>
      `;

      let html = applyMetaReplacements(template, {
        title,
        desc,
        canonical,
        image
      }, loc);
      html = injectDynamicSchema(html, schema);
      html = replaceAppMount(html, wrapInPortalShell(gameContent, routePath, loc));

      const gameDir = isEn ? path.join(distDir, 'game', game.id) : path.join(distDir, loc, 'game', game.id);
      if (!fs.existsSync(gameDir)) fs.mkdirSync(gameDir, { recursive: true });
      fs.writeFileSync(path.join(gameDir, 'index.html'), html, 'utf8');
    });
  });
  
  // 4. Pre-render Search and Favorites Shells across all 8 locales
  LOCALES.forEach(loc => {
    i18n.setLocale(loc);
    const isEn = loc === 'en';
    const searchCanonical = isEn ? `${domain}/search` : `${domain}/${loc}/search`;
    const searchDir = isEn ? path.join(distDir, 'search') : path.join(distDir, loc, 'search');
    let searchHtml = applyMetaReplacements(template, {
      title: i18n.t('seo.search_title', { site: SITE_CONFIG.name }),
      desc: i18n.t('seo.search_desc', { site: SITE_CONFIG.name }),
      canonical: searchCanonical,
      robots: 'noindex, follow'
    }, loc);
    if (!fs.existsSync(searchDir)) fs.mkdirSync(searchDir, { recursive: true });
    fs.writeFileSync(path.join(searchDir, 'index.html'), searchHtml, 'utf8');

    const favCanonical = isEn ? `${domain}/favorites` : `${domain}/${loc}/favorites`;
    const favDir = isEn ? path.join(distDir, 'favorites') : path.join(distDir, loc, 'favorites');
    let favHtml = applyMetaReplacements(template, {
      title: i18n.t('seo.favorites_title', { site: SITE_CONFIG.name }),
      desc: i18n.t('seo.favorites_desc', { site: SITE_CONFIG.name }),
      canonical: favCanonical,
      robots: 'noindex, nofollow'
    }, loc);
    if (!fs.existsSync(favDir)) fs.mkdirSync(favDir, { recursive: true });
    fs.writeFileSync(path.join(favDir, 'index.html'), favHtml, 'utf8');
  });

  // 5. Pre-render Root Homepage Shell across all 8 locales (DEF-BOOT-03, DEF-01-01, DEF-01-02, DEF-26-01)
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
      canonical: homeCanonical
    }, loc);
    rootHtml = replaceAppMount(rootHtml, homePrerenderMarkup);

    const homeDir = isEn ? distDir : path.join(distDir, loc);
    if (!fs.existsSync(homeDir)) fs.mkdirSync(homeDir, { recursive: true });
    fs.writeFileSync(path.join(homeDir, 'index.html'), rootHtml, 'utf8');
  }
  i18n.setLocale('en');
  console.log('[ Pre-render ] dist/index.html and localized homepages compiled with 24 instant-boot game cards.');

  console.log(`[ Pre-render ] 400 game routes (50x8), 32 category routes (4x8), 64 tag routes (8x8), 40 legal pages (5x8), search, favorites, and 8 homepages pre-rendered successfully across all 8 locales.`);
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
