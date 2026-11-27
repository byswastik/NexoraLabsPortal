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

// SVG Logo template
function getSvg(size, isMaskable = false) {
  const pad = isMaskable ? size * 0.2 : size * 0.05;
  const contentSize = size - pad * 2;
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="bgGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#00f3ff" stop-opacity="0.15" />
          <stop offset="100%" stop-color="#07090e" stop-opacity="1" />
        </radialGradient>
        <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="100" height="100" fill="#07090e" />
      <rect width="100" height="100" fill="url(#bgGlow)" />
      <g transform="translate(${isMaskable ? 10 : 0}, ${isMaskable ? 10 : 0}) scale(${isMaskable ? 0.8 : 1.0})">
        <circle cx="50" cy="50" r="44" fill="#0c1017" stroke="#00f3ff" stroke-width="4" filter="url(#neonGlow)" />
        <path d="M32 68 V32 L68 68 V32" fill="none" stroke="#00f3ff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" filter="url(#neonGlow)" />
      </g>
    </svg>
  `;
}

// 1200x630 OG Banner
function getOgBannerSvg() {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <defs>
        <radialGradient id="glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#00f3ff" stop-opacity="0.25" />
          <stop offset="50%" stop-color="#ff007f" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#07090e" stop-opacity="1" />
        </radialGradient>
        <linearGradient id="textGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="100%" stop-color="#00f3ff" />
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="#07090e" />
      <rect width="1200" height="630" fill="url(#glow)" />
      
      <!-- Grid pattern -->
      <path d="M0 100 H1200 M0 200 H1200 M0 300 H1200 M0 400 H1200 M0 500 H1200 M200 0 V630 M400 0 V630 M600 0 V630 M800 0 V630 M1000 0 V630" stroke="#00f3ff" stroke-opacity="0.04" stroke-width="1" />
      
      <!-- Brand Icon -->
      <g transform="translate(540, 140)">
        <circle cx="60" cy="60" r="54" fill="#0c1017" stroke="#00f3ff" stroke-width="5" />
        <path d="M38 82 V38 L82 82 V38" fill="none" stroke="#00f3ff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
      </g>
      
      <!-- Text -->
      <text x="600" y="360" font-family="'Outfit', 'Segoe UI', system-ui, sans-serif" font-size="64" font-weight="800" fill="url(#textGrad)" text-anchor="middle" letter-spacing="4">NEXORA GAMES</text>
      <text x="600" y="420" font-family="'Inter', 'Segoe UI', system-ui, sans-serif" font-size="24" font-weight="500" fill="#94a3b8" text-anchor="middle" letter-spacing="1">Play 50+ High-Performance HTML5 Games Online</text>
      
      <rect x="420" y="470" width="360" height="48" rx="24" fill="rgba(0, 243, 255, 0.1)" stroke="#00f3ff" stroke-width="1.5" />
      <text x="600" y="502" font-family="'Inter', monospace" font-size="16" font-weight="700" fill="#00f3ff" text-anchor="middle" letter-spacing="2">ZERO INSTALL &bull; INSTANT PLAY</text>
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
