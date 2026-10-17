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

  // Render controlled tag landing pages (P2-26)
  Object.keys(TAGS_METADATA).forEach(tag => {
    xml += `  <url>
    <loc>${domain}/tag/${tag}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>\n`;
  });

  // Render dynamic HTML5 canvas game links
  GAMES_DATABASE.forEach(game => {
    xml += `  <url>
    <loc>${domain}/game/${game.id}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>\n`;
  });

  xml += `</urlset>`;

  // Save to root and dist
  fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), xml, 'utf8');
  const publicDir = path.join(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  }
  const distDir = path.join(rootDir, 'dist');
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
  }
  console.log('[ Sitemap ] sitemap.xml compiled successfully.');
}

function generateRobots() {
  console.log('Generating crawler robots.txt guidelines...');

  const content = `User-agent: *
Allow: /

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
  console.log('[ Robots ] robots.txt compiled successfully.');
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
  const swSrc = path.join(rootDir, 'sw.js');
  const swDest = path.join(rootDir, 'dist', 'sw.js');
  const offlineSrc = path.join(rootDir, 'offline.html');
  const offlineDest = path.join(rootDir, 'dist', 'offline.html');

  try {
    if (fs.existsSync(swSrc)) {
      fs.writeFileSync(swDest, fs.readFileSync(swSrc));
    }
    if (fs.existsSync(offlineSrc)) {
      fs.writeFileSync(offlineDest, fs.readFileSync(offlineSrc));
    }
    console.log('[ PWA Sync ] sw.js and offline.html mirrored to dist successfully.');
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

    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${fullTitle}</title>`)
      .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${domain}/${p.slug}">`)
      .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${fullTitle}">`)
      .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${domain}/${p.slug}">`)
      .replace(/<meta property="twitter:title" content=".*?">/, `<meta property="twitter:title" content="${fullTitle}">`)
      .replace(/<meta property="twitter:description" content=".*?">/, `<meta property="twitter:description" content="${desc}">`)
      .replace(/<meta property="twitter:url" content=".*?">/, `<meta property="twitter:url" content="${domain}/${p.slug}">`)
      .replace('<div id="app"></div>', `<div id="app">${legalContent}</div>`);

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

    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${domain}/category/${cat}">`)
      .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
      .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${domain}/category/${cat}">`)
      .replace(/<meta property="twitter:title" content=".*?">/, `<meta property="twitter:title" content="${title}">`)
      .replace(/<meta property="twitter:description" content=".*?">/, `<meta property="twitter:description" content="${desc}">`)
      .replace(/<meta property="twitter:url" content=".*?">/, `<meta property="twitter:url" content="${domain}/category/${cat}">`)
      .replace('<div id="app"></div>', `<div id="app">${categoryHtml}</div>`);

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

    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${domain}/tag/${tag}">`)
      .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
      .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${domain}/tag/${tag}">`)
      .replace(/<meta property="twitter:title" content=".*?">/, `<meta property="twitter:title" content="${title}">`)
      .replace(/<meta property="twitter:description" content=".*?">/, `<meta property="twitter:description" content="${desc}">`)
      .replace(/<meta property="twitter:url" content=".*?">/, `<meta property="twitter:url" content="${domain}/tag/${tag}">`)
      .replace('<div id="app"></div>', `<div id="app">${tagHtml}</div>`);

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
    
    // Find up to 4 related games in the same category
    const relatedGames = GAMES_DATABASE
      .filter(g => g.category === game.category && g.id !== game.id)
      .slice(0, 4);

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
          "operatingSystem": "Any",
          "gamePlatform": "Web Browser",
          "playMode": "SinglePlayer",
          "description": desc,
          "genre": game.category,
          "url": `${domain}/game/${game.id}`,
          "image": image,
          "offers": { "@type": "Offer", "price": "0.00", "priceCurrency": "USD", "availability": "https://schema.org/InStock" },
          "publisher": { "@type": "Organization", "name": SITE_CONFIG.name },
          "author": { "@type": "Organization", "name": game.creator || SITE_CONFIG.author }
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": domain },
            { "@type": "ListItem", "position": 2, "name": catName, "item": `${domain}/category/${game.category}` },
            { "@type": "ListItem", "position": 3, "name": game.title, "item": `${domain}/game/${game.id}` }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": `Is ${game.title} free to play?`,
              "acceptedAnswer": { "@type": "Answer", "text": "Yes, it is completely free to play directly in your web browser with no downloads or installation required." }
            },
            {
              "@type": "Question",
              "name": `Can I play ${game.title} on mobile?`,
              "acceptedAnswer": { "@type": "Answer", "text": "Yes, it is optimized for smartphones, tablets, Chromebooks, and desktop browsers." }
            }
          ]
        }
      ]
    };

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
          <p style="color: #94a3b8; line-height: 1.7; font-size: 0.95rem; margin-bottom: 20px;">${escapeHtml(game.controls || 'Optimized for touchscreen taps and keyboard arrows or WASD.')}</p>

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

    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${desc}">`)
      .replace(/<link rel="canonical" href=".*?">/, `<link rel="canonical" href="${domain}/game/${game.id}">`)
      .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${title}">`)
      .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${desc}">`)
      .replace(/<meta property="og:url" content=".*?">/, `<meta property="og:url" content="${domain}/game/${game.id}">`)
      .replace(/<meta property="og:image" content=".*?">/, `<meta property="og:image" content="${image}">`)
      .replace(/<meta property="twitter:title" content=".*?">/, `<meta property="twitter:title" content="${title}">`)
      .replace(/<meta property="twitter:description" content=".*?">/, `<meta property="twitter:description" content="${desc}">`)
      .replace(/<meta property="twitter:url" content=".*?">/, `<meta property="twitter:url" content="${domain}/game/${game.id}">`)
      .replace(/<meta property="twitter:image" content=".*?">/, `<meta property="twitter:image" content="${image}">`)
      .replace('<script type="application/ld+json" id="seo-schema-dynamic"></script>', `<script type="application/ld+json" id="seo-schema-dynamic">${JSON.stringify(schema)}</script>`)
      .replace('<div id="app"></div>', `<div id="app">${gameContent}</div>`);

    const gameDir = path.join(distDir, 'game', game.id);
    if (!fs.existsSync(gameDir)) fs.mkdirSync(gameDir, { recursive: true });
    fs.writeFileSync(path.join(gameDir, 'index.html'), html, 'utf8');
  });
  
  console.log(`[ Pre-render ] 50 game routes, 4 category routes, and 5 legal pages pre-rendered successfully.`);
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
