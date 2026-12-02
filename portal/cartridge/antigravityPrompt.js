/**
 * NexoraPlay Antigravity Starter Prompt & Built-In Playable 3D Demo Cartridge
 *
 * - Provides the 1-click "Copy Antigravity Starter Prompt" for vibe-coders in Antigravity,
 *   Claude, ChatGPT, and Cursor.
 * - Ships a real, playable, zero-CDN Three.js WebGL cartridge ("Skyline Cube Runner 3D")
 *   demonstrating offline `import * as THREE from 'three'` resolved via NexoraPlay's
 *   injected local `/vendor/three.module.min.js` importmap inside an air-gapped 'null'-origin iframe.
 */

export const DEMO_CARTRIDGE_ID = 'demo-skyline-cube-runner-3d';

export const ANTIGRAVITY_STARTER_PROMPT = `Build a single-file HTML5 arcade or 3D WebGL game (index.html, under 60 KB) designed for NexoraPlay's Zero-Ops AI Cartridge Deck:

1. OFFLINE-FIRST IMPORTS (Zero external CDNs):
   - You MAY use bare ES module imports that NexoraPlay pre-wires offline via local importmap:
     * import * as THREE from 'three';
     * import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
     * import * as PIXI from 'pixi.js';
     * import RAPIER from '@dimforge/rapier3d-compat';
   - Do NOT fetch remote scripts, remote fonts, remote images, or external APIs (strict air-gapped CSP blocks all external network calls).

2. GAME FEEL & CONTROLS:
   - Responsive full-viewport <canvas> with CSS touch-action: none; user-select: none;
   - Support BOTH keyboard (Arrow keys / WASD + Space) AND mobile touch tap/swipe.
   - Add squash-and-stretch physics, camera trauma shake, particle bursts, and synthesized Web Audio SFX (created on first user gesture).
   - Call window.NexoraCartridge?.reportScore(score) when a run ends or a high score updates.

3. CLEAN ARCADE POLISH:
   - Include a clear <title>My Game Name</title>, crisp instant-restart button ("TRY AGAIN"), and readable HUD overlay.`;

