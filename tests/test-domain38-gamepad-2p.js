/**
 * Automated Verification Suite for Domain 38:
 * 10-Foot Gamepad Couch Ergonomics & Local 2-Player Desk-Mate Parity
 */

import assert from 'node:assert';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const { chromium } = require('playwright');

const ROOT = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        if (path.extname(urlPath)) { res.writeHead(404); res.end('Not Found'); return; }
        filePath = path.join(ROOT, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const VIRTUAL_GAMEPAD_INIT = () => {
  const mkPad = (index) => ({
    index,
    id: `DualSense Wireless Controller (Slot ${index})`,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    timestamp: performance.now(),
    vibrationActuator: { effects: ['dual-rumble', 'trigger-rumble'], playEffect: async () => 'complete' },
  });
  window.__vPads = [null, null, null, null];
  navigator.getGamepads = () => window.__vPads;
  window.__connectPad = (slot) => {
    window.__vPads[slot] = mkPad(slot);
    const evt = new Event('gamepadconnected');
    Object.defineProperty(evt, 'gamepad', { value: window.__vPads[slot] });
    window.dispatchEvent(evt);
  };
  window.__disconnectPad = (slot) => {
    const old = window.__vPads[slot];
    window.__vPads[slot] = null;
    if (old) {
      const evt = new Event('gamepaddisconnected');
      Object.defineProperty(evt, 'gamepad', { value: old });
      window.dispatchEvent(evt);
    }
  };
  window.__setBtn = (slot, idx, pressed) => {
    const p = window.__vPads[slot];
    if (!p) return;
    p.buttons[idx] = { pressed, touched: pressed, value: pressed ? 1 : 0 };
    p.timestamp = performance.now();
  };
  window.__tapBtn = (slot, idx) => new Promise((resolve) => {
    window.__setBtn(slot, idx, true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      window.__setBtn(slot, idx, false);
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    }));
  });
  window.__tapChord = (slot, idx1, idx2) => new Promise((resolve) => {
    window.__setBtn(slot, idx1, true);
    window.__setBtn(slot, idx2, true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      window.__setBtn(slot, idx1, false);
      window.__setBtn(slot, idx2, false);
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    }));
  });
};

