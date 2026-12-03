import { chromium } from '@playwright/test';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const logosDir = path.join(rootDir, 'public', 'assets', 'logos');
const screenshotsDir = path.join(rootDir, 'public', 'assets', 'screenshots');

if (!fs.existsSync(logosDir)) {
  fs.mkdirSync(logosDir, { recursive: true });
}
if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

// SVG Logo template (v2.0 NexoraPlay Cobalt Studio)
function getSvg(size, isMaskable = false) {
  const scale = isMaskable ? 0.78 : 0.94;
  const offset = isMaskable ? 11 : 3;
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
      <defs>
        <linearGradient id="cobaltGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3b82f6" />
          <stop offset="55%" stop-color="#2563eb" />
          <stop offset="100%" stop-color="#1d4ed8" />
        </linearGradient>
        <radialGradient id="topSheen" cx="30%" cy="20%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.24" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="${isMaskable ? 0 : 22}" fill="url(#cobaltGrad)" />
      <rect width="100" height="100" rx="${isMaskable ? 0 : 22}" fill="url(#topSheen)" />
      <g transform="translate(${offset}, ${offset}) scale(${scale})">
        <rect x="8" y="8" width="84" height="84" rx="20" fill="rgba(11, 13, 18, 0.16)" stroke="rgba(255,255,255,0.22)" stroke-width="2.5" />
        <path d="M29 69 V31 L58 63 V31" fill="none" stroke="#ffffff" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M68 38 L81 50 L68 62 Z" fill="#f59e0b" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" />
      </g>
    </svg>
  `;
}

// 1200x630 Studio OG Banner (v2.0 Cobalt Studio)
function getOgBannerSvg() {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <defs>
        <linearGradient id="studioBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0b0d12" />
          <stop offset="55%" stop-color="#111827" />
          <stop offset="100%" stop-color="#172554" />
        </linearGradient>
        <radialGradient id="cobaltAura" cx="72%" cy="35%" r="55%">
          <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.34" />
          <stop offset="65%" stop-color="#2563eb" stop-opacity="0.08" />
          <stop offset="100%" stop-color="#0b0d12" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="logoTile" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3b82f6" />
          <stop offset="100%" stop-color="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#studioBg)" />
      <rect width="1200" height="630" fill="url(#cobaltAura)" />

      <!-- Subtle architectural Bento grid accent on right -->
      <g opacity="0.22" stroke="#60a5fa" stroke-width="1.5" fill="rgba(37, 99, 235, 0.14)">
        <rect x="820" y="76" width="144" height="144" rx="22" />
        <rect x="980" y="76" width="144" height="144" rx="22" />
        <rect x="820" y="236" width="304" height="144" rx="22" />
        <rect x="820" y="396" width="144" height="144" rx="22" />
        <rect x="980" y="396" width="144" height="144" rx="22" />
      </g>

      <!-- Studio Brand Tile -->
      <g transform="translate(88, 128)">
        <rect width="92" height="92" rx="24" fill="url(#logoTile)" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
        <path d="M25 65 V27 L52 57 V27" fill="none" stroke="#ffffff" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M62 34 L74 46 L62 58 Z" fill="#f59e0b" />
      </g>

      <!-- Clean Studio Typography -->
      <text x="88" y="294" font-family="'Plus Jakarta Sans', 'Inter', 'Segoe UI', system-ui, sans-serif" font-size="76" font-weight="800" fill="#f8fafc" letter-spacing="-1.5">Nexora<tspan fill="#3b82f6">Play</tspan></text>
      <text x="88" y="352" font-family="'Inter', 'Segoe UI', system-ui, sans-serif" font-size="27" font-weight="600" fill="#cbd5e1">16 Studio-Crafted Web Games &bull; BYOG AI Deck</text>
      <text x="88" y="392" font-family="'Inter', 'Segoe UI', system-ui, sans-serif" font-size="21" font-weight="500" fill="#94a3b8">Instant 60 FPS Play &bull; Zero Downloads &bull; Zero Pop-Ups</text>

      <!-- Pill Callout -->
      <rect x="88" y="452" width="416" height="52" rx="26" fill="rgba(59, 130, 246, 0.16)" stroke="#60a5fa" stroke-width="1.5" />
      <text x="296" y="485" font-family="'JetBrains Mono', 'Inter', monospace" font-size="18" font-weight="700" fill="#93c5fd" text-anchor="middle" letter-spacing="0.8">NEXORAPLAY.PAGES.DEV &bull; OFFLINE VAULT</text>
    </svg>
  `;
}