export const DEMO_THREEJS_CARTRIDGE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Skyline Cube Runner 3D</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #0d1324;
      color: #f8fafc;
      font-family: system-ui, -apple-system, sans-serif;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
      user-select: none;
    }
    .hud {
      position: fixed;
      top: 14px;
      left: 14px;
      right: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      pointer-events: none;
      z-index: 5;
    }
    .pill {
      background: rgba(15, 23, 42, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.3);
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .overlay {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(11, 15, 28, 0.72);
      z-index: 10;
    }
    .overlay.hidden { display: none; }
    .panel {
      background: #131c33;
      border: 1px solid rgba(148, 163, 184, 0.35);
      border-radius: 18px;
      padding: 24px 28px;
      text-align: center;
      max-width: 340px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
    }
    .panel h1 { margin: 0 0 8px; font-size: 22px; }
    .panel p { margin: 0 0 18px; font-size: 14px; color: #cbd5e1; line-height: 1.45; }
    .btn {
      border: none;
      border-radius: 999px;
      padding: 10px 22px;
      background: #38bdf8;
      color: #082f49;
      font-weight: 800;
      font-size: 14px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="hud">
    <div class="pill" id="score-pill">SCORE: 0</div>
    <div class="pill" id="engine-pill">THREE.JS OFFLINE</div>
  </div>
  <div class="overlay hidden" id="gameover-overlay">
    <div class="panel">
      <h1>RUN FINISHED</h1>
      <p id="final-score-text">Distance Score: 0</p>
      <button type="button" class="btn" id="restart-btn">TRY AGAIN</button>
    </div>
  </div>
  <script type="module">
    import * as THREE from 'three';

    const scorePill = document.getElementById('score-pill');
    const enginePill = document.getElementById('engine-pill');
    const gameOverEl = document.getElementById('gameover-overlay');
    const finalScoreText = document.getElementById('final-score-text');
    const restartBtn = document.getElementById('restart-btn');

    enginePill.textContent = 'THREE r' + THREE.REVISION + ' • OFFLINE';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d1324);
    scene.fog = new THREE.Fog(0x0d1324, 18, 62);

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 120);
    camera.position.set(0, 4.2, 8.2);
    camera.lookAt(0, 1.0, -8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0x94a3b8, 0.9);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    keyLight.position.set(6, 12, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xf472b6, 0.9);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    // Track deck
    const deckGeo = new THREE.PlaneGeometry(10.5, 110, 10, 40);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x16223d, roughness: 0.75, metalness: 0.2 });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.z = -38;
    scene.add(deck);

    // Lane rails
    const railMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [-3.6, -1.2, 1.2, 3.6].forEach((x) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 110), railMat);
      rail.position.set(x, 0.04, -38);
      scene.add(rail);
    });

    // Player cube with squash/stretch pivot
    const playerGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
    const playerMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.3 });
    const player = new THREE.Mesh(playerGeo, playerMat);
    player.position.set(0, 0.65, 1.8);
    scene.add(player);

    // Obstacles pool
    const LANES = [-2.4, 0, 2.4];
    const obstacles = [];
    const obsGeo = new THREE.BoxGeometry(1.35, 1.35, 1.35);
    const obsMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.45, roughness: 0.35 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(obsGeo, obsMat);
      m.position.set(LANES[i % 3], 0.72, -16 - i * 11.5);
      scene.add(m);
      obstacles.push(m);
    }

    // Skyline pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x0f172a, roughness: 0.8 });
    const pillars = [];
    for (let i = 0; i < 16; i++) {
      const h = 4 + (i % 5) * 2.4;
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), pillarMat);
      const side = i % 2 === 0 ? -7.8 : 7.8;
      p.position.set(side, h / 2 - 0.2, -i * 6.5);
      scene.add(p);
      pillars.push(p);
    }

    let laneIdx = 1;
    let vy = 0;
    let jumpSquash = 0;
    let shake = 0;
    let score = 0;
    let speed = 17;
    let alive = true;
    let audioCtx = null;

    function beep(freq, dur) {
      if (window.NexoraCartridge && window.NexoraCartridge.isMuted()) return;
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (!audioCtx) return;
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + dur);
      } catch (_) {}
    }

    function moveLane(delta) {
      if (!alive) return;
      const next = Math.max(0, Math.min(2, laneIdx + delta));
      if (next !== laneIdx) {
        laneIdx = next;
        jumpSquash = 0.22;
        beep(520 + laneIdx * 110, 0.08);
      }
    }

    function triggerJump() {
      if (!alive) {
        resetRun();
        return;
      }
      if (player.position.y <= 0.7) {
        vy = 10.8;
        jumpSquash = 0.35;
        beep(660, 0.11);
      }
    }

    function resetRun() {
      alive = true;
      score = 0;
      speed = 17;
      laneIdx = 1;
      vy = 0;
      shake = 0;
      player.position.set(0, 0.65, 1.8);
      obstacles.forEach((m, i) => {
        m.position.set(LANES[(i + Math.floor(Math.random() * 3)) % 3], 0.72, -16 - i * 11.5);
      });
      gameOverEl.classList.add('hidden');
      scorePill.textContent = 'SCORE: 0';
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
      else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') triggerJump();
    });

    let touchStartX = null;
    renderer.domElement.addEventListener('pointerdown', (e) => {
      touchStartX = e.clientX;
    });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (touchStartX === null) return;
      const dx = e.clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 26) moveLane(dx > 0 ? 1 : -1);
      else triggerJump();
    });

    restartBtn.addEventListener('click', resetRun);

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    let lastTime = performance.now();
    let announcedThree = false;

    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (alive) {
        score += dt * 24;
        speed = Math.min(34, speed + dt * 0.35);
        scorePill.textContent = 'SCORE: ' + Math.floor(score);

        const targetX = LANES[laneIdx];
        player.position.x += (targetX - player.position.x) * Math.min(1, dt * 14);
        vy -= 26 * dt;
        player.position.y += vy * dt;
        if (player.position.y < 0.65) {
          if (vy < -3) jumpSquash = 0.25;
          player.position.y = 0.65;
          vy = 0;
        }
        player.rotation.z = (targetX - player.position.x) * -0.18;

        for (const m of obstacles) {
          m.position.z += speed * dt;
          m.rotation.y += dt * 1.4;
          if (m.position.z > 9) {
            m.position.z = -78 - Math.random() * 14;
            m.position.x = LANES[Math.floor(Math.random() * 3)];
          }
          const dx = Math.abs(m.position.x - player.position.x);
          const dy = Math.abs(m.position.y - player.position.y);
          const dz = Math.abs(m.position.z - player.position.z);
          if (dx < 1.0 && dy < 1.0 && dz < 1.0) {
            alive = false;
            shake = 0.45;
            beep(180, 0.26);
            finalScoreText.textContent = 'Distance Score: ' + Math.floor(score);
            gameOverEl.classList.remove('hidden');
            if (window.NexoraCartridge) {
              window.NexoraCartridge.reportScore(Math.floor(score));
            }
          }
        }

        for (const p of pillars) {
          p.position.z += speed * dt * 0.75;
          if (p.position.z > 12) p.position.z -= 104;
        }
      }

      jumpSquash = Math.max(0, jumpSquash - dt * 2.2);
      player.scale.set(1 + jumpSquash * 0.35, 1 - jumpSquash * 0.28, 1 + jumpSquash * 0.2);

      shake = Math.max(0, shake - dt * 1.8);
      camera.position.x = (Math.random() - 0.5) * shake;
      camera.position.y = 4.2 + (Math.random() - 0.5) * shake;

      renderer.render(scene, camera);

      if (!announcedThree) {
        announcedThree = true;
        window.__NEXORA_THREE_VERIFIED__ = THREE.REVISION;
        try {
          window.parent.postMessage({
            type: 'NEXORA_CARTRIDGE_THREE_READY',
            payload: {
              revision: String(THREE.REVISION),
              renderer: 'webgl',
              width: renderer.domElement.width,
              height: renderer.domElement.height
            }
          }, '*');
        } catch (_) {}
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  </script>
</body>
</html>`;

export const DEMO_THREEJS_CARTRIDGE = Object.freeze({
  id: DEMO_CARTRIDGE_ID,
  title: 'Skyline Cube Runner 3D',
  author: 'NexoraPlay Starter Kit',
  description: 'Built-in 1-click Three.js WebGL runner powered by local offline /vendor/three.module.min.js.',
  html: DEMO_THREEJS_CARTRIDGE_HTML,
  source: 'builtin-demo'
});
