const PIXI_URL = '/vendor/pixi.min.mjs';

function createRadialGlowTexture(PIXI, size, innerColor, midColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, size * 0.04, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return { texture: PIXI.Texture.from(c), canvas: c };
}

function createFlameTexture(PIXI) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 48;
  const ctx = c.getContext('2d');
  // Outer orange flame
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(6, 46);
  ctx.quadraticCurveTo(4, 24, 16, 4);
  ctx.quadraticCurveTo(28, 24, 26, 46);
  ctx.closePath();
  ctx.fill();
  // Mid amber flame
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(9, 46);
  ctx.quadraticCurveTo(8, 28, 16, 12);
  ctx.quadraticCurveTo(24, 28, 23, 46);
  ctx.closePath();
  ctx.fill();
  // Bright golden core
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(12, 46);
  ctx.quadraticCurveTo(12, 32, 16, 20);
  ctx.quadraticCurveTo(20, 32, 20, 46);
  ctx.closePath();
  ctx.fill();
  return { texture: PIXI.Texture.from(c), canvas: c };
}

function createPennantTexture(PIXI) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 20;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(30, 6);
  ctx.lineTo(22, 11);
  ctx.lineTo(30, 16);
  ctx.lineTo(0, 18);
  ctx.closePath();
  ctx.fill();
  return { texture: PIXI.Texture.from(c), canvas: c };
}

function createCloudTexture(PIXI) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 24;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 160, 0);
  grad.addColorStop(0, 'rgba(253, 186, 116, 0)');
  grad.addColorStop(0.25, 'rgba(253, 186, 116, 0.16)');
  grad.addColorStop(0.75, 'rgba(253, 186, 116, 0.16)');
  grad.addColorStop(1, 'rgba(253, 186, 116, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(0, 4, 160, 14, 7);
  ctx.fill();
  return { texture: PIXI.Texture.from(c), canvas: c };
}

function paintFortressBackdropCanvas(canvas, width, height, groundY, torches) {
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');

  // 1. Crimson-dusk twilight sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, '#12081e');
  skyGrad.addColorStop(0.38, '#321436');
  skyGrad.addColorStop(0.74, '#74253b');
  skyGrad.addColorStop(1, '#c2593f');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. High-altitude stars
  for (let i = 0; i < 40; i++) {
    const sx = (((Math.sin(i * 12.9898 + 1.3) * 43758.5453) % 1) + 1) % 1 * width;
    const sy = (((Math.sin(i * 78.233 + 2.7) * 19341.7) % 1) + 1) % 1 * (groundY * 0.48);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 243, 199, 0.72)' : 'rgba(226, 232, 240, 0.5)';
    ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1.5, i % 5 === 0 ? 2 : 1.5);
  }

  // 3. Harvest moon disc with subtle craters
  const moonX = width * 0.82;
  const moonY = Math.min(height * 0.22, groundY * 0.34);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
  ctx.beginPath();
  ctx.arc(moonX - 10, moonY - 7, 7, 0, Math.PI * 2);
  ctx.arc(moonX + 11, moonY + 9, 5, 0, Math.PI * 2);
  ctx.fill();

  // 4. Distant jagged mountain ridge
  ctx.fillStyle = '#22102a';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width + 90; x += 64) {
    const peakY = groundY - 122 - Math.abs(Math.sin(x * 0.0115)) * 72 - Math.abs(Math.cos(x * 0.0055)) * 26;
    ctx.lineTo(x, peakY);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  // 5. Moonlit castle keep spires, arrow-slit windows, and curtain walls
  for (let s = 24; s < width + 180; s += 210) {
    ctx.fillStyle = '#2f1936';
    ctx.fillRect(s, groundY - 196, 58, 196);
    ctx.fillStyle = 'rgba(88, 52, 99, 0.65)';
    ctx.fillRect(s + 52, groundY - 196, 6, 196);

    ctx.fillStyle = '#4b1d3b';
    ctx.beginPath();
    ctx.moveTo(s - 7, groundY - 196);
    ctx.lineTo(s + 29, groundY - 256);
    ctx.lineTo(s + 65, groundY - 196);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(s + 24, groundY - 164, 7, 19);
    ctx.fillRect(s + 24, groundY - 114, 7, 19);

    ctx.fillStyle = '#26132c';
    ctx.fillRect(s + 58, groundY - 98, 152, 98);
    for (let c = s + 64; c < s + 202; c += 26) {
      ctx.fillRect(c, groundY - 110, 14, 12);
    }
  }

  // 6. Foreground stone rampart battlement wall & masonry courses
  ctx.fillStyle = '#2c2135';
  ctx.fillRect(0, groundY, width, Math.max(100, height - groundY));
  ctx.strokeStyle = 'rgba(255, 224, 189, 0.1)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 5; row++) {
    const ry = groundY + row * 24;
    if (ry > height) break;
    const off = (row % 2) * 32;
    for (let bx = -off; bx < width; bx += 64) {
      ctx.strokeRect(bx, ry, 64, 24);
    }
  }
  ctx.fillStyle = '#4f3c5a';
  ctx.fillRect(0, groundY - 4, width, 6);

  // Foreground stone merlons
  for (let m = 12; m < width; m += 96) {
    ctx.fillStyle = '#23192b';
    ctx.fillRect(m, groundY - 26, 48, 22);
    ctx.fillStyle = '#5c4768';
    ctx.fillRect(m - 2, groundY - 28, 52, 4);
  }

  // Iron torch brackets along rampart
  for (const lt of torches) {
    if (lt.x > width + 40) continue;
    ctx.fillStyle = '#334155';
    ctx.fillRect(lt.x - 3, groundY - 30, 6, 28);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lt.x - 8, groundY - 35, 16, 5);
  }
}