async function generate() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const targets = [
    { file: 'icon-192.png', size: 192, isMaskable: false },
    { file: 'icon-maskable-192.png', size: 192, isMaskable: true },
    { file: 'icon-512.png', size: 512, isMaskable: false },
    { file: 'icon-maskable-512.png', size: 512, isMaskable: true },
    { file: 'apple-touch-icon.png', size: 180, isMaskable: false }
  ];

  for (const t of targets) {
    const svg = getSvg(t.size, t.isMaskable);
    await page.setViewportSize({ width: t.size, height: t.size });
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:transparent;">${svg}</body></html>`);
    const outPath = path.join(logosDir, t.file);
    await page.screenshot({ path: outPath, omitBackground: false });
    console.log(`Generated: ${outPath}`);
  }

  // Generate OG Image
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:#07090e;">${getOgBannerSvg()}</body></html>`);
  const ogPath = path.join(logosDir, 'og-image.png');
  await page.screenshot({ path: ogPath, omitBackground: false });
  console.log(`Generated: ${ogPath}`);

  // Write SVG favicon
  const faviconSvg = getSvg(64, false);
  fs.writeFileSync(path.join(rootDir, 'public', 'favicon.svg'), faviconSvg.trim(), 'utf-8');
  console.log('Generated: public/favicon.svg');

  // Generate 750x1334 portrait mobile catalog screenshot for Chromium Richer Install UI (DEF-24-10)
  const distDir = path.join(rootDir, 'dist');
  const mobileShotPath = path.join(screenshotsDir, 'mobile-catalog-narrow.png');
  const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2'
  };

  let staticServer = null;
  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    try {
      staticServer = http.createServer((req, res) => {
        const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
        let targetPath = path.join(distDir, cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, ''));
        if (!targetPath.startsWith(distDir) || !fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
          targetPath = path.join(distDir, 'index.html');
        }
        const ext = path.extname(targetPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        fs.createReadStream(targetPath).pipe(res);
      });
      await new Promise((resolve) => staticServer.listen(0, '127.0.0.1', resolve));
      const { port } = staticServer.address();
      const mobileContext = await browser.newContext({
        viewport: { width: 375, height: 667 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true
      });
      await mobileContext.addInitScript(() => {
        try {
          localStorage.setItem('nexora_gdpr_consent', JSON.stringify({ essential: true, analytics: false, personalization: false, timestamp: Date.now() }));
        } catch (_) {}
      });
      const mobilePage = await mobileContext.newPage();
      await mobilePage.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
      await mobilePage.waitForSelector('.game-card', { timeout: 10000 }).catch(() => {});
      await mobilePage.evaluate(() => {
        const consent = document.getElementById('nexora-consent-banner');
        if (consent) consent.style.display = 'none';
      });
      await mobilePage.waitForTimeout(350);
      await mobilePage.screenshot({ path: mobileShotPath, fullPage: false });
      await mobileContext.close();
      console.log(`Generated: ${mobileShotPath} (750x1334 live mobile portrait)`);
    } finally {
      if (staticServer) {
        await new Promise((resolve) => staticServer.close(resolve));
      }
    }
  }

  await browser.close();
  console.log('All PWA and social branding assets successfully generated!');
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
