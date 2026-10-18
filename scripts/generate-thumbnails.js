/**
 * Nexora Automated Real Gameplay Thumbnail Generator
 * Uses Playwright headless Chromium to boot all 50 games and capture real,
 * pixel-accurate 400x300 and 1200x630 gameplay screenshots in lightweight WebP format.
 * Eradicates all 45 hotlinked Unsplash stock photos and bulky legacy PNGs (P0-17).
 */

import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const thumbsDir = path.join(rootDir, 'public', 'thumbs');

if (!fs.existsSync(thumbsDir)) {
  fs.mkdirSync(thumbsDir, { recursive: true });
}

async function convertBufferToWebp(page, imgBuffer, width, height, quality = 0.85) {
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

async function main() {
  console.log('====================================================');
  console.log('   NEXORA REAL GAMEPLAY THUMBNAIL CAPTURE (P0-17)   ');
  console.log('====================================================\n');
  const targetIds = process.argv.slice(2).filter(arg => !arg.startsWith('-'));
  const gamesToCapture = targetIds.length > 0 
    ? GAMES_DATABASE.filter(g => targetIds.includes(g.id))
    : GAMES_DATABASE;

  console.log(`Discovered ${gamesToCapture.length} games to capture.`);

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  let captured = 0;

  for (let i = 0; i < gamesToCapture.length; i++) {
    const game = gamesToCapture[i];
    const gameRelPath = game.src.replace(/^\//, '');
    const gameFullPath = path.resolve(rootDir, gameRelPath);

    if (!fs.existsSync(gameFullPath)) {
      console.warn(`[WARN] File not found for ${game.id}: ${gameFullPath}`);
      continue;
    }

    const fileUrl = 'file:///' + gameFullPath.replace(/\\/g, '/');

    try {
      // 1. Capture standard 400x300 card thumbnail
      await page.setViewportSize({ width: 400, height: 300 });
      await page.goto(fileUrl, { waitUntil: 'load', timeout: 15000 });
      await page.waitForTimeout(400);

      // Attempt to interact to bring up game screen
      try {
        const startBtn = await page.$('.btn, #startBtn, #start-btn, button, .start-btn, .btn-quest');
        if (startBtn) {
          await startBtn.click().catch(() => {});
          await page.waitForTimeout(300);
        }
      } catch (e) {}

      // Clean HUD overlays and force active gameplay state
      await page.evaluate(() => {
        const selectorsToHide = [
          '#start-screen', '#startScreen', '#startModal', '#gameOverModal', '#game-over', '#gameover',
          '.overlay', '.hud', '#hud', '#ui', '.ui-layer', '#instructions', '.tutorial', '#score-board',
          '.topbar', '.modal-overlay', '#shield-indicator', '.quest-card', '.cyber-card', '#pauseModal',
          '#gameoverModal'
        ];
        selectorsToHide.forEach(sel => {
          document.querySelectorAll(sel).forEach(el => {
            el.style.opacity = '0';
            el.style.display = 'none';
            el.style.pointerEvents = 'none';
          });
        });

        if (typeof window.gameOver !== 'undefined') window.gameOver = false;
        if (typeof window.state !== 'undefined' && (window.state === 'OVER' || window.state === 'TITLE')) {
          window.state = 'PLAYING';
        }
        if (typeof window.startGame === 'function') {
          try { window.startGame(); } catch (e) {}
        }
        if (typeof window.startQuest === 'function') {
          try { window.startQuest(); } catch (e) {}
        }
        if (typeof window.invincible !== 'undefined') window.invincible = true;
      });

      await page.waitForTimeout(350);

      const standardJpg = await page.screenshot({ type: 'jpeg', quality: 85 });
      const standardWebp = await convertBufferToWebp(page, standardJpg, 400, 300, 0.82);

      const targetPath = path.join(thumbsDir, `${game.id}.webp`);
      if (standardWebp) {
        fs.writeFileSync(targetPath, standardWebp);
      } else {
        fs.writeFileSync(targetPath, standardJpg);
      }

      // 2. Capture large 1200x630 hero / OG card
      await page.setViewportSize({ width: 1200, height: 630 });
      await page.waitForTimeout(250);

      const largeJpg = await page.screenshot({ type: 'jpeg', quality: 85 });
      const largeWebp = await convertBufferToWebp(page, largeJpg, 1200, 630, 0.82);

      const targetLgPath = path.join(thumbsDir, `${game.id}-lg.webp`);
      if (largeWebp) {
        fs.writeFileSync(targetLgPath, largeWebp);
      } else {
        fs.writeFileSync(targetLgPath, largeJpg);
      }

      captured++;
      const sizeStandard = Math.round(fs.statSync(targetPath).size / 1024);
      const sizeLg = Math.round(fs.statSync(targetLgPath).size / 1024);
      console.log(`[${i + 1}/${gamesToCapture.length}] Captured ${game.id} -> ${sizeStandard}KB (400x300), ${sizeLg}KB (1200x630)`);
    } catch (err) {
      console.error(`[FAIL] Error capturing ${game.id}:`, err.message);
    }
  }

  await browser.close();

  console.log(`\nSuccessfully captured real screenshots for ${captured}/${GAMES_DATABASE.length} games.`);
}

main().catch(err => {
  console.error('Fatal error during thumbnail capture:', err);
  process.exit(1);
});
