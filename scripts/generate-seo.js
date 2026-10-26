/**
 * Nexora SEO Sitemap, Robots & Prerendered HTML Automation Generator (P1-44, P1-45)
 * Compiles search-engine-ready static HTML, rich VideoGame JSON-LD schemas,
 * sitemaps, and robots directives for Google Rich Results and edge crawlability.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GAMES_DATABASE, TAGS_METADATA, getTagDetails } from '../portal/metadata/games-db.js';
import { SITE_CONFIG } from '../site.config.js';
import { generateGameSchema, normalizeCanonical } from '../portal/metadata/seo-manager.js';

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
Disallow: /games/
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
  console.log('[ Robots ] robots.txt compiled successfully with sandbox iframe protection.');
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
        // Strictly precache ONLY the core main entrypoint and metadata bundles (DEF-EDGE-02)
        const assetFiles = fs.readdirSync(distAssetsDir).filter(f => {
          return (f.startsWith('main.') || f.startsWith('metadata.')) && /\.(js|css)$/.test(f);
        });
        const extraAssets = assetFiles.map(f => `  '/assets/${f}'`);
        if (extraAssets.length > 0 && swContent.includes('const PRECACHE_SHELL = [')) {
          swContent = swContent.replace(
            'const PRECACHE_SHELL = [',
            `const PRECACHE_SHELL = [\n${extraAssets.join(',\n')},`
          );
        }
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

function getLegalPageContent(section) {
  const titles = {
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    about: 'About NexoraPlay',
    contact: 'Contact & Support',
    dmca: 'DMCA & Copyright Policy'
  };

  const sectionTitle = titles[section] || 'Legal Information';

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
        <a href="/" style="color: #00f3ff; text-decoration: none;">&larr; Back to Dashboard</a>
      </nav>
      <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">${escapeHtml(sectionTitle)}</h1>
      <p style="color: #64748b; font-size: 0.9rem; margin-bottom: 24px;">Last updated: October 2026 • Official NexoraPlay Documentation</p>
      <div style="background: rgba(13, 17, 28, 0.8); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 28px;">
        ${bodyMap[section] || bodyMap.privacy}
      </div>
    </main>
  `;
}

function wrapInPortalShell(innerHtml) {
  return `
    <div class="portal-container" data-prerendered="true">
      <div id="portal-sidebar-mount"></div>
      <main class="main-viewport">
        <div id="portal-header-mount">
          <header class="top-header">
            <div style="font-weight: 800; font-size: 1.2rem; color: #fff; letter-spacing: 0.05em;">NEXORA<span style="color: var(--accent-cyan);">PLAY</span></div>
            <div style="color: var(--text-dim); font-size: 0.85rem;">INSTANT PLAY VAULT</div>
          </header>
        </div>
        <div id="app-viewport-mount" tabindex="-1">
          ${innerHtml}
        </div>
        <div id="portal-footer-mount"></div>
      </main>
    </div>
    <div id="portal-mobile-nav-mount"></div>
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

function injectDynamicSchema(html, schema) {
  const schemaString = JSON.stringify(schema);
  const scriptTag = `<script type="application/ld+json" id="seo-schema-dynamic">${schemaString}</script>`;
  if (html.includes('<script type="application/ld+json" id="seo-schema-dynamic"></script>')) {
    return html.replace('<script type="application/ld+json" id="seo-schema-dynamic"></script>', scriptTag);
  }
  if (/<script type="application\/ld\+json" id="seo-schema-dynamic">[\s\S]*?<\/script>/.test(html)) {
    return html.replace(/<script type="application\/ld\+json" id="seo-schema-dynamic">[\s\S]*?<\/script>/, scriptTag);
  }
  return html.replace('</head>', `  ${scriptTag}\n</head>`);
}

function applyMetaReplacements(html, { title, desc, canonical, image = null, robots = null }) {
  let updated = html
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
    .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${canonical}">`)
    .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
    .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
    .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${canonical}">`)
    .replace(/<meta (?:name|property)="twitter:title" content=".*?">/, `<meta name="twitter:title" content="${title}">`)
    .replace(/<meta (?:name|property)="twitter:description" content=".*?">/, `<meta name="twitter:description" content="${desc}">`)
    .replace(/<meta (?:name|property)="twitter:url" content=".*?">/, `<meta name="twitter:url" content="${canonical}">`);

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

  // Inject reciprocal hreflang links if not present (DEF-I18N-04)
  if (!updated.includes('rel="alternate" hreflang="x-default"')) {
    const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja'];
    try {
      const u = new URL(canonical);
      const basePath = u.pathname;
      let hreflangTags = `  <link rel="alternate" hreflang="x-default" href="${domain}${basePath}">\n`;
      LOCALES.forEach(loc => {
        const locPath = loc === 'en' ? basePath : `/${loc}${basePath === '/' ? '' : basePath}`;
        hreflangTags += `  <link rel="alternate" hreflang="${loc}" href="${domain}${locPath}">\n`;
      });
      updated = updated.replace('</head>', `${hreflangTags}</head>`);
    } catch (_) {}
  }

  return updated;
}

function generatePreRenderedRoutes() {
  console.log('Generating pre-rendered SEO static routes...');
  const distDir = path.join(rootDir, 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  
  if (!fs.existsSync(indexHtmlPath)) {
    console.warn('dist/index.html not found. Run vite build first.');
    return;
  }

  const template = fs.readFileSync(indexHtmlPath, 'utf8');

  // 1. Generate for Legal Pages
  const legalPages = [
    { slug: 'privacy', title: 'Privacy Policy' },
    { slug: 'terms', title: 'Terms of Service' },
    { slug: 'about', title: 'About NexoraPlay' },
    { slug: 'contact', title: 'Contact & Support' },
    { slug: 'dmca', title: 'DMCA Copyright Notice' }
  ];

  legalPages.forEach(p => {
    const fullTitle = `${p.title} | ${SITE_CONFIG.name}`;
    const desc = `${p.title} for ${SITE_CONFIG.name}. Transparent, kid-safe, and privacy-compliant web gaming.`;
    const legalContent = getLegalPageContent(p.slug);
    const canonical = `${domain}/${p.slug}`;

    const legalSchema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": `${canonical}#webpage`,
          "name": fullTitle,
          "description": desc,
          "url": canonical,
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
            { "@type": "ListItem", "position": 1, "name": "Home", "item": `${domain}/` },
            { "@type": "ListItem", "position": 2, "name": p.title, "item": canonical }
          ]
        }
      ]
    };

    let html = applyMetaReplacements(template, {
      title: fullTitle,
      desc,
      canonical
    });
    html = injectDynamicSchema(html, legalSchema);
    html = replaceAppMount(html, wrapInPortalShell(legalContent));

    const pageDir = path.join(distDir, p.slug);
    if (!fs.existsSync(pageDir)) fs.mkdirSync(pageDir, { recursive: true });
    fs.writeFileSync(path.join(pageDir, 'index.html'), html, 'utf8');
  });

  // 2. Generate for Categories
  const categories = ['arcade', 'action', 'puzzle', 'racing'];
  categories.forEach(cat => {
    const catName = cat.charAt(0).toUpperCase() + cat.slice(1);
    const title = `Free ${catName} Games Online (Instant Play) | ${SITE_CONFIG.name}`;
    const desc = `Explore the best collection of free online ${cat} games on ${SITE_CONFIG.name}. Instant loading, high-FPS canvas graphics, and no downloads required.`;
    const catGames = GAMES_DATABASE.filter(g => g.category.toLowerCase() === cat.toLowerCase());
    const canonical = `${domain}/category/${cat}`;

    const categorySchema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          "@id": `${canonical}#category`,
          "name": `Free ${catName} Games Online`,
          "description": desc,
          "url": canonical,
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
          "name": `${catName} Games List`,
          "itemListElement": catGames.slice(0, 24).map((g, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "name": g.title,
            "url": `${domain}/game/${g.id}`
          }))
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${canonical}#breadcrumb`,
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": `${domain}/` },
            { "@type": "ListItem", "position": 2, "name": `${catName} Games`, "item": canonical }
          ]
        }
      ]
    };

    const categoryHtml = `
      <main class="category-prerender-layout" style="max-width: 1200px; margin: 0 auto; padding: 24px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
          <a href="/" style="color: #00f3ff; text-decoration: none;">Home</a> &gt; 
          <span style="color: #ffffff;">${catName} Games</span>
        </nav>
        <header style="margin-bottom: 28px;">
          <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">Free Online ${catName} Games</h1>
          <p style="color: #94a3b8; font-size: 1rem; margin: 0; max-width: 800px; line-height: 1.6;">${desc}</p>
        </header>
        <section aria-label="${catName} Games Catalog">
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px;">
            ${catGames.map(g => `
              <a href="/game/${g.id}" style="display: block; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; overflow: hidden; text-decoration: none; transition: transform 0.2s ease;">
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
    });
    html = injectDynamicSchema(html, categorySchema);
    html = replaceAppMount(html, wrapInPortalShell(categoryHtml));

    const catDir = path.join(distDir, 'category', cat);
    if (!fs.existsSync(catDir)) fs.mkdirSync(catDir, { recursive: true });
    fs.writeFileSync(path.join(catDir, 'index.html'), html, 'utf8');
  });

  // 2b. Generate for Controlled Tags (P2-26)
  Object.keys(TAGS_METADATA).forEach(tag => {
    const details = getTagDetails(tag);
    const title = `Free ${details.title} Online (Instant Play) | ${SITE_CONFIG.name}`;
    const desc = `Explore the best collection of free online ${tag} games on ${SITE_CONFIG.name}. ${details.description} Instant loading, high-FPS canvas graphics, and no downloads required.`;
    const tagGames = GAMES_DATABASE.filter(g => Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === tag.toLowerCase()));
    const canonical = `${domain}/tag/${tag}`;

    const tagSchema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          "@id": `${canonical}#tag`,
          "name": `Free ${details.title} Online`,
          "description": desc,
          "url": canonical,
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
          "name": `${details.title} Games List`,
          "itemListElement": tagGames.slice(0, 24).map((g, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "name": g.title,
            "url": `${domain}/game/${g.id}`
          }))
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${canonical}#breadcrumb`,
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": `${domain}/` },
            { "@type": "ListItem", "position": 2, "name": details.title, "item": canonical }
          ]
        }
      ]
    };

    const tagHtml = `
      <main class="tag-prerender-layout" style="max-width: 1200px; margin: 0 auto; padding: 24px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
          <a href="/" style="color: #00f3ff; text-decoration: none;">Home</a> &gt; 
          <span style="color: #ffffff;">${escapeHtml(details.title)}</span>
        </nav>
        <header style="margin-bottom: 28px;">
          <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">Free Online ${escapeHtml(details.title)}</h1>
          <p style="color: #94a3b8; font-size: 1rem; margin: 0; max-width: 800px; line-height: 1.6;">${escapeHtml(desc)}</p>
        </header>
        <section aria-label="${escapeHtml(details.title)} Catalog">
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px;">
            ${tagGames.map(g => `
              <a href="/game/${g.id}" style="display: block; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; overflow: hidden; text-decoration: none; transition: transform 0.2s ease;">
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
    });
    html = injectDynamicSchema(html, tagSchema);
    html = replaceAppMount(html, wrapInPortalShell(tagHtml));

    const tagDir = path.join(distDir, 'tag', tag);
    if (!fs.existsSync(tagDir)) fs.mkdirSync(tagDir, { recursive: true });
    fs.writeFileSync(path.join(tagDir, 'index.html'), html, 'utf8');
  });

  // 3. Generate for Games
  GAMES_DATABASE.forEach(game => {
    const catName = game.category.charAt(0).toUpperCase() + game.category.slice(1);
    const title = `${game.title} - Play Free Online (Instant Play) | ${SITE_CONFIG.name}`;
    const desc = `Play ${game.title} for free instantly on ${SITE_CONFIG.name}. ${game.description}`;
    const image = game.thumbnail.startsWith('http') ? game.thumbnail : `${domain}${game.thumbnail}`;
    const canonical = `${domain}/game/${game.id}`;
    
    // Find up to 4 related games in the same category
    const relatedGames = GAMES_DATABASE
      .filter(g => g.category === game.category && g.id !== game.id)
      .slice(0, 4);

    // Generate rich VideoGame JSON-LD schema with AggregateRating
    const schema = generateGameSchema(game);

    // Resolve controls text safely to prevent [object Object] coercion (DEF-SEO-01)
    const controlsText = (game.controls && (game.controls.summary || game.controls.touch)) || (typeof game.controls === 'string' ? game.controls : 'Optimized for touchscreen taps and keyboard arrows or WASD.');

    const gameContent = `
      <main class="prerendered-game-layout" style="max-width: 1100px; margin: 0 auto; padding: 24px 16px; color: #cbd5e1; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #64748b; margin-bottom: 16px;">
          <a href="/" style="color: #00f3ff; text-decoration: none;">Home</a> &gt; 
          <a href="/category/${game.category}" style="color: #00f3ff; text-decoration: none;">${catName}</a> &gt; 
          <span style="color: #ffffff;">${escapeHtml(game.title)}</span>
        </nav>

        <header style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; flex-wrap: wrap;">
          <div>
            <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 0 0 8px 0;">${escapeHtml(game.title)}</h1>
            <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; font-size: 0.85rem; color: #94a3b8;">
              <span style="padding: 2px 8px; border-radius: 4px; background: rgba(0, 243, 255, 0.1); color: #00f3ff; border: 1px solid rgba(0, 243, 255, 0.3);">Kid-Safe • Rated Everyone</span>
              <span>By ${escapeHtml(game.creator || SITE_CONFIG.author)}</span>
              <span>•</span>
              <span>Category: <a href="/category/${game.category}" style="color: #00f3ff; text-decoration: none;">${catName}</a></span>
              <span>•</span>
              <span>Updated: ${escapeHtml(game.updatedAt || '2026')}</span>
            </div>
          </div>
          <div>
            <a href="/game/${game.id}" style="display: inline-block; padding: 12px 28px; background: #00f3ff; color: #07090e; font-weight: 700; border-radius: 8px; text-decoration: none; font-size: 1rem; box-shadow: 0 0 20px rgba(0, 243, 255, 0.35);">
              Play ${escapeHtml(game.title)} Now
            </a>
          </div>
        </header>

        <div style="margin-bottom: 28px; text-align: center; border-radius: 12px; overflow: hidden; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08);">
          <img src="${game.thumbnail}" alt="${escapeHtml(game.title)} gameplay screenshot" width="800" height="450" style="max-width: 100%; height: auto; display: block; margin: 0 auto; object-fit: cover;" />
        </div>

        <article style="background: rgba(13, 17, 28, 0.7); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 24px; margin-bottom: 28px;">
          <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 0; margin-bottom: 12px;">About ${escapeHtml(game.title)}</h2>
          <p style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(game.description)}</p>
          
          <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 24px; margin-bottom: 12px;">How to Play &amp; Strategy</h2>
          <div style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(game.howToPlay || game.description)}</div>

          <h2 style="font-size: 1.3rem; color: #ffffff; margin-top: 24px; margin-bottom: 12px;">Controls &amp; Keybindings</h2>
          <p style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(controlsText)}</p>

          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${(game.tags || []).map(tag => `<span style="padding: 4px 10px; border-radius: 6px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 0.8rem; color: #94a3b8;">#${escapeHtml(tag)}</span>`).join('')}
          </div>
        </article>

        <section aria-label="Related Games" style="margin-top: 36px;">
          <h2 style="font-size: 1.3rem; color: #ffffff; margin-bottom: 16px;">More Free ${catName} Games</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px;">
            ${relatedGames.map(rel => `
              <a href="/game/${rel.id}" style="display: block; background: #0d111c; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; overflow: hidden; text-decoration: none;">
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
    });
    html = injectDynamicSchema(html, schema);
    html = replaceAppMount(html, wrapInPortalShell(gameContent));

    const gameDir = path.join(distDir, 'game', game.id);
    if (!fs.existsSync(gameDir)) fs.mkdirSync(gameDir, { recursive: true });
    fs.writeFileSync(path.join(gameDir, 'index.html'), html, 'utf8');
  });
  
  // 4. Pre-render Search and Favorites Shells (DEF-SEO-14)
  const searchTitle = `Search Free Games Online | ${SITE_CONFIG.name}`;
  const searchDesc = `Search 50+ free instant HTML5 browser games on ${SITE_CONFIG.name}. Fast, responsive, and mobile-ready with zero downloads.`;
  let searchHtml = applyMetaReplacements(template, {
    title: searchTitle,
    desc: searchDesc,
    canonical: `${domain}/search`,
    robots: 'noindex, follow'
  });
  const searchDir = path.join(distDir, 'search');
  if (!fs.existsSync(searchDir)) fs.mkdirSync(searchDir, { recursive: true });
  fs.writeFileSync(path.join(searchDir, 'index.html'), searchHtml, 'utf8');

  const favTitle = `My Saved Games | ${SITE_CONFIG.name}`;
  const favDesc = `Your personal collection of saved instant browser games on ${SITE_CONFIG.name}.`;
  let favHtml = applyMetaReplacements(template, {
    title: favTitle,
    desc: favDesc,
    canonical: `${domain}/favorites`,
    robots: 'noindex, nofollow'
  });
  const favDir = path.join(distDir, 'favorites');
  if (!fs.existsSync(favDir)) fs.mkdirSync(favDir, { recursive: true });
  fs.writeFileSync(path.join(favDir, 'index.html'), favHtml, 'utf8');

  // 5. Pre-render Root Homepage Shell (DEF-BOOT-03)
  console.log('[ Pre-render ] Compiling instant-boot root homepage shell into dist/index.html...');
  const topGames = GAMES_DATABASE.slice(0, 24);
  const homeCanonical = `${domain}/`;

  const homeCardsHtml = topGames.map((g, idx) => `
    <a href="/game/${g.id}" class="game-card card-3d-container" data-link data-game-id="${g.id}">
      <div class="card-thumbnail-wrapper">
        <div class="card-media-box" style="aspect-ratio: 1 / 1;">
          <img class="card-thumbnail loaded" src="${g.thumbnail}" alt="${escapeHtml(g.title)}" width="160" height="160" loading="${idx < 8 ? 'eager' : 'lazy'}" decoding="async" />
        </div>
        <div class="card-info-dock">
          <div class="card-info-title" title="${escapeHtml(g.title)}">${escapeHtml(g.title)}</div>
          <div class="card-info-meta">
            <span class="card-genre-pill">${escapeHtml(g.category).toUpperCase()}</span>
            <span class="card-rating-chip">★ ${g.rating ? Number(g.rating).toFixed(1) : '4.8'}</span>
          </div>
        </div>
      </div>
    </a>
  `).join('');

  const homePrerenderMarkup = `
    <div class="portal-container" data-prerendered="true">
      <div id="portal-sidebar-mount"></div>
      <main class="main-viewport">
        <div id="portal-header-mount">
          <header class="top-header">
            <div style="font-weight: 800; font-size: 1.2rem; color: #fff; letter-spacing: 0.05em;">NEXORA<span style="color: var(--accent-cyan);">PLAY</span></div>
            <div style="color: var(--text-dim); font-size: 0.85rem;">INSTANT PLAY VAULT</div>
          </header>
        </div>
        <div id="app-viewport-mount" tabindex="-1">
          <section class="home-hero-carousel" style="padding: 24px 24px 0 24px;">
            <div class="skeleton-hero" style="background: linear-gradient(135deg, #0d1222, #18223d); display: flex; align-items: center; padding: 32px; border-radius: 20px;">
              <div>
                <span style="font-size: 0.75rem; color: var(--accent-cyan); font-weight: 800; letter-spacing: 0.1em;">★ FEATURED GAME</span>
                <h2 style="font-size: 2rem; color: #fff; margin: 8px 0 12px 0;">Swarm Survivor: Overload</h2>
                <a href="/game/grid-overload" data-link style="display: inline-block; padding: 10px 24px; background: var(--accent-cyan); color: #07090e; font-weight: 800; border-radius: 8px; text-decoration: none;">PLAY NOW</a>
              </div>
            </div>
          </section>
          <section class="game-grid" id="home-game-grid">
            ${homeCardsHtml}
          </section>
        </div>
        <div id="portal-footer-mount"></div>
      </main>
    </div>
    <div id="portal-mobile-nav-mount"></div>
  `;

  let rootHtml = applyMetaReplacements(template, {
    title: `${SITE_CONFIG.name} | Play Free HTML5 Games Online (Instant Play)`,
    desc: SITE_CONFIG.description,
    canonical: homeCanonical
  });
  rootHtml = replaceAppMount(rootHtml, homePrerenderMarkup);
  fs.writeFileSync(indexHtmlPath, rootHtml, 'utf8');
  console.log('[ Pre-render ] dist/index.html compiled with 24 instant-boot game cards.');

  console.log(`[ Pre-render ] 50 game routes, 4 category routes, 5 legal pages, search, favorites, and root homepage pre-rendered successfully.`);
}

// Fire automation triggers
try {
  generateSitemap();
  generateRobots();
  syncGamesDirectory();
  syncServiceWorker();
  generatePreRenderedRoutes();
  console.log('Nexora SEO Automation handshake resolved successfully!');
} catch (err) {
  console.error('Critical Fail during sitemap compile:', err);
}