async function run() {
  console.log('--- RUNNING DOMAIN 38 GAMEPAD COUCH & LOCAL 2P PARITY SUITE ---');
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader'] });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(VIRTUAL_GAMEPAD_INIT);
    const page = await ctx.newPage();

    // 1. DEF-38-03: Home boot skips .skip-link & localized /es/ B press does not trigger redundant navigation
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#app .portal-container', { timeout: 8000 });
    await new Promise(r => setTimeout(r, 250));
    await page.evaluate(() => window.__connectPad(0));
    await new Promise(r => setTimeout(r, 150));

    const homeFocus = await page.evaluate(() => {
      const f = document.querySelector('.gamepad-focused');
      return {
        exists: Boolean(f),
        isSkipLink: Boolean(f && f.classList.contains('skip-link')),
        tag: f ? f.tagName : null,
      };
    });
    assert.strictEqual(homeFocus.exists, true, 'GamepadNavigation must focus a visible element on Home');
    assert.strictEqual(homeFocus.isSkipLink, false, 'GamepadNavigation must skip hidden .skip-link on Home boot');

    // Navigate to /es/ and press B (button 1)
    await page.evaluate(() => {
      const a = document.createElement('a'); a.setAttribute('data-link', ''); a.href = '/es/';
      document.body.appendChild(a); a.click(); a.remove();
    });
    await new Promise(r => setTimeout(r, 350));
    await page.evaluate(() => {
      window.__esRouteCount = 0;
      window.addEventListener('nexora:route', () => window.__esRouteCount++);
    });
    await page.evaluate(() => window.__tapBtn(0, 1));
    const esNavs = await page.evaluate(() => window.__esRouteCount);
    assert.strictEqual(esNavs, 0, `Expected 0 redundant navigations when pressing B on /es/, got ${esNavs}`);
    console.log('✔ [PASS] DEF-38-03: Home boot skips .skip-link & localized /es/ B-press is a clean no-op');

    // 2. DEF-38-01, DEF-38-02, DEF-38-04: Slot-1-only Couch HUD activation, PAUSE_GAME / RESUME_GAME & NextGameDrawer focus
    await page.evaluate(() => {
      window.__disconnectPad(0);
      window.__connectPad(1); // Only Slot 1 connected (Slot 0 is null!)
      const a = document.createElement('a'); a.setAttribute('data-link', ''); a.href = '/game/grid-overload';
      document.body.appendChild(a); a.click(); a.remove();
    });
    await new Promise(r => setTimeout(r, 550));
    const frame = await (await page.waitForSelector('#nexora-game-frame')).contentFrame();
    await frame.waitForFunction(() => document.querySelector('canvas')?.width > 0);
    await frame.evaluate(() => {
      window.__rxTypes = [];
      window.addEventListener('message', e => { if (e.data?.type) window.__rxTypes.push(e.data.type); });
    });

    // Trigger L1+R1 on Slot 1
    await page.evaluate(() => window.__tapChord(1, 4, 5));
    await new Promise(r => setTimeout(r, 100));

    const slot1HudActive = await page.evaluate(() => document.body.classList.contains('gamepad-mode-active'));
    const rxOnEnter = await frame.evaluate(() => window.__rxTypes);
    assert.strictEqual(slot1HudActive, true, 'Slot 1 L1+R1 must activate Couch HUD mode');
    assert.ok(rxOnEnter.includes('NEXORA_PAUSE_GAME'), `Couch HUD entry must send NEXORA_PAUSE_GAME, got ${JSON.stringify(rxOnEnter)}`);

    // Exit Couch HUD with B on Slot 1
    await page.evaluate(() => window.__tapBtn(1, 1));
    await new Promise(r => setTimeout(r, 100));
    const slot1HudExited = await page.evaluate(() => !document.body.classList.contains('gamepad-mode-active'));
    const rxOnExit = await frame.evaluate(() => window.__rxTypes);
    assert.strictEqual(slot1HudExited, true, 'Slot 1 B press must exit Couch HUD mode');
    assert.ok(rxOnExit.includes('NEXORA_RESUME_GAME'), `Couch HUD exit must send NEXORA_RESUME_GAME, got ${JSON.stringify(rxOnExit)}`);

    // Trigger NEXORA_GAME_OVER while Slot 1 connected -> Rule 5 guarantees zero forced drawer/redirect hijack
    await frame.evaluate(() => window.NexoraSDK?.gameOver(800));
    await new Promise(r => setTimeout(r, 350));
    const goFocus = await page.evaluate(() => ({
      drawerAutoOpened: Boolean(document.getElementById('nexora-next-game-drawer')?.classList.contains('slide-in')),
      staysOnGame: window.location.pathname.includes('/game/'),
      frameExists: Boolean(document.getElementById('nexora-game-frame'))
    }));
    assert.strictEqual(goFocus.drawerAutoOpened, false, 'NEXORA_GAME_OVER must not hijack player with auto-open NextGameDrawer');
    assert.strictEqual(goFocus.staysOnGame, true, 'NEXORA_GAME_OVER must keep player in-game');
    assert.strictEqual(goFocus.frameExists, true, 'Game iframe remains mounted on GAME_OVER');
    await page.evaluate(() => window.__disconnectPad(1));
    console.log('✔ [PASS] DEF-38-01, DEF-38-02, DEF-38-04: Slot 1 Couch HUD, PAUSE/RESUME_GAME & Rule 5 GAME_OVER non-hijack verified');

    // 3. DEF-38-06: synthwave-tennis 2P Split-Touchscreen Isolation + KeyM 2P toggle
    await page.goto(`${baseUrl}/games/active/synthwave-tennis/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('canvas')?.width > 0);
    await page.keyboard.press('KeyM');
    await page.keyboard.press('Space');
    await new Promise(r => setTimeout(r, 150));

    // Touch upper/right court (P2) -> must move player2.x and leave player1.x untouched!
    await page.mouse.move(1050, 120);
    await page.mouse.down();
    await page.mouse.up();
    // The player runs to the touched spot rather than jumping there
    await page.waitForFunction(() => player2.x > 100, null, { timeout: 3000 }).catch(() => {});
    const tennisPos = await page.evaluate(() => ({ mode: gameMode, p1x: Math.round(player1.x), p2x: Math.round(player2.x) }));
    assert.strictEqual(tennisPos.mode, '2p', 'KeyM must toggle 2p mode on start screen');
    assert.strictEqual(tennisPos.p1x, 0, `Touching P2 court must not hijack player1.x (got ${tennisPos.p1x})`);
    assert.ok(tennisPos.p2x > 100, `Touching P2 court must move player2.x (got ${tennisPos.p2x})`);
    console.log('✔ [PASS] DEF-38-06: synthwave-tennis 2P split-court touch isolates P2 from P1 & KeyM toggles 2P');

    // 4. DEF-38-08 & DEF-38-10: neon-chess Gamepad P0 btnY toggles 2P & P0 D-pad+A executes e2->e4
    await page.goto(`${baseUrl}/games/active/neon-chess/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('canvas')?.width > 0);
    // Toggle 2P Local via P0 btnY -> KeyM
    await page.evaluate(() => {
      window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload: { playerIndex: 0, btnY: true } }, '*');
    });
    await new Promise(r => setTimeout(r, 80));
    await page.evaluate(() => {
      window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload: { playerIndex: 0, btnY: false } }, '*');
    });
    await new Promise(r => setTimeout(r, 80));
    // Select e2 (cursorSquare=52) via P0 Action/A, step up twice to e4, confirm with Action/A
    for (const gp of [
      { playerIndex: 0, action: true, btnA: true },
      { playerIndex: 0, action: false, btnA: false },
      { playerIndex: 0, up: true },
      { playerIndex: 0, up: false },
      { playerIndex: 0, up: true },
      { playerIndex: 0, up: false },
      { playerIndex: 0, action: true, btnA: true },
      { playerIndex: 0, action: false, btnA: false }
    ]) {
      await page.evaluate((payload) => {
        window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload }, '*');
      }, gp);
      await new Promise(r => setTimeout(r, 50));
    }
    const chessGpState = await page.evaluate(() => ({
      vsAI,
      modeLabel: document.getElementById('modeBtn')?.textContent?.trim(),
      turn: currentTurn,
      BLACK,
      movesCount: moveHistory.length,
    }));
    assert.strictEqual(chessGpState.vsAI, false, 'Gamepad P0 btnY (KeyM) must toggle neon-chess into 2P Local');
    assert.strictEqual(chessGpState.modeLabel, '2P LOCAL', 'neon-chess #modeBtn label must reflect 2P LOCAL');
    assert.strictEqual(chessGpState.movesCount, 1, 'Gamepad P0 D-pad+A must execute White opening move e2->e4');
    assert.strictEqual(chessGpState.turn, chessGpState.BLACK, 'Turn must advance to Black (P2)');
    console.log('✔ [PASS] DEF-38-08 & DEF-38-10: neon-chess Gamepad P0 2P toggle & D-pad+A opening move verified');

    // 5. DEF-38-07 & DEF-38-09: synthwave-tennis Gamepad 2P isolation & neon-chess P1+P2 Desk-Mate turn parity
    await page.goto(`${baseUrl}/games/active/synthwave-tennis/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('canvas')?.width > 0);
    await page.keyboard.press('KeyM');
    await page.evaluate(() => {
      window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload: { playerIndex: 0, action: true, btnA: true } }, '*');
    });
    await new Promise(r => setTimeout(r, 80));
    await page.evaluate(() => {
      window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload: { playerIndex: 0, action: false, btnA: false } }, '*');
      window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload: { playerIndex: 1, left: true } }, '*');
    });
    await new Promise(r => setTimeout(r, 150));
    await page.evaluate(() => {
      window.postMessage({ type: 'NEXORA_GAMEPAD_INPUT', payload: { playerIndex: 1, left: false } }, '*');
    });
    const stGpState = await page.evaluate(() => ({
      modalActive: document.getElementById('modal-start')?.classList.contains('active'),
      mode2pActive: document.getElementById('btn-mode-2p')?.classList.contains('active'),
      p1x: Math.round(player1.x),
      p2x: Math.round(player2.x),
    }));
    assert.strictEqual(stGpState.modalActive, false, 'Gamepad P0 A (Space) must start synthwave-tennis match and hide #modal-start');
    assert.strictEqual(stGpState.mode2pActive, true, 'KeyM must activate #btn-mode-2p in synthwave-tennis');
    assert.strictEqual(stGpState.p1x, 0, `Gamepad P1 input must not move player1.x (got ${stGpState.p1x})`);
    assert.ok(stGpState.p2x < -20, `Gamepad P1 left must drive player2.x negative (got ${stGpState.p2x})`);

    await page.goto(`${baseUrl}/games/active/neon-chess/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('canvas')?.width > 0);
    await page.keyboard.press('KeyM'); // Toggle 2P Local
    // White selects e2 (cursorSquare=52) with Space, moves up twice to e4 (36), presses Space to move e2->e4!
    await page.keyboard.press('Space');
    await page.keyboard.press('KeyW');
    await page.keyboard.press('KeyW');
    await page.keyboard.press('Space');
    await new Promise(r => setTimeout(r, 100));
    // Black (P2) selects e7 (p2CursorSquare=12) with Enter, moves down twice to e5 (28), presses Enter to move e7->e5!
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await new Promise(r => setTimeout(r, 150));
    const chessState = await page.evaluate(() => ({
      vsAI,
      turn: currentTurn,
      WHITE,
      BLACK,
      movesCount: moveHistory.length,
    }));
    assert.strictEqual(chessState.vsAI, false, 'KeyM must toggle neon-chess into 2P Local mode');
    assert.strictEqual(chessState.movesCount, 2, 'Keyboard P1 (WASD+Space) and P2 (Arrows+Enter) must execute e2->e4 and e7->e5');
    assert.strictEqual(chessState.turn, chessState.WHITE, 'Turn must return to White (P1) after Black replies');
    console.log('✔ [PASS] DEF-38-07 & DEF-38-09: synthwave-tennis P1/P2 Gamepad isolation & neon-chess 2P Desk-Mate verified');

    console.log('\n--- ALL DOMAIN 38 VERIFICATION CHECKS PASSED ---');
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