export async function initAegisPixi(options = {}) {
  if (typeof WebGLRenderingContext === 'undefined' || window.__NEXORA_DISABLE_WEBGL) {
    return null;
  }
  if (window.__aegisPixi && window.__aegisPixi.ready) {
    return window.__aegisPixi;
  }

  let PIXI;
  try {
    const resolvedUrl = new URL(PIXI_URL, import.meta.url).href;
    PIXI = await import(/* @vite-ignore */ resolvedUrl);
  } catch (_) {
    return null;
  }

  const hudCanvas = options.hudCanvas || document.getElementById('gameCanvas');
  let pixiCanvas = document.getElementById('aegisPixiCanvas');
  if (!pixiCanvas) {
    pixiCanvas = document.createElement('canvas');
    pixiCanvas.id = 'aegisPixiCanvas';
    pixiCanvas.style.position = 'fixed';
    pixiCanvas.style.inset = '0';
    pixiCanvas.style.width = '100%';
    pixiCanvas.style.height = '100%';
    pixiCanvas.style.display = 'block';
    pixiCanvas.style.zIndex = '1';
    pixiCanvas.style.pointerEvents = 'none';
    pixiCanvas.style.touchAction = 'none';
    if (hudCanvas && hudCanvas.parentNode) {
      hudCanvas.parentNode.insertBefore(pixiCanvas, hudCanvas);
    } else {
      document.body.prepend(pixiCanvas);
    }
  }

  let width = Math.max(1, Math.round(options.width || window.innerWidth || 1280));
  let height = Math.max(1, Math.round(options.height || window.innerHeight || 720));
  let groundY = Math.round(options.groundY || (height - 90));

  const app = new PIXI.Application();
  // Guard PixiJS v8's throwaway capability-probe canvases (which invoke WEBGL_lose_context.loseContext())
  // from falsely tripping NexoraSDK's page-wide GPU context-loss RAF suspension.
  const domAdapter = PIXI.DOMAdapter && typeof PIXI.DOMAdapter.get === 'function' ? PIXI.DOMAdapter.get() : null;
  const origCreateCanvas = domAdapter && typeof domAdapter.createCanvas === 'function'
    ? domAdapter.createCanvas.bind(domAdapter)
    : null;
  if (domAdapter && origCreateCanvas) {
    domAdapter.createCanvas = (w, h) => {
      const probe = origCreateCanvas(w, h);
      if (probe && probe !== pixiCanvas) {
        probe.__nexoraWebglContextLostAttached = true;
      }
      return probe;
    };
  }
  let isSoftwareGpu = false;
  try {
    const probeCvs = document.createElement('canvas');
    probeCvs.__nexoraWebglContextLostAttached = true;
    const probeGl = probeCvs.getContext('webgl2') || probeCvs.getContext('webgl');
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rName = String((dbg ? probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : probeGl.getParameter(probeGl.RENDERER)) || '');
      isSoftwareGpu = /SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen/i.test(rName);
    }
  } catch (_) {}

  try {
    await app.init({
      canvas: pixiCanvas,
      width,
      height,
      preference: 'webgl',
      background: 0x160b21,
      backgroundAlpha: 1,
      antialias: !isSoftwareGpu,
      powerPreference: 'high-performance',
      resolution: isSoftwareGpu ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      autoStart: false
    });
  } catch (_) {
    try { app.destroy(true, { children: true, texture: true }); } catch (__) {}
    if (pixiCanvas && pixiCanvas.parentNode) pixiCanvas.remove();
    return null;
  } finally {
    if (domAdapter && origCreateCanvas) {
      domAdapter.createCanvas = origCreateCanvas;
    }
  }

  // Keep WebGL context-loss handling strictly inside this module
  let contextLost = false;
  const onContextLost = (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
    try {
      app.renderer.resize(width, height);
      rebuildBackdrop();
    } catch (_) {}
  };
  pixiCanvas.addEventListener('webglcontextlost', onContextLost, false);
  pixiCanvas.addEventListener('webglcontextrestored', onContextRestored, false);

  const ownedCanvases = [];
  const ownedTextures = [];
  const registerTex = (entry) => {
    ownedCanvases.push(entry.canvas);
    ownedTextures.push(entry.texture);
    return entry.texture;
  };

  // Single pre-baked backdrop texture (rebuilt ONLY on resize -> 1 GPU quad draw call!)
  const backdropCanvas = document.createElement('canvas');
  ownedCanvases.push(backdropCanvas);
  const defaultTorches = Array.from({ length: 12 }, (_, i) => ({ x: i * 220 + 80 }));
  paintFortressBackdropCanvas(backdropCanvas, width, height, groundY, defaultTorches);
  const backdropTex = PIXI.Texture.from(backdropCanvas);
  ownedTextures.push(backdropTex);

  const moonGlowTex = registerTex(createRadialGlowTexture(
    PIXI,
    144,
    'rgba(254, 243, 199, 0.48)',
    'rgba(253, 186, 116, 0.16)',
    'rgba(253, 186, 116, 0)'
  ));

  const torchGlowTex = registerTex(createRadialGlowTexture(
    PIXI,
    128,
    'rgba(254, 215, 102, 0.48)',
    'rgba(249, 115, 22, 0.18)',
    'rgba(234, 88, 12, 0)'
  ));

  const flameTex = registerTex(createFlameTexture(PIXI));
  const pennantTex = registerTex(createPennantTexture(PIXI));
  const cloudTex = registerTex(createCloudTexture(PIXI));

  const emberTex = registerTex(createRadialGlowTexture(
    PIXI,
    16,
    'rgba(255, 251, 235, 1.0)',
    'rgba(251, 146, 60, 0.72)',
    'rgba(234, 88, 12, 0)'
  ));

  // Flat sprite scene hierarchy (zero per-frame Earcut tessellation!)
  const world = new PIXI.Container();
  app.stage.addChild(world);

  const backdropSprite = new PIXI.Sprite(backdropTex);
  world.addChild(backdropSprite);

  const moonHalo = new PIXI.Sprite(moonGlowTex);
  moonHalo.anchor.set(0.5);
  moonHalo.blendMode = 'add';
  world.addChild(moonHalo);

  // Drifting dusk clouds (4 cached sprites)
  const cloudNodes = [];
  for (let c = 0; c < 4; c++) {
    const spr = new PIXI.Sprite(cloudTex);
    spr.scale.set(0.9 + (c % 2) * 0.35, 1);
    world.addChild(spr);
    cloudNodes.push({
      spr,
      w: 160 * spr.scale.x,
      x: (c * 340) % Math.max(400, width + 160),
      ny: 0.16 + c * 0.095,
      speed: 9 + (c % 3) * 5
    });
  }

  // Fluttering castle pennants (cached sprites, zero per-frame redraw)
  const pennantSprites = [];
  for (let i = 0; i < 8; i++) {
    const spr = new PIXI.Sprite(pennantTex);
    spr.anchor.set(0, 0.5);
    spr.tint = 0xdc2626;
    world.addChild(spr);
    pennantSprites.push(spr);
  }

  // Animated wall torches (cached glow sprite + cached flame sprite per torch)
  const MAX_TORCHES = 12;
  const torchNodes = [];
  for (let i = 0; i < MAX_TORCHES; i++) {
    const glow = new PIXI.Sprite(torchGlowTex);
    glow.anchor.set(0.5);
    glow.blendMode = 'add';
    world.addChild(glow);

    const flame = new PIXI.Sprite(flameTex);
    flame.anchor.set(0.5, 1.0);
    flame.scale.set(0.56, 0.56);
    world.addChild(flame);

    torchNodes.push({ glow, flame });
  }

  // Floating embers pool (28 lightweight sprites)
  const MAX_EMBERS = 28;
  const embers = [];
  for (let i = 0; i < MAX_EMBERS; i++) {
    const spr = new PIXI.Sprite(emberTex);
    spr.anchor.set(0.5);
    const scale = 0.28 + (i % 4) * 0.1;
    spr.scale.set(scale);
    spr.tint = i % 3 === 0 ? 0xfef08a : (i % 3 === 1 ? 0xfb923c : 0xf97316);
    world.addChild(spr);
    embers.push({
      spr,
      x: (i / MAX_EMBERS) * width,
      y: groundY - 24 - (i * 23) % Math.max(80, groundY),
      vx: -14 - (i % 5) * 6,
      vy: -28 - (i % 5) * 12,
      swayPhase: i * 0.7,
      life: (i % 10) / 10,
      maxLife: 1.7 + (i % 4) * 0.65,
      baseScale: scale
    });
  }

  // On-demand combat VFX layer (sword slash arcs & parry shockwave rings)
  const combatVfxGraphics = new PIXI.Graphics();
  world.addChild(combatVfxGraphics);
  let vfxDirty = false;
  const slashArcs = [];
  const shockwaves = [];

  function layoutStaticPositions() {
    const moonX = width * 0.82;
    const moonY = Math.min(height * 0.22, groundY * 0.34);
    moonHalo.x = moonX;
    moonHalo.y = moonY;
    moonHalo.width = 210;
    moonHalo.height = 210;

    let idx = 0;
    for (let s = 24; s < width + 180 && idx < pennantSprites.length; s += 210, idx++) {
      const spr = pennantSprites[idx];
      spr.visible = true;
      spr.x = s + 29;
      spr.y = groundY - 250;
    }
    for (; idx < pennantSprites.length; idx++) {
      pennantSprites[idx].visible = false;
    }
  }

  function rebuildBackdrop() {
    paintFortressBackdropCanvas(backdropCanvas, width, height, groundY, defaultTorches);
    if (backdropTex.source && typeof backdropTex.source.update === 'function') {
      backdropTex.source.update();
    }
    backdropSprite.width = width;
    backdropSprite.height = height;
    layoutStaticPositions();
  }

  layoutStaticPositions();

  let elapsed = 0;
  let destroyed = false;

  const api = {
    ready: true,
    rendererType: 'webgl',
    canvas: pixiCanvas,
    resize(newW, newH, newGroundY) {
      if (destroyed) return;
      width = Math.max(1, Math.round(newW || window.innerWidth || 1280));
      height = Math.max(1, Math.round(newH || window.innerHeight || 720));
      groundY = Math.round(newGroundY || (height - 90));
      try {
        app.renderer.resize(width, height);
        rebuildBackdrop();
      } catch (_) {}
    },
    spawnSlashArc(x, y, radius, facing, comboStep) {
      if (destroyed) return;
      slashArcs.push({
        x,
        y,
        radius: Math.max(24, radius || 42),
        facing: facing === -1 ? -1 : 1,
        comboStep: comboStep || 1,
        life: 0.22,
        maxLife: 0.22
      });
      if (slashArcs.length > 10) slashArcs.shift();
    },
    spawnParryShockwave(x, y, colorHex = 0x38bdf8, maxRadius = 110) {
      if (destroyed) return;
      shockwaves.push({
        x,
        y,
        color: colorHex,
        radius: 18,
        maxRadius,
        life: 0.34,
        maxLife: 0.34
      });
      if (shockwaves.length > 10) shockwaves.shift();
    },
    syncState(state = {}) {
      if (destroyed || contextLost) return;
      const dt = Math.min(0.05, Math.max(0.001, Number(state.dt) || 1 / 60));
      elapsed += dt;

      world.x = Number(state.shakeX) || 0;
      world.y = Number(state.shakeY) || 0;

      if (state.cw && state.ch && (Math.round(state.cw) !== width || Math.round(state.ch) !== height)) {
        api.resize(state.cw, state.ch, state.groundY);
      }

      moonHalo.scale.set(1.0 + Math.sin(elapsed * 1.2) * 0.045);

      for (let i = 0; i < cloudNodes.length; i++) {
        const c = cloudNodes[i];
        c.x += c.speed * dt;
        if (c.x > width + 40) c.x = -c.w - 30;
        c.spr.x = c.x;
        c.spr.y = groundY * c.ny;
      }

      const bannerTint = state.isDailyGauntlet ? 0xf59e0b : 0xdc2626;
      for (let i = 0; i < pennantSprites.length; i++) {
        const spr = pennantSprites[i];
        if (!spr.visible) continue;
        spr.tint = bannerTint;
        spr.skew.y = Math.sin(elapsed * 5.2 + i * 1.4) * 0.16;
      }

      const torches = Array.isArray(state.torches) && state.torches.length > 0 ? state.torches : defaultTorches;
      for (let i = 0; i < torchNodes.length; i++) {
        const node = torchNodes[i];
        const lt = torches[i];
        if (!lt || lt.x > width + 80) {
          node.glow.visible = false;
          node.flame.visible = false;
          continue;
        }
        node.glow.visible = true;
        node.flame.visible = true;
        const flick = Math.sin(elapsed * 13.5 + i * 2.17) * 0.12 + Math.cos(elapsed * 21.0 + i) * 0.06;
        node.glow.x = lt.x;
        node.glow.y = groundY - 42;
        node.glow.scale.set(1.0 + flick);
        node.glow.alpha = 0.72 + flick * 0.8;

        node.flame.x = lt.x;
        node.flame.y = groundY - 34;
        node.flame.scale.set(0.54 + flick * 0.25, 0.56 + flick * 0.55);
        node.flame.skew.x = flick * 0.9;
      }

      for (let i = 0; i < embers.length; i++) {
        const em = embers[i];
        em.life += dt;
        em.x += (em.vx + Math.sin(elapsed * 3.2 + em.swayPhase) * 14) * dt;
        em.y += em.vy * dt;
        if (em.life >= em.maxLife || em.y < -20 || em.x < -30) {
          const anchor = torches[i % Math.min(6, torches.length)];
          em.x = anchor && anchor.x < width ? anchor.x + Math.sin(elapsed * 9 + i) * 12 : ((i * 73) % Math.max(100, width));
          em.y = groundY - 38;
          em.life = 0;
        }
        const t = em.life / em.maxLife;
        em.spr.x = em.x;
        em.spr.y = em.y;
        em.spr.alpha = Math.sin(t * Math.PI) * 0.85;
      }

      if (slashArcs.length > 0 || shockwaves.length > 0) {
        combatVfxGraphics.clear();
        vfxDirty = true;
        for (let i = slashArcs.length - 1; i >= 0; i--) {
          const a = slashArcs[i];
          a.life -= dt;
          if (a.life <= 0) {
            slashArcs.splice(i, 1);
            continue;
          }
          const t = a.life / a.maxLife;
          const r = a.radius * (1 + (1 - t) * 0.25);
          const startA = a.facing === 1 ? -1.15 : Math.PI - 1.15;
          const endA = startA + 2.3;
          combatVfxGraphics.arc(a.x, a.y, r + 4, startA - 0.08, endA + 0.08).stroke({
            width: (a.comboStep === 3 ? 22 : 15) * t,
            color: a.comboStep === 3 ? 0xfbbf24 : 0x0ea5e9,
            alpha: 0.28 * t,
            cap: 'round'
          });
          combatVfxGraphics.arc(a.x, a.y, r, startA, endA).stroke({
            width: (a.comboStep === 3 ? 15 : 10) * t,
            color: a.comboStep === 3 ? 0xf59e0b : 0x38bdf8,
            alpha: 0.78 * t,
            cap: 'round'
          });
          combatVfxGraphics.arc(a.x, a.y, r, startA + 0.12, endA - 0.12).stroke({
            width: 4.5 * t,
            color: a.comboStep === 3 ? 0xfef08a : 0xffffff,
            alpha: 0.96 * t,
            cap: 'round'
          });
        }
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt;
          if (sw.life <= 0) {
            shockwaves.splice(i, 1);
            continue;
          }
          const p = 1 - sw.life / sw.maxLife;
          const r = 18 + (sw.maxRadius - 18) * (1 - Math.pow(1 - p, 2.2));
          const alpha = Math.max(0, 1 - p);
          combatVfxGraphics.circle(sw.x, sw.y, r).stroke({
            width: Math.max(1.5, 9 * alpha),
            color: sw.color,
            alpha: 0.82 * alpha
          });
          combatVfxGraphics.circle(sw.x, sw.y, r * 0.72).stroke({
            width: Math.max(1, 3 * alpha),
            color: 0xffffff,
            alpha: 0.45 * alpha
          });
        }
      } else if (vfxDirty) {
        combatVfxGraphics.clear();
        vfxDirty = false;
      }

      try {
        app.render();
      } catch (_) {}
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      api.ready = false;
      try {
        pixiCanvas.removeEventListener('webglcontextlost', onContextLost, false);
        pixiCanvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      } catch (_) {}
      try {
        app.destroy(true, { children: true, texture: true });
      } catch (_) {}
      for (const c of ownedCanvases) {
        try { c.width = 0; c.height = 0; } catch (_) {}
      }
      ownedCanvases.length = 0;
      ownedTextures.length = 0;
      slashArcs.length = 0;
      shockwaves.length = 0;
      try {
        if (pixiCanvas && pixiCanvas.parentNode) {
          pixiCanvas.parentNode.removeChild(pixiCanvas);
        }
      } catch (_) {}
    }
  };

  window.__aegisPixi = api;
  api.syncState({ dt: 1 / 60, cw: width, ch: height, groundY });
  return api;
}

export default initAegisPixi;
