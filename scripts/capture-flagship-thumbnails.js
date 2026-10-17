/**
 * Capture High-Action Real Gameplay Thumbnails for Flagship Games
 * Boots games, interacts to start actual gameplay, waits for active action, and captures
 * crisp, colorful 400x300 and 1200x630 webp thumbnails.
 */

import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const thumbsDir = path.join(rootDir, 'public', 'thumbs');

const FLAGSHIP_GAMES = [
  { id: 'grid-overload', path: 'games/active/grid-overload/index.html', clickBtn: '#startBtn' },
  { id: 'cyber-runner', path: 'games/active/cyber-runner/index.html', clickBtn: 'button:has-text("INITIATE RUN"), .btn-cyber' },
  { id: 'quantum-flapper', path: 'games/active/quantum-flapper/index.html', clickBtn: 'button:has-text("LAUNCH"), button:has-text("INITIATE"), .btn-cyber' },
  { id: 'laser-path', path: 'games/active/laser-path/index.html', clickBtn: 'button:has-text("PLAY"), #startBtn' },
  { id: 'neon-pulse', path: 'games/active/neon-pulse/index.html', clickBtn: 'button:has-text("START"), #startBtn' },
  { id: 'neon-drift-3d', path: 'games/active/neon-drift-3d/index.html', clickBtn: 'button:has-text("DRIVE"), button' }
];

async function convertBufferToWebp(page, imgBuffer, width, height, quality = 0.88) {
  const b64 = imgBuffer.toString('base64');
  const webpBase64 = await page.evaluate(async ({ b64, width, height, quality }) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = c.toDataURL('image/webp', quality);
        resolve(dataUrl.split(',')[1]);
      };
      img.onerror = () => resolve(null);
      img.src = 'data:image/jpeg;base64,' + b64;
    });
  }, { b64, width, height, quality });

  if (webpBase64) {
    return Buffer.from(webpBase64, 'base64');
  }
  return null;
}

async function run() {
  console.log('Capturing high-action gameplay thumbnails...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  for (const game of FLAGSHIP_GAMES) {
    const fullPath = path.resolve(rootDir, game.path);
    if (!fs.existsSync(fullPath)) continue;

    console.log(`-> Capturing ${game.id}...`);
    const fileUrl = 'file:///' + fullPath.replace(/\\/g, '/');

    // 1. Capture 1200x630 Large Hero Thumbnail
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.goto(fileUrl, { waitUntil: 'load', timeout: 15000 });
    await page.waitForTimeout(600);

    // Click start to trigger gameplay
    try {
      const btn = page.locator(game.clickBtn).first();
      if (await btn.isVisible({ timeout: 2000 })) {
        await btn.click();
        await page.waitForTimeout(2000); // Wait for active action
      }
    } catch (_) {}

    const lgJpg = await page.screenshot({ type: 'jpeg', quality: 90 });
    const lgWebp = await convertBufferToWebp(page, lgJpg, 1200, 630, 0.88);
    if (lgWebp) {
      fs.writeFileSync(path.join(thumbsDir, `${game.id}-lg.webp`), lgWebp);
    }

    // 2. Capture 400x300 Standard Thumbnail
    await page.setViewportSize({ width: 400, height: 300 });
    await page.waitForTimeout(400);
    const smJpg = await page.screenshot({ type: 'jpeg', quality: 90 });
    const smWebp = await convertBufferToWebp(page, smJpg, 400, 300, 0.88);
    if (smWebp) {
      fs.writeFileSync(path.join(thumbsDir, `${game.id}.webp`), smWebp);
    }
    console.log(`  ✔ Successfully updated ${game.id} thumbnails!`);
  }

  await browser.close();
  console.log('Finished capturing flagship thumbnails.');
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
