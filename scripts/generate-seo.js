/**
 * Nexora SEO Sitemap & Robots Automation Generator
 * Scans the active games database dynamically to compile valid, edge-ready sitemaps and robots constraints.
 * Triggered automatically during npm run build/dev sequences.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
import { SITE_CONFIG } from '../site.config.js';

// Resolve directory roots in ESM context
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const domain = SITE_CONFIG.url;

function generateSitemap() {
  console.log('Generating production sitemap.xml maps...');

  const categories = ['arcade', 'action', 'puzzle', 'racing'];
  const legalPages = ['privacy', 'terms', 'about', 'contact', 'dmca'];
  const today = new Date().toISOString().split('T')[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Core Layout Maps -->
  <url>
    <loc>${domain}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${domain}/search</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>
`;

  // Render static legal pages
  legalPages.forEach(page => {
    xml += `  <url>
    <loc>${domain}/${page}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>\n`;
  });

  // Render static category portals
  categories.forEach(cat => {
    xml += `  <url>
    <loc>${domain}/category/${cat}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
  });

  // Render dynamic sandboxed HTML5 canvas game links
  GAMES_DATABASE.forEach(game => {
    xml += `  <url>
    <loc>${domain}/game/${game.id}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>\n`;
  });

  xml += `</urlset>`;

  // Save to root
  fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), xml, 'utf8');
  console.log('[ Sitemap ] Root sitemap.xml compiled successfully.');

  // Save to /dist if compilation directory exists
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
    console.log('[ Sitemap ] Dist /dist/sitemap.xml synced successfully.');
  }
}

function generateRobots() {
  console.log('Generating crawler robots.txt guidelines...');

  const content = `User-agent: *
Allow: /

# Sitemap indices
Sitemap: ${domain}/sitemap.xml
`;

  // Save to root
  fs.writeFileSync(path.join(rootDir, 'robots.txt'), content, 'utf8');
  console.log('[ Robots ] Root robots.txt compiled successfully.');

  // Save to /dist if exists
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'robots.txt'), content, 'utf8');
    console.log('[ Robots ] Dist /dist/robots.txt synced successfully.');
  }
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

function syncGamesDirectory() {
  console.log('Syncing games directory to dist...');
  const gamesSrc = path.join(rootDir, 'games');
  const gamesDest = path.join(rootDir, 'dist', 'games');

  try {
    copyFolderRecursiveSync(gamesSrc, gamesDest);
    console.log('[ Games Sync ] Games directory mirrored to /dist/games successfully.');
  } catch (err) {
    console.error('Failed to mirror games directory to dist:', err);
  }
}

function syncServiceWorker() {
  console.log('Syncing service worker and offline templates to dist...');
  const swSrc = path.join(rootDir, 'sw.js');
  const swDest = path.join(rootDir, 'dist', 'sw.js');
  const offlineSrc = path.join(rootDir, 'offline.html');
  const offlineDest = path.join(rootDir, 'dist', 'offline.html');

  try {
    if (fs.existsSync(swSrc)) {
      fs.writeFileSync(swDest, fs.readFileSync(swSrc));
      console.log('[ PWA Sync ] sw.js mirrored to /dist/sw.js successfully.');
    }
    if (fs.existsSync(offlineSrc)) {
      fs.writeFileSync(offlineDest, fs.readFileSync(offlineSrc));
      console.log('[ PWA Sync ] offline.html mirrored to /dist/offline.html successfully.');
    }
  } catch (err) {
    console.error('Failed to mirror sw.js or offline.html to dist:', err);
  }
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

  // Generate for Categories
  const categories = ['arcade', 'action', 'puzzle', 'racing'];
  categories.forEach(cat => {
    const title = `Free ${cat.charAt(0).toUpperCase() + cat.slice(1)} Games Online (Instant Play) | NexoraGames`;
    const desc = `Explore the best collection of ${cat} games on NexoraGames. Sleek futuristic layouts, instant loading, and no downloads required.`;
    
    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="https://nexora.io/category/${cat}">`)
      .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
      .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="https://nexora.io/category/${cat}">`)
      .replace(/<meta property="twitter:title" content=".*?">/, `<meta property="twitter:title" content="${title}">`)
      .replace(/<meta property="twitter:description" content=".*?">/, `<meta property="twitter:description" content="${desc}">`)
      .replace(/<meta property="twitter:url" content=".*?">/, `<meta property="twitter:url" content="https://nexora.io/category/${cat}">`);

    const catDir = path.join(distDir, 'category', cat);
    if (!fs.existsSync(catDir)) fs.mkdirSync(catDir, { recursive: true });
    fs.writeFileSync(path.join(catDir, 'index.html'), html, 'utf8');
  });

  // Generate for Games
  GAMES_DATABASE.forEach(game => {
    const title = `${game.title} - Play Free Online (Instant Play) | NexoraGames`;
    const desc = `Play ${game.title} for free instantly on NexoraGames. A high-performance HTML5 game with instant play and no downloads.`;
    const image = game.thumbnail.startsWith('http') ? game.thumbnail : `https://nexora.io${game.thumbnail}`;
    
    const schema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          "name": game.title,
          "applicationCategory": "GameApplication",
          "operatingSystem": "Web Browser",
          "description": desc,
          "offers": { "@type": "Offer", "price": "0.00", "priceCurrency": "USD" }
        },
        {
          "@type": "VideoGame",
          "name": game.title,
          "applicationCategory": "Game",
          "operatingSystem": "Web Browser",
          "playMode": "SinglePlayer",
          "description": desc,
          "genre": game.category,
          "image": image,
          "offers": { "@type": "Offer", "price": "0.00", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
          "publisher": { "@type": "Organization", "name": "NexoraGames" },
          "author": { "@type": "Organization", "name": game.creator }
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://nexora.io" },
            { "@type": "ListItem", "position": 2, "name": game.category.charAt(0).toUpperCase() + game.category.slice(1), "item": `https://nexora.io/category/${game.category}` },
            { "@type": "ListItem", "position": 3, "name": game.title, "item": `https://nexora.io/game/${game.id}` }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": `Is ${game.title} free to play?`,
              "acceptedAnswer": { "@type": "Answer", "text": "Yes, it is completely free to play directly in your web browser with no downloads required." }
            }
          ]
        }
      ]
    };

    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="https://nexora.io/game/${game.id}">`)
      .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
      .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="https://nexora.io/game/${game.id}">`)
      .replace(/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${image}">`)
      .replace(/<meta property="twitter:title" content=".*?">/, `<meta property="twitter:title" content="${title}">`)
      .replace(/<meta property="twitter:description" content=".*?">/, `<meta property="twitter:description" content="${desc}">`)
      .replace(/<meta property="twitter:url" content=".*?">/, `<meta property="twitter:url" content="https://nexora.io/game/${game.id}">`)
      .replace(/<meta property="twitter:image" content=".*?">/, `<meta property="twitter:image" content="${image}">`)
      .replace('<script type="application/ld+json" id="seo-schema-dynamic"></script>', `<script type="application/ld+json" id="seo-schema-dynamic">${JSON.stringify(schema)}</script>`);

    const gameDir = path.join(distDir, 'game', game.id);
    if (!fs.existsSync(gameDir)) fs.mkdirSync(gameDir, { recursive: true });
    fs.writeFileSync(path.join(gameDir, 'index.html'), html, 'utf8');
  });
  
  console.log('[ Pre-render ] 40+ dynamic routes pre-rendered successfully.');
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


