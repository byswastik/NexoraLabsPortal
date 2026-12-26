const THREE_URL = '/vendor/three.module.min.js';
const GLTF_URL = '/vendor/GLTFLoader.js';
// Boot timeline marks (touge:*) so a slow start can be read from the page's performance entries.
const bootMark = (name) => { try { performance.mark('touge:' + name); } catch (_) {} };

const ROAD_HALF_WIDTH = 7.4;
const RIBBON_STEPS = 54;
const STEP_Z = 3.9;
const MAX_TRAFFIC_POOL = 14;
const MAX_BRIDGE_TOWERS = 3;
const BRIDGE_SPAN = 34; // road steps from tower to tower

const SUN_DIR = [0.08, 0.2, -0.976];

// Sunset sky: banded gradient, sun disc with a wide glow, and slowly drifting
// fbm clouds lit pink-gold on the side that faces the sun.
function createSkyDome(THREE, withClouds = true) {
  const geo = new THREE.SphereGeometry(420, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#141a3d') },
      uMidColor: { value: new THREE.Color('#4a3168') },
      uWarmColor: { value: new THREE.Color('#d0605a') },
      uHorizonColor: { value: new THREE.Color('#ffb04a') },
      uHazeColor: { value: new THREE.Color('#8c5266') },
      uSunDir: { value: new THREE.Vector3(SUN_DIR[0], SUN_DIR[1], SUN_DIR[2]).normalize() },
      uTime: { value: 0 },
      uClouds: { value: withClouds ? 1 : 0 },
      uGlowTint: { value: new THREE.Vector3(1, 1, 1) },
      uCloudTint: { value: new THREE.Vector3(1, 1, 1) },
      uCore: { value: 1 },
      uStars: { value: 0 },
      uAurora: { value: 0 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uWarmColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uHazeColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uClouds;
      uniform vec3 uGlowTint;
      uniform vec3 uCloudTint;
      uniform float uCore;
      uniform float uStars;
      uniform float uAurora;
      varying vec3 vWorldDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.07 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        float sunDot = max(dot(d, uSunDir), 0.0);
        float towardSun = max(dot(normalize(vec2(d.x, d.z) + 1e-4), normalize(uSunDir.xz)), 0.0);
        vec3 horizon = mix(uHazeColor, uHorizonColor, 0.35 + 0.65 * towardSun);
        vec3 col = mix(horizon, uWarmColor, smoothstep(0.0, 0.17, h));
        col = mix(col, uMidColor, smoothstep(0.15, 0.42, h));
        col = mix(col, uTopColor, smoothstep(0.4, 0.88, h));
        col = mix(col, horizon * 0.82, 1.0 - smoothstep(-0.08, 0.0, d.y));
        float sunGlow = pow(sunDot, 18.0) * 0.6 + pow(sunDot, 4.0) * 0.22;
        col += vec3(1.0, 0.72, 0.4) * uGlowTint * sunGlow;
        if (uStars > 0.02 && d.y > 0.02) {
          vec2 sp = d.xz / (d.y + 0.35) * 42.0;
          vec2 cell = floor(sp);
          float seed = hash(cell);
          float spark = 1.0 - smoothstep(0.02, 0.13, length(fract(sp) - 0.5));
          col += vec3(0.85, 0.92, 1.0) * step(0.93, seed) * spark * uStars * smoothstep(0.04, 0.25, h) * (0.55 + 0.45 * sin(uTime * 1.6 + seed * 90.0));
        }
        if (uAurora > 0.02 && d.y > 0.0) {
          float sway = fbm(vec2(d.x * 2.4 + uTime * 0.05, uTime * 0.03)) * 0.24;
          float foot = h - 0.1 - sway;
          float curtain = smoothstep(0.0, 0.025, foot) * exp(-foot * 6.5);
          float rays = 0.55 + 0.45 * vnoise(vec2(d.x * 26.0 + uTime * 0.25, 3.0));
          col += mix(vec3(0.12, 0.85, 0.5), vec3(0.35, 0.3, 0.95), smoothstep(0.02, 0.3, foot)) * curtain * rays * uAurora * 0.75;
        }
        if (uClouds > 0.5 && d.y > 0.0) {
          vec2 cp = d.xz / (d.y + 0.14) * 1.15 + vec2(uTime * 0.011, uTime * 0.0035);
          float n = fbm(cp);
          float band = smoothstep(0.03, 0.14, h) * (1.0 - smoothstep(0.5, 0.82, h));
          float cloud = smoothstep(0.5, 0.74, n) * band;
          float rim = (1.0 - smoothstep(0.5, 0.62, n)) * cloud;
          vec3 shade = mix(vec3(0.33, 0.2, 0.36), vec3(0.62, 0.34, 0.46), h * 1.6);
          vec3 lit = vec3(1.0, 0.6, 0.38) * (0.35 + 0.9 * pow(sunDot, 3.0)) + vec3(0.35, 0.16, 0.22);
          vec3 cloudCol = min(mix(shade, lit, 0.35 + 0.45 * towardSun) * uCloudTint, vec3(1.0));
          col = mix(col, cloudCol, cloud * 0.88);
          col += vec3(1.0, 0.55, 0.3) * uGlowTint * rim * pow(sunDot, 2.0) * 0.55;
        }
        float sunCore = smoothstep(0.9965, 0.9985, sunDot) * uCore;
        col = mix(col, vec3(1.0, 0.95, 0.78), sunCore);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

// Ring of silhouetted ridges. Elevation is given in degrees above the camera's
// horizon so the layers stack cleanly: far rings taller, paler and hazier.
function createMountainRing(THREE, radius, segments, elevFn, topHex, baseHex, rimHex) {
  const geo = new THREE.CylinderGeometry(radius, radius, 1, segments, 1, true);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const blend = new Float32Array(pos.count); // -1 at the foot, else how much sun the crest catches
  const sunAng = Math.atan2(SUN_DIR[2], SUN_DIR[0]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const isTop = pos.getY(i) > 0;
    if (isTop) {
      const elev = Math.max(0.5, elevFn(ang)) * Math.PI / 180;
      pos.setY(i, radius * Math.tan(elev));
      const facing = Math.max(0, Math.cos(ang - sunAng));
      blend[i] = Math.pow(facing, 6) * 0.55;
    } else {
      pos.setY(i, -radius * Math.tan(2.5 * Math.PI / 180));
      blend[i] = -1;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const top = new THREE.Color(), base = new THREE.Color(), rim = new THREE.Color(), tmp = new THREE.Color();
  mesh.userData.paint = (topCol, baseCol, rimCol) => {
    top.set(topCol); base.set(baseCol); rim.set(rimCol);
    for (let i = 0; i < blend.length; i++) {
      if (blend[i] < 0) tmp.copy(base); else tmp.copy(top).lerp(rim, blend[i]);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.attributes.color.needsUpdate = true;
  };
  mesh.userData.paint(topHex, baseHex, rimHex);
  return mesh;
}

// ── Procedural car kit ─────────────────────────────────────────────────────
// Cars are built from extruded side profiles (rounded with bevels), then merged
// into a handful of geometries per body type that every car of that type shares:
// paint, accent, detail (vertex-coloured trim, tyres, rims), glass and lamps.
const CAR_PRESETS = {
  coupe: {
    hl: 2.15, wb: 1.3, wr: 0.33, sill: 0.28, noseY: 0.5, noseTop: 0.66, hoodMid: 1.25,
    screenX: 0.78, belt: 0.84, deckX: -1.52, deck: 0.88, tailY: 0.7,
    roofFront: 0.04, roofRear: -0.8, roofY: 1.27, cabinRear: -1.52,
    w: 1.82, cw: 1.42, wing: 'lip', tail: 'pair'
  },
  wedge: {
    hl: 2.2, wb: 1.32, wr: 0.33, sill: 0.24, noseY: 0.36, noseTop: 0.46, hoodMid: 1.1,
    screenX: 0.48, belt: 0.76, deckX: -1.72, deck: 0.9, tailY: 0.82,
    roofFront: -0.22, roofRear: -0.95, roofY: 1.15, cabinRear: -1.7,
    w: 1.9, cw: 1.38, wing: 'wing', tail: 'bar'
  },
  gt: {
    hl: 2.32, wb: 1.42, wr: 0.35, sill: 0.24, noseY: 0.42, noseTop: 0.54, hoodMid: 1.35,
    screenX: 0.6, belt: 0.76, deckX: -1.6, deck: 0.84, tailY: 0.72,
    roofFront: -0.12, roofRear: -0.82, roofY: 1.13, cabinRear: -1.62,
    w: 2.0, cw: 1.4, wing: 'big', tail: 'bar'
  },
  van: {
    hl: 2.0, wb: 1.22, wr: 0.31, sill: 0.3, noseY: 0.56, noseTop: 0.9, hoodMid: 1.86,
    screenX: 1.72, belt: 1.0, deckX: -1.96, deck: 1.04, tailY: 0.96,
    roofFront: 1.3, roofRear: -1.9, roofY: 1.86, cabinRear: -1.96,
    w: 1.72, cw: 1.62, wing: 'none', tail: 'tall', paintCabin: true
  }
};

function linearRgb(THREE, hex) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

// Bakes a list of { geo, color } parts into one non-indexed geometry with
// position, normal and colour attributes. Source geometries are disposed.
function mergeColoredParts(THREE, parts) {
  let total = 0;
  const flat = [];
  for (const part of parts) {
    if (!part || !part.geo) continue;
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    total += g.attributes.position.count;
    flat.push({ g, src: part.geo, c: part.color || [1, 1, 1] });
  }
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let o = 0;
  for (const { g, src, c } of flat) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array.subarray(0, n * 3), o * 3);
    nor.set(g.attributes.normal.array.subarray(0, n * 3), o * 3);
    for (let i = 0; i < n; i++) {
      const k = (o + i) * 3;
      col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2];
    }
    o += n;
    if (g !== src) g.dispose();
    src.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

function boxAt(THREE, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}

// Extrudes a side profile (shape x = forward, y = up) across the car width.
// The result points down -Z, which is "forward" on the road.
function extrudeProfile(THREE, shape, width, bevel) {
  const depth = Math.max(0.02, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 7,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function carBodyShape(THREE, p) {
  const s = new THREE.Shape();
  const ar = p.wr + 0.09;
  s.moveTo(-p.hl + 0.12, p.sill);
  s.lineTo(-p.wb - ar, p.sill);
  s.absarc(-p.wb, p.wr, ar, Math.PI, 0, true);
  s.lineTo(p.wb - ar, p.sill);
  s.absarc(p.wb, p.wr, ar, Math.PI, 0, true);
  s.lineTo(p.hl - 0.12, p.sill);
  s.quadraticCurveTo(p.hl + 0.03, p.sill + 0.02, p.hl, p.noseY);
  s.quadraticCurveTo(p.hl - 0.03, p.noseTop - 0.02, p.hl - 0.24, p.noseTop);
  s.quadraticCurveTo(p.hoodMid, p.belt + 0.03, p.screenX, p.belt);
  s.lineTo(p.deckX, p.deck);
  s.quadraticCurveTo(-p.hl + 0.06, p.deck - 0.01, -p.hl, p.tailY);
  s.lineTo(-p.hl + 0.03, p.sill + 0.1);
  s.quadraticCurveTo(-p.hl + 0.03, p.sill, -p.hl + 0.12, p.sill);
  return s;
}

function carCabinShape(THREE, p) {
  const s = new THREE.Shape();
  s.moveTo(p.screenX + 0.03, p.belt - 0.06);
  s.quadraticCurveTo(
    (p.screenX + p.roofFront) * 0.5 + 0.07, (p.belt + p.roofY) * 0.5 + 0.07,
    p.roofFront, p.roofY
  );
  s.lineTo(p.roofRear, p.roofY);
  s.quadraticCurveTo(
    (p.roofRear + p.cabinRear) * 0.5 - 0.05, (p.roofY + p.deck) * 0.5 + 0.07,
    p.cabinRear, p.deck - 0.06
  );
  s.lineTo(p.screenX + 0.03, p.belt - 0.06);
  return s;
}

function carRoofShape(THREE, p) {
  const s = new THREE.Shape();
  s.moveTo(p.roofFront + 0.1, p.roofY - 0.05);
  s.lineTo(p.roofFront - 0.02, p.roofY + 0.035);
  s.lineTo(p.roofRear + 0.02, p.roofY + 0.035);
  s.lineTo(p.roofRear - 0.12, p.roofY - 0.05);
  s.lineTo(p.roofFront + 0.1, p.roofY - 0.05);
  return s;
}

export function buildCarGeometrySet(THREE, type = 'coupe') {
  const p = CAR_PRESETS[type] || CAR_PRESETS.coupe;
  const black = linearRgb(THREE, '#0d1017');
  const tyre = linearRgb(THREE, '#121317');
  const rim = linearRgb(THREE, '#b9bec8');
  const hub = linearRgb(THREE, '#3a3f4a');
  const chrome = linearRgb(THREE, '#d7dbe2');
  const plate = linearRgb(THREE, '#efe6cf');
  const tailRed = linearRgb(THREE, '#ff1f35');
  const tailDim = linearRgb(THREE, '#a3101f');
  const headCol = linearRgb(THREE, '#fff4d6');
  const amber = linearRgb(THREE, '#ff9a1f');
  const halfW = p.w / 2;
  const rearZ = p.hl + 0.05;

  // Paint: body shell, roof cap, mirrors (and the whole upper box on a van).
  const paintParts = [
    { geo: extrudeProfile(THREE, carBodyShape(THREE, p), p.w, 0.05) },
    { geo: boxAt(THREE, 0.17, 0.1, 0.13, -(p.cw / 2 + 0.11), p.belt + 0.1, -(p.screenX - 0.12)) },
    { geo: boxAt(THREE, 0.17, 0.1, 0.13, p.cw / 2 + 0.11, p.belt + 0.1, -(p.screenX - 0.12)) }
  ];
  const glassParts = [];
  if (p.paintCabin) {
    paintParts.push({ geo: extrudeProfile(THREE, carCabinShape(THREE, p), p.cw, 0.05) });
    glassParts.push({ geo: boxAt(THREE, p.cw - 0.34, 0.5, 0.03, 0, p.roofY - 0.42, -p.cabinRear + 0.055) });
    glassParts.push({ geo: boxAt(THREE, 0.03, 0.42, 2.3, -(p.cw / 2 + 0.05), p.roofY - 0.4, -0.2) });
    glassParts.push({ geo: boxAt(THREE, 0.03, 0.42, 2.3, p.cw / 2 + 0.05, p.roofY - 0.4, -0.2) });
    glassParts.push({ geo: boxAt(THREE, p.cw - 0.2, 0.46, 0.04, 0, p.roofY - 0.36, -p.roofFront - 0.28, 0.45) });
  } else {
    glassParts.push({ geo: extrudeProfile(THREE, carCabinShape(THREE, p), p.cw, 0.04) });
    paintParts.push({ geo: extrudeProfile(THREE, carRoofShape(THREE, p), p.cw + 0.06, 0.02) });
  }

  // Accent: side stripes and the rear wing (tinted per car).
  const accentParts = [
    { geo: boxAt(THREE, 0.012, 0.07, p.hl * 2 - 0.9, -(halfW + 0.006), p.sill + (p.belt - p.sill) * 0.55, 0) },
    { geo: boxAt(THREE, 0.012, 0.07, p.hl * 2 - 0.9, halfW + 0.006, p.sill + (p.belt - p.sill) * 0.55, 0) }
  ];
  if (p.wing === 'wing' || p.wing === 'big') {
    const big = p.wing === 'big';
    const wingY = p.deck + (big ? 0.46 : 0.3);
    accentParts.push({ geo: boxAt(THREE, p.w - (big ? 0.02 : 0.16), 0.05, big ? 0.42 : 0.32, 0, wingY, p.hl - 0.28, 0.08) });
    accentParts.push({ geo: boxAt(THREE, 0.05, 0.22, big ? 0.46 : 0.36, -(p.w / 2 - 0.02), wingY + 0.04, p.hl - 0.28) });
    accentParts.push({ geo: boxAt(THREE, 0.05, 0.22, big ? 0.46 : 0.36, p.w / 2 - 0.02, wingY + 0.04, p.hl - 0.28) });
  } else if (p.wing === 'lip') {
    accentParts.push({ geo: boxAt(THREE, p.w - 0.34, 0.045, 0.2, 0, p.deck + 0.035, p.hl - 0.2, 0.18) });
  }

  // Detail: tyres, rims, bumpers, skirts, wing struts, exhaust, plate.
  const detailParts = [];
  const wheelX = halfW - 0.1;
  for (const sz of [-p.wb, p.wb]) {
    for (const sx of [-1, 1]) {
      const t = new THREE.CylinderGeometry(p.wr, p.wr, 0.27, 16);
      t.rotateZ(Math.PI / 2);
      t.translate(sx * wheelX, p.wr, sz);
      detailParts.push({ geo: t, color: tyre });
      const r = new THREE.CylinderGeometry(p.wr * 0.66, p.wr * 0.62, 0.04, 12);
      r.rotateZ(Math.PI / 2);
      r.translate(sx * (wheelX + 0.125), p.wr, sz);
      detailParts.push({ geo: r, color: rim });
      const h = new THREE.CylinderGeometry(p.wr * 0.2, p.wr * 0.2, 0.05, 8);
      h.rotateZ(Math.PI / 2);
      h.translate(sx * (wheelX + 0.14), p.wr, sz);
      detailParts.push({ geo: h, color: hub });
    }
  }
  const ar = p.wr + 0.09;
  detailParts.push({ geo: boxAt(THREE, p.w - 0.16, 0.16, 0.24, 0, p.sill + 0.07, p.hl - 0.04), color: black });
  detailParts.push({ geo: boxAt(THREE, p.w - 0.18, 0.06, 0.3, 0, p.sill + 0.02, -(p.hl - 0.08)), color: black });
  detailParts.push({ geo: boxAt(THREE, p.w * 0.46, 0.1, 0.04, 0, p.noseY - 0.06, -(p.hl + 0.035)), color: black });
  detailParts.push({ geo: boxAt(THREE, 0.07, 0.09, Math.max(0.2, p.wb * 2 - ar * 2 - 0.06), -halfW, p.sill + 0.04, 0), color: black });
  detailParts.push({ geo: boxAt(THREE, 0.07, 0.09, Math.max(0.2, p.wb * 2 - ar * 2 - 0.06), halfW, p.sill + 0.04, 0), color: black });
  if (p.wing === 'wing' || p.wing === 'big') {
    const big = p.wing === 'big';
    for (const sx of [-0.52, 0.52]) {
      detailParts.push({ geo: boxAt(THREE, 0.06, big ? 0.46 : 0.3, 0.12, sx, p.deck + (big ? 0.23 : 0.15), p.hl - 0.3), color: black });
    }
  }
  for (const ex of (type === 'gt' || type === 'wedge') ? [-0.32, 0.32] : [halfW - 0.45]) {
    const e = new THREE.CylinderGeometry(0.065, 0.065, 0.2, 10);
    e.rotateX(Math.PI / 2);
    e.translate(ex, p.sill + 0.09, p.hl + 0.06);
    detailParts.push({ geo: e, color: chrome });
  }
  detailParts.push({ geo: boxAt(THREE, 0.5, 0.15, 0.02, 0, p.tailY - 0.26, rearZ + 0.01), color: plate });

  // Lamps (unlit, always bright): tail lights, a light bar, headlights, indicators.
  const lightParts = [];
  const glowSpots = [];
  if (p.tail === 'tall') {
    for (const sx of [-1, 1]) {
      lightParts.push({ geo: boxAt(THREE, 0.15, 0.4, 0.05, sx * (halfW - 0.12), p.tailY - 0.1, rearZ), color: tailRed });
      glowSpots.push([sx * (halfW - 0.12), p.tailY - 0.1, rearZ + 0.06]);
    }
  } else {
    for (const sx of [-1, 1]) {
      lightParts.push({ geo: boxAt(THREE, 0.46, 0.12, 0.05, sx * (halfW - 0.32), p.tailY - 0.09, rearZ), color: tailRed });
      lightParts.push({ geo: boxAt(THREE, 0.12, 0.1, 0.05, sx * (halfW - 0.07), p.tailY - 0.09, rearZ - 0.02), color: amber });
      glowSpots.push([sx * (halfW - 0.32), p.tailY - 0.09, rearZ + 0.06]);
    }
    if (p.tail === 'bar') {
      lightParts.push({ geo: boxAt(THREE, p.w - 1.18, 0.04, 0.04, 0, p.tailY - 0.06, rearZ), color: tailDim });
    }
  }
  for (const sx of [-1, 1]) {
    lightParts.push({ geo: boxAt(THREE, 0.4, 0.09, 0.32, sx * (halfW - 0.33), p.noseY + 0.05, -(p.hl - 0.1)), color: headCol });
  }

  return {
    preset: p,
    paint: mergeColoredParts(THREE, paintParts),
    accent: mergeColoredParts(THREE, accentParts),
    detail: mergeColoredParts(THREE, detailParts),
    glass: mergeColoredParts(THREE, glassParts),
    lights: mergeColoredParts(THREE, lightParts),
    glowSpots
  };
}

// One merged quad per tail lamp, facing +Z (toward the chase camera).
function buildGlowQuads(THREE, spots, w, h) {
  const parts = spots.map(([x, y, z]) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(x, y, z);
    return { geo: g };
  });
  const merged = mergeColoredParts(THREE, parts);
  // PlaneGeometry UVs are lost in the merge; rebuild them per quad (2 triangles).
  const count = merged.attributes.position.count;
  const uv = new Float32Array(count * 2);
  const quadUv = [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1];
  for (let i = 0; i < count; i++) {
    uv[i * 2] = quadUv[(i % 6) * 2];
    uv[i * 2 + 1] = quadUv[(i % 6) * 2 + 1];
  }
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return merged;
}

function makeRadialTexture(THREE, stops, size = 128) {
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, color] of stops) g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function carTypeFor(carId) {
  if (carId === 'gt' || carId === 'midnight') return 'gt';
  if (carId === 'wedge') return 'wedge';
  return 'coupe';
}

// Deterministic 0..1 hash so roadside dressing stays put as segments scroll.
function ihash(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

// Layered pine: tapered trunk and four jittered cone tiers, darker at the base.
export function buildPineGeometry(THREE) {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.16, 0.3, 2.4, 6);
  trunk.translate(0, 1.2, 0);
  parts.push({ geo: trunk, color: linearRgb(THREE, '#4a2f1f') });
  const tiers = [
    { r: 2.1, h: 2.9, y: 2.9, c: '#1d4532' },
    { r: 1.7, h: 2.6, y: 4.4, c: '#235239' },
    { r: 1.25, h: 2.3, y: 5.8, c: '#2a5e40' },
    { r: 0.75, h: 1.9, y: 7.0, c: '#336b47' }
  ];
  tiers.forEach((t, k) => {
    const cone = new THREE.ConeGeometry(t.r, t.h, 8, 1);
    cone.rotateY(k * 0.7);
    cone.translate(0, t.y, 0);
    parts.push({ geo: cone, color: linearRgb(THREE, t.c) });
  });
  return mergeColoredParts(THREE, parts);
}

// Broadleaf (maple-like) tree: short trunk and three clustered crowns.
export function buildBroadleafGeometry(THREE) {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.18, 0.3, 2.6, 6);
  trunk.translate(0, 1.3, 0);
  parts.push({ geo: trunk, color: linearRgb(THREE, '#3f2a1e') });
  const crowns = [
    { r: 1.9, x: 0, y: 3.6, z: 0, c: '#ffffff' },
    { r: 1.4, x: 1.1, y: 3.0, z: 0.5, c: '#e6e6e6' },
    { r: 1.35, x: -0.9, y: 3.2, z: -0.6, c: '#d9d9d9' },
    { r: 1.1, x: 0.2, y: 4.8, z: 0.2, c: '#f2f2f2' }
  ];
  for (const c of crowns) {
    const ball = new THREE.IcosahedronGeometry(c.r, 0);
    ball.scale(1, 0.85, 1);
    ball.translate(c.x, c.y, c.z);
    parts.push({ geo: ball, color: linearRgb(THREE, c.c) });
  }
  return mergeColoredParts(THREE, parts);
}

// Faceted boulder with jittered vertices (kept watertight by welding first).
export function buildRockGeometry(THREE) {
  const base = new THREE.DodecahedronGeometry(1, 1);
  const pos = base.attributes.position;
  const keyed = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let f = keyed.get(key);
    if (f === undefined) {
      f = 0.78 + ihash(keyed.size * 31 + 7) * 0.4;
      keyed.set(key, f);
    }
    pos.setXYZ(i, x * f, Math.max(-0.35, y * f * 0.72), z * f);
  }
  base.translate(0, 0.25, 0);
  base.computeVertexNormals();
  return mergeColoredParts(THREE, [{ geo: base, color: linearRgb(THREE, '#ffffff') }]);
}

function createProceduralArch(THREE) {
  const g = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.4, roughness: 0.4 });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    roughness: 0.35
  });
  for (const sx of [-ROAD_HALF_WIDTH - 1.1, ROAD_HALF_WIDTH + 1.1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.2, 0.9), pillarMat);
    pillar.position.set(sx, 4.1, 0);
    g.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 3.2, 1.35, 1.15), bannerMat);
  beam.position.set(0, 7.6, 0);
  g.add(beam);
  return g;
}

function normalizeModelToTarget(THREE, root, targetWidth, targetLength) {
  const wrapper = new THREE.Group();
  const clone = root.clone(true);
  wrapper.add(clone);

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.x > 0.001 && size.z > 0.001) {
    const scaleX = targetWidth / size.x;
    const scaleZ = targetLength / size.z;
    const uniformScale = Math.min(scaleX, scaleZ);
    clone.scale.multiplyScalar(uniformScale);
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    clone.position.x -= scaledCenter.x;
    clone.position.z -= scaledCenter.z;
    clone.position.y -= scaledBox.min.y;
  }

  return wrapper;
}

function makeGhostMaterialize(THREE, group) {
  const ghostMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22d3ee'),
    emissive: new THREE.Color('#06b6d4'),
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.44,
    roughness: 0.18,
    metalness: 0.25,
    depthWrite: false
  });
  group.traverse((node) => {
    if (node.isMesh) {
      node.material = ghostMat;
      node.renderOrder = 4;
    }
  });
  return ghostMat;
}

function canvasTexture(THREE, w, h, paint) {
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');
  if (ctx) paint(ctx, w, h);
  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Asphalt: aggregate grain, darker tyre tracks per lane, tar-sealed cracks and
// the odd repair patch. u runs across the road, v along it.
function createAsphaltTexture(THREE) {
  return canvasTexture(THREE, 256, 256, (ctx, w, h) => {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = '#c3c6ce';
    ctx.fillRect(0, 0, w, h);
    for (const cx of [0.17, 0.33, 0.67, 0.83]) {
      const g = ctx.createLinearGradient((cx - 0.07) * w, 0, (cx + 0.07) * w, 0);
      g.addColorStop(0, 'rgba(20,22,30,0)');
      g.addColorStop(0.5, 'rgba(20,22,30,0.2)');
      g.addColorStop(1, 'rgba(20,22,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect((cx - 0.07) * w, 0, 0.14 * w, h);
    }
    ctx.fillStyle = 'rgba(40,42,52,0.18)';
    ctx.fillRect(w * 0.56, h * 0.3, w * 0.2, h * 0.22);
    for (let i = 0; i < 5200; i++) {
      const v = rand() > 0.55 ? 235 : 120;
      ctx.fillStyle = `rgba(${v},${v},${v + 6},${0.1 + rand() * 0.18})`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 1 + (rand() > 0.8 ? 1 : 0), 1);
    }
    ctx.strokeStyle = 'rgba(18,18,24,0.5)';
    ctx.lineWidth = 1.4;
    for (let c = 0; c < 4; c++) {
      let x = rand() * w;
      let y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += (rand() - 0.5) * 26;
        y += 8 + rand() * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

// Grass and earth: soft blotches plus speckle, tiled across the verges.
function createGrassTexture(THREE) {
  return canvasTexture(THREE, 128, 128, (ctx, w, h) => {
    let seed = 4242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = '#d7dccf';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const r = 6 + rand() * 18;
      const x = rand() * w;
      const y = rand() * h;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const dark = rand() > 0.5;
      g.addColorStop(0, dark ? 'rgba(60,70,40,0.32)' : 'rgba(255,240,200,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) ctx.fillRect(x - r + ox, y - r + oy, r * 2, r * 2);
    }
    for (let i = 0; i < 2600; i++) {
      const v = rand() > 0.5 ? 255 : 90;
      ctx.fillStyle = `rgba(${v},${v},${Math.max(0, v - 40)},0.16)`;
      ctx.fillRect(Math.floor(rand() * w), Math.floor(rand() * h), 1, 2);
    }
  });
}

// Water: long flat ripples that lie across the view.
function createWaterTexture(THREE) {
  return canvasTexture(THREE, 256, 128, (ctx, w, h) => {
    let seed = 977;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = '#bcc6d0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const light = rand() > 0.45;
      const rw = 14 + rand() * 46;
      const x = rand() * w;
      const y = rand() * h;
      ctx.fillStyle = light ? `rgba(255,250,244,${0.25 + rand() * 0.5})` : `rgba(40,60,90,${0.08 + rand() * 0.16})`;
      for (const ox of [-w, 0, w]) {
        ctx.beginPath();
        ctx.ellipse(x + ox, y, rw, 0.7 + rand() * 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

// Painted lines: top half solid paint, bottom half clear (dashes via v).
function createLineTexture(THREE) {
  const tex = canvasTexture(THREE, 16, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,1)';
    ctx.fillRect(1, 0, w - 2, h / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(0, 0, 1, h / 2);
    ctx.fillRect(w - 1, 0, 1, h / 2);
  });
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

// Kerb blocks: red and white halves with a shaded lip on the outer edge.
function createKerbTexture(THREE) {
  return canvasTexture(THREE, 32, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d8262f';
    ctx.fillRect(0, 0, w, h / 2);
    ctx.fillStyle = '#f2efe6';
    ctx.fillRect(0, h / 2, w, h / 2);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.28)');
    g.addColorStop(0.25, 'rgba(0,0,0,0)');
    g.addColorStop(0.8, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// Guardrail W-beam: two bright ridges with dark grooves, across u (height).
function createRailTexture(THREE) {
  return canvasTexture(THREE, 64, 4, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    const stops = [
      [0, '#5d6470'], [0.1, '#c9ced6'], [0.25, '#f4f6f8'], [0.38, '#8a919c'],
      [0.5, '#4a505a'], [0.62, '#8a919c'], [0.75, '#f4f6f8'], [0.9, '#c9ced6'], [1, '#5d6470']
    ];
    for (const [at, c] of stops) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// A ribbon geometry holding `strips` independent quad strips (one draw call).
function createRibbonGeometry(THREE, steps, strips = 1) {
  const perStrip = (steps + 1) * 2;
  const vertCount = perStrip * strips;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  for (let i = 0; i < vertCount; i++) {
    normals[i * 3 + 1] = 1;
    colors[i * 3] = 1;
    colors[i * 3 + 1] = 1;
    colors[i * 3 + 2] = 1;
    uvs[i * 2] = i % 2;
    uvs[i * 2 + 1] = Math.floor((i % perStrip) / 2) * 0.35;
  }
  const indices = new Uint16Array(steps * 6 * strips);
  for (let st = 0; st < strips; st++) {
    for (let i = 0; i < steps; i++) {
      const a = st * perStrip + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      const o = (st * steps + i) * 6;
      // Counter-clockwise when viewed from +Y above: normal points +Y
      indices[o] = a;
      indices[o + 1] = b;
      indices[o + 2] = c;
      indices[o + 3] = b;
      indices[o + 4] = d;
      indices[o + 5] = c;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

function setStripNormals(geo, strip, steps, nx, ny, nz) {
  const norm = geo?.attributes?.normal?.array;
  if (!norm) return;
  const perStrip = (steps + 1) * 2;
  for (let i = strip * perStrip; i < (strip + 1) * perStrip; i++) {
    norm[i * 3] = nx;
    norm[i * 3 + 1] = ny;
    norm[i * 3 + 2] = nz;
  }
  geo.attributes.normal.needsUpdate = true;
}

function disposeObjectTree(obj) {
  if (!obj) return;
  const seenGeo = new Set();
  const seenMat = new Set();
  const seenTex = new Set();
  obj.traverse((node) => {
    if (node.geometry && !seenGeo.has(node.geometry)) {
      seenGeo.add(node.geometry);
      try { node.geometry.dispose(); } catch (_) {}
    }
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const mat of mats) {
        if (!mat || seenMat.has(mat)) continue;
        seenMat.add(mat);
        for (const k of Object.keys(mat)) {
          const val = mat[k];
          if (val && val.isTexture && !seenTex.has(val)) {
            seenTex.add(val);
            try { val.dispose(); } catch (_) {}
          }
        }
        try { mat.dispose(); } catch (_) {}
      }
    }
  });
}

export async function initTougeWebGL(options = {}) {
  if (typeof WebGLRenderingContext === 'undefined' || typeof document === 'undefined' || window.__NEXORA_DISABLE_WEBGL) {
    return null;
  }
  const hudCanvas = options.hudCanvas || document.getElementById('gameCanvas');

  let THREE;
  let GLTFLoader;
  try {
    const resolveMod = (spec) => new URL(spec, import.meta.url).href;
    const [threeMod, gltfMod] = await Promise.all([
      import(/* @vite-ignore */ resolveMod(THREE_URL)),
      import(/* @vite-ignore */ resolveMod(GLTF_URL))
    ]);
    THREE = threeMod;
    GLTFLoader = gltfMod.GLTFLoader;
    bootMark('imports');
  } catch (_) {
    return null;
  }

  let webglCanvas = document.getElementById('tougeWebGLCanvas');
  if (!webglCanvas) {
    webglCanvas = document.createElement('canvas');
    webglCanvas.id = 'tougeWebGLCanvas';
    webglCanvas.style.position = 'fixed';
    webglCanvas.style.inset = '0';
    webglCanvas.style.width = '100%';
    webglCanvas.style.height = '100%';
    webglCanvas.style.display = 'block';
    webglCanvas.style.zIndex = '1';
    webglCanvas.style.pointerEvents = 'none';
    webglCanvas.style.touchAction = 'none';
    if (hudCanvas && hudCanvas.parentNode) {
      hudCanvas.parentNode.insertBefore(webglCanvas, hudCanvas);
    } else {
      document.body.prepend(webglCanvas);
    }
  }

  let isSoftwareGpu = false;
  try {
    const probeCvs = document.createElement('canvas');
    const probeGl = probeCvs.getContext('webgl2') || probeCvs.getContext('webgl');
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rName = String((dbg ? probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : probeGl.getParameter(probeGl.RENDERER)) || '');
      isSoftwareGpu = /SwiftShader|llvmpipe|Software|Basic Render|Mesa OffScreen/i.test(rName);
    }
  } catch (_) {}

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: webglCanvas,
      antialias: !isSoftwareGpu,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });
  } catch (_) {
    webglCanvas.remove();
    return null;
  }

  // Resolution governor: on a slow GPU (old laptop, phone in power saving, software
  // rendering) the drawing size drops step by step until frames come back under budget,
  // and climbs back once the device keeps up. The 2D HUD stays at full sharpness.
  const basePixelRatio = () => Math.min(window.devicePixelRatio || 1, isSoftwareGpu ? 1.5 : 2);
  let resScale = 1;
  let slowFrames = 0;
  let fastFrames = 0;
  let lastFrameAt = 0;
  const applyPixelRatio = () => renderer.setPixelRatio(Math.max(0.35, basePixelRatio() * resScale));
  const governResolution = () => {
    const now = performance.now();
    const gap = lastFrameAt ? now - lastFrameAt : 16;
    lastFrameAt = now;
    if (document.hidden) { slowFrames = 0; fastFrames = 0; return; } // a hidden tab is not load
    // Only a run of slow frames lowers the drawing size: one long gap after a pause is
    // cleared by the next quick frame. Very slow frames count triple so a struggling
    // device recovers within a second or two instead of twelve long frames.
    if (gap > 45) { slowFrames += gap > 400 ? 3 : 1; fastFrames = 0; } else if (gap < 22) { fastFrames++; slowFrames = 0; }
    if (slowFrames >= 12 && resScale > 0.5) {
      resScale = Math.max(0.5, resScale * 0.8);
      slowFrames = 0;
      applyPixelRatio();
      renderer.setSize(Math.max(1, window.innerWidth || 1280), Math.max(1, window.innerHeight || 720), false);
      updatePointScale();
    } else if (fastFrames >= 240 && resScale < 1) {
      resScale = Math.min(1, resScale / 0.8);
      fastFrames = 0;
      applyPixelRatio();
      renderer.setSize(Math.max(1, window.innerWidth || 1280), Math.max(1, window.innerHeight || 720), false);
      updatePointScale();
    }
  };

  bootMark(isSoftwareGpu ? 'renderer-software' : 'renderer');
  applyPixelRatio();
  renderer.setSize(window.innerWidth || 1280, window.innerHeight || 720, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const FOG_HEX = '#6c4259';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FOG_HEX, 0.0056);
  scene.background = new THREE.Color(FOG_HEX);

  const camera = new THREE.PerspectiveCamera(
    64,
    Math.max(1, window.innerWidth || 1280) / Math.max(1, window.innerHeight || 720),
    0.4,
    520
  );
  camera.position.set(0, 4.1, 8.5);
  camera.lookAt(0, 1.4, -22);

  // Golden-hour lighting: warm sky / cool ground fill, a low sun ahead of the
  // road, and a pink rim from behind the camera that picks out the car's tail.
  const hemiLight = new THREE.HemisphereLight('#ffd9a8', '#2a2140', 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffad5c', 2.6);
  sunLight.position.set(SUN_DIR[0] * 100, 30, SUN_DIR[2] * 100);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#ff8fa8', 0.85);
  rimLight.position.set(-22, 14, 26);
  scene.add(rimLight);

  // Sunset sky dome with clouds, then three layered ridge lines that fade into haze.
  const skyDome = createSkyDome(THREE, true);
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  const sunAngle = Math.atan2(SUN_DIR[2], SUN_DIR[0]);
  const angGap = (a) => {
    let d = a - sunAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  };
  const farRidge = createMountainRing(THREE, 400, 200, (a) =>
    6.0 + 2.6 * Math.sin(a * 3 + 0.5) + 1.7 * Math.sin(a * 7.3 + 1.2) + 1.2 * Math.abs(Math.sin(a * 17.1))
      - 3.2 * Math.exp(-angGap(a) * angGap(a) * 14),
    '#9a5a78', '#c77b72', '#ffb27a');
  const midRidge = createMountainRing(THREE, 320, 200, (a) =>
    3.9 + 2.1 * Math.sin(a * 4 + 2.0) + 1.4 * Math.sin(a * 9.7) + 0.9 * Math.abs(Math.sin(a * 23.3 + 0.4)),
    '#5e3459', '#94566a', '#e0866e');
  const nearRidge = createMountainRing(THREE, 250, 220, (a) =>
    2.2 + 1.6 * Math.sin(a * 5 + 4.0) + 1.1 * Math.sin(a * 11.3 + 0.7) + 0.75 * Math.abs(Math.sin(a * 29.1)),
    '#2f2040', FOG_HEX, '#a7546a');
  farRidge.renderOrder = -9;
  midRidge.renderOrder = -8;
  nearRidge.renderOrder = -7;
  scene.add(farRidge, midRidge, nearRidge);

  // Valley floor out to the ridges, fogged so it melts into the haze.
  const valleyGeo = new THREE.CircleGeometry(470, 40);
  valleyGeo.rotateX(-Math.PI / 2);
  const valleyFloor = new THREE.Mesh(valleyGeo, new THREE.MeshBasicMaterial({ color: '#1d2a22', depthWrite: false }));
  valleyFloor.renderOrder = -6;
  valleyFloor.frustumCulled = false;
  scene.add(valleyFloor);

  // Image-based reflections for paint and glass, baked once from the sky.
  // Applied per material (car paint, glass, trim) so the road stays matte.
  // The bake renders a cube map plus blur passes, which is slow on machines
  // without a fast GPU, so it runs shortly after the game is ready instead of
  // holding up the first frame. Materials that want it are collected in envMats.
  let envTarget = null;
  let envTex = null;
  const envMats = new Set();
  const withEnv = (mat) => { envMats.add(mat); if (envTex) mat.envMap = envTex; return mat; };
  // Shader programs are built ahead of the first frame, a few per task. Without this the
  // first render builds every program in one go, which takes seconds on a slow or
  // software GPU and freezes the page while it happens.
  const materialsOf = (obj) => (Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []));
  const drawable = (obj) => !!(obj.isMesh || obj.isPoints || obj.isLine || obj.isSprite);
  function collectObjectsUsing(mat) {
    const found = [];
    scene.traverse((obj) => { if (drawable(obj) && materialsOf(obj).includes(mat)) found.push(obj); });
    return found;
  }
  function precompileObjects(objs) {
    for (const obj of objs) {
      try {
        renderer.compile(obj, camera, scene);
        // Reading the uniforms waits for this one program to finish linking, so the
        // cost lands here, inside this task, instead of in a later frame.
        for (const mat of materialsOf(obj)) {
          const program = renderer.properties.get(mat).currentProgram;
          if (program) program.getUniforms();
        }
      } catch (_) {}
    }
  }
  const yieldTask = () => new Promise((resolve) => {
    try {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => { channel.port1.close(); resolve(); };
      channel.port2.postMessage(0);
    } catch (_) {
      setTimeout(resolve, 0);
    }
  });
  async function precompileStaged(roots) {
    // One object per distinct material and draw kind: that covers each program once.
    const groups = new Map();
    for (const root of roots) {
      if (!root) continue;
      root.traverse((obj) => {
        if (!drawable(obj)) return;
        const kind = obj.isInstancedMesh ? 'i' : obj.isSkinnedMesh ? 's' : obj.isPoints ? 'p' : obj.isLine ? 'l' : obj.isSprite ? 'r' : 'm';
        const key = kind + materialsOf(obj).map((m) => m.uuid).join(',');
        if (!groups.has(key)) groups.set(key, obj);
      });
    }
    let sliceStart = performance.now();
    for (const obj of groups.values()) {
      if (destroyed) return;
      precompileObjects([obj]);
      // Give the page a turn whenever a slice has run for more than a frame.
      if (performance.now() - sliceStart > 12) {
        await yieldTask();
        sliceStart = performance.now();
      }
    }
  }
  function bakeEnvironment() {
    if (destroyed || envTarget) return;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const envSky = createSkyDome(THREE, true);
      envSky.material.uniforms.uTime.value = 18;
      envScene.add(envSky);
      const envGroundGeo = new THREE.CircleGeometry(300, 24);
      envGroundGeo.rotateX(-Math.PI / 2);
      const envGround = new THREE.Mesh(envGroundGeo, new THREE.MeshBasicMaterial({ color: '#241c2e' }));
      envGround.position.y = -6;
      envScene.add(envGround);
      envTarget = pmrem.fromScene(envScene, 0.02, 0.1, 1000);
      pmrem.dispose();
      disposeObjectTree(envScene);
    } catch (_) {
      envTarget = null;
    }
    if (!envTarget || destroyed) return;
    bootMark('env-baked');
    envTex = envTarget.texture;
    // Each reflective material gets a new shader program. They are switched over one per
    // task and built before their next frame, so a slow GPU never stalls on all at once.
    const pending = [...envMats];
    const next = () => {
      if (destroyed) return;
      const mat = pending.shift();
      if (!mat) { bootMark('env-applied'); return; }
      mat.envMap = envTex;
      mat.needsUpdate = true;
      precompileObjects(collectObjectsUsing(mat));
      setTimeout(next, 0);
    };
    next();
  }

  // Curved road ribbons rebuilt each frame from the track: asphalt, painted
  // lines, kerbs, grass verges and W-beam guardrails (5 draw calls in total).
  const maxAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 1);
  const asphaltTex = createAsphaltTexture(THREE);
  asphaltTex.anisotropy = maxAniso;
  const grassTex = createGrassTexture(THREE);
  grassTex.repeat.set(9, 1);
  grassTex.anisotropy = maxAniso;
  const lineTex = createLineTexture(THREE);
  const kerbTex = createKerbTexture(THREE);
  kerbTex.anisotropy = maxAniso;
  const railTex = createRailTexture(THREE);

  const roadSurfaceMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: asphaltTex });
  const lineMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: lineTex,
    alphaTest: 0.45,
    emissive: '#3a3226',
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const kerbMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: kerbTex });
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: grassTex });
  // Under the bridges: it mirrors the sky, so no lamp or shade touches it
  const waterTex = createWaterTexture(THREE);
  waterTex.repeat.set(5, 1);
  waterTex.anisotropy = maxAniso;
  const waterMat = new THREE.MeshBasicMaterial({ vertexColors: true, map: waterTex });
  const railMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: railTex,
    emissive: '#2a2630',
    side: THREE.DoubleSide
  });

  const roadGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 1);
  const lineGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 3);
  const kerbGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 2);
  const groundGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 2);
  const railGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 2);
  const waterGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 2);
  setStripNormals(railGeo, 0, RIBBON_STEPS, 0.96, 0.28, 0);
  setStripNormals(railGeo, 1, RIBBON_STEPS, -0.96, 0.28, 0);
  setStripNormals(kerbGeo, 0, RIBBON_STEPS, 0.12, 0.99, 0);
  setStripNormals(kerbGeo, 1, RIBBON_STEPS, -0.12, 0.99, 0);

  const roadMesh = new THREE.Mesh(roadGeo, roadSurfaceMat);
  const lineMesh = new THREE.Mesh(lineGeo, lineMat);
  const kerbMesh = new THREE.Mesh(kerbGeo, kerbMat);
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.visible = false;
  const railMesh = new THREE.Mesh(railGeo, railMat);
  for (const m of [roadMesh, lineMesh, kerbMesh, groundMesh, waterMesh, railMesh]) m.frustumCulled = false;
  scene.add(groundMesh, waterMesh, roadMesh, lineMesh, kerbMesh, railMesh);

  // Guardrail posts and amber reflectors (instanced, one draw call each)
  const POSTS_PER_SIDE = RIBBON_STEPS - 2;
  const postGeo = new THREE.BoxGeometry(0.16, 1.0, 0.2);
  postGeo.translate(0, 0.5, 0);
  const postMat = new THREE.MeshLambertMaterial({ color: '#5a606b' });
  const postInst = new THREE.InstancedMesh(postGeo, postMat, POSTS_PER_SIDE * 2);
  postInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  postInst.frustumCulled = false;
  const reflectorGeo = new THREE.BoxGeometry(0.1, 0.16, 0.06);
  const reflectorMat = new THREE.MeshBasicMaterial({ color: '#ffb02e', toneMapped: false });
  const reflectorInst = new THREE.InstancedMesh(reflectorGeo, reflectorMat, POSTS_PER_SIDE * 2);
  reflectorInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  reflectorInst.frustumCulled = false;
  scene.add(postInst, reflectorInst);

  // Roadside dressing: layered pines, autumn broadleaf trees and boulders.
  const MAX_PINES = 220;
  const MAX_BROADLEAF = 110;
  const MAX_ROCKS = 90;
  const vegMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const rockMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const pineMat = vegMat.clone(); // its own copy, so snow can lie on the pines alone
  const pineInst = new THREE.InstancedMesh(buildPineGeometry(THREE), pineMat, MAX_PINES);
  const leafInst = new THREE.InstancedMesh(buildBroadleafGeometry(THREE), vegMat, MAX_BROADLEAF);
  const rockInst = new THREE.InstancedMesh(buildRockGeometry(THREE), rockMat, MAX_ROCKS);
  const pineTints = ['#ffffff', '#d9e6d2', '#c4d4c0', '#e8efd9'];
  const leafTints = ['#e0602c', '#c9372c', '#e8a33a', '#8f9a3a', '#d4482f', '#f0c04a'];
  const rockTints = ['#8a8090', '#6f6a78', '#9a8c84', '#7b7480'];
  const tintColor = new THREE.Color();
  for (const [inst, max, tints, salt] of [[pineInst, MAX_PINES, pineTints, 11], [leafInst, MAX_BROADLEAF, leafTints, 23], [rockInst, MAX_ROCKS, rockTints, 37]]) {
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    inst.frustumCulled = false;
    for (let i = 0; i < max; i++) {
      inst.setColorAt(i, tintColor.set(tints[Math.floor(ihash(i * salt + 5) * tints.length)]));
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.count = 0;
    scene.add(inst);
  }

  // Spring-damper 4-wheel lateral chassis slip & guardrail restitution solver (zero 1.76 MB WASM stall)
  let chassisPhysicsActive = true;
  let chassisX = 0;
  let chassisVx = 0;

  // Load real binary glTF 2.0 (.glb) assets via GLTFLoader with procedural fallback
  const loader = new GLTFLoader();
  const assetTemplates = {
    ae86: null,
    gt: null,
    pine: null,
    cliff: null,
    arch: null
  };
  let gltfLoaded = false;

  const loadGlb = (url) => new Promise((resolve) => {
    try {
      loader.load(
        url,
        (gltf) => resolve(gltf && gltf.scene ? gltf.scene : null),
        undefined,
        () => resolve(null)
      );
    } catch (_) {
      resolve(null);
    }
  });

  const [ae86Raw, gtRaw, propsRaw] = await Promise.all([
    loadGlb('./assets/ae86-coupe.glb'),
    loadGlb('./assets/gt-proto.glb'),
    loadGlb('./assets/alpine-props.glb')
  ]);
  bootMark('glb');

  if (ae86Raw) {
    assetTemplates.ae86 = normalizeModelToTarget(THREE, ae86Raw, 2.05, 4.35);
    gltfLoaded = true;
  }
  if (gtRaw) {
    assetTemplates.gt = normalizeModelToTarget(THREE, gtRaw, 2.25, 4.6);
    gltfLoaded = true;
  }
  if (propsRaw) {
    gltfLoaded = true;
    propsRaw.traverse((child) => {
      const n = (child.name || '').toLowerCase();
      if (!assetTemplates.pine && (n.includes('pine') || n.includes('tree'))) {
        assetTemplates.pine = normalizeModelToTarget(THREE, child, 4.4, 4.4);
      } else if (!assetTemplates.cliff && (n.includes('cliff') || n.includes('rock') || n.includes('monolith'))) {
        assetTemplates.cliff = normalizeModelToTarget(THREE, child, 11.5, 11.5);
      } else if (!assetTemplates.arch && (n.includes('arch') || n.includes('finish') || n.includes('gantry'))) {
        assetTemplates.arch = normalizeModelToTarget(THREE, child, ROAD_HALF_WIDTH * 2 + 2.8, 2.2);
      }
    });
    if (!assetTemplates.pine && propsRaw.children.length >= 1) {
      assetTemplates.pine = normalizeModelToTarget(THREE, propsRaw.children[0], 4.4, 4.4);
    }
    if (!assetTemplates.cliff && propsRaw.children.length >= 2) {
      assetTemplates.cliff = normalizeModelToTarget(THREE, propsRaw.children[1], 11.5, 11.5);
    }
    if (!assetTemplates.arch && propsRaw.children.length >= 3) {
      assetTemplates.arch = normalizeModelToTarget(THREE, propsRaw.children[2], ROAD_HALF_WIDTH * 2 + 2.8, 2.2);
    }
  }

  // Shared car kit: geometry per body type, a few shared materials and soft sprites.
  const carGeoCache = {};
  const getCarGeo = (type) => {
    if (!carGeoCache[type]) {
      const set = buildCarGeometrySet(THREE, type);
      set.glowGeo = buildGlowQuads(THREE, set.glowSpots, 1.05, 0.62);
      carGeoCache[type] = set;
    }
    return carGeoCache[type];
  };
  const glowTex = makeRadialTexture(THREE, [
    [0, 'rgba(255,255,255,1)'], [0.22, 'rgba(255,255,255,0.6)'], [0.55, 'rgba(255,255,255,0.16)'], [1, 'rgba(255,255,255,0)']
  ], 64);
  const shadowTex = makeRadialTexture(THREE, [
    [0, 'rgba(0,0,0,0.92)'], [0.5, 'rgba(0,0,0,0.62)'], [0.78, 'rgba(0,0,0,0.22)'], [1, 'rgba(0,0,0,0)']
  ], 64);
  const carDetailMat = withEnv(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.4, envMapIntensity: 0.6 }));
  // Tinted glass, not a mirror: from the chase camera a fully metallic window reflected
  // only the dark sky behind the car and read as a black hole in the bodywork.
  const carGlassMat = withEnv(new THREE.MeshStandardMaterial({ color: '#33465f', emissive: '#1a2434', roughness: 0.12, metalness: 0.45, envMapIntensity: 1.5 }));
  const carLampMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const trafficTrimMat = withEnv(new THREE.MeshStandardMaterial({ color: '#151922', roughness: 0.45, metalness: 0.45 }));
  const carShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI / 2);

  function makeCarVisual(type, paintMat, accentMat, glowHex) {
    const set = getCarGeo(type);
    const group = new THREE.Group();
    const shadow = new THREE.Mesh(shadowGeo, carShadowMat);
    shadow.scale.set(set.preset.w + 1.1, 1, set.preset.hl * 2 + 1.4);
    shadow.position.y = 0.03;
    shadow.renderOrder = 1;
    group.add(
      shadow,
      new THREE.Mesh(set.paint, paintMat),
      new THREE.Mesh(set.accent, accentMat),
      new THREE.Mesh(set.detail, carDetailMat),
      new THREE.Mesh(set.glass, carGlassMat),
      new THREE.Mesh(set.lights, carLampMat)
    );
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: glowHex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    const glow = new THREE.Mesh(set.glowGeo, glowMat);
    glow.renderOrder = 3;
    group.add(glow);
    return { group, glowMat, preset: set.preset };
  }

  // Player Car Assembly
  const playerRoot = new THREE.Group();
  scene.add(playerRoot);

  const playerBodyContainer = new THREE.Group();
  playerRoot.add(playerBodyContainer);

  let currentCarKey = '';
  let playerModelMesh = null;
  let playerPaintMat = null;
  let playerAccentMat = null;
  let playerGlowMat = null;
  let playerPreset = CAR_PRESETS.coupe;

  function ensurePlayerCarModel(carId, carColor, accentColor) {
    const key = `${carId}:${carColor}:${accentColor}`;
    if (key === currentCarKey && playerModelMesh) return;
    currentCarKey = key;
    if (playerModelMesh) {
      playerBodyContainer.remove(playerModelMesh);
      // Geometry is shared with traffic; only this car's own materials go.
      for (const m of [playerPaintMat, playerAccentMat, playerGlowMat]) {
        try { if (m) m.dispose(); } catch (_) {}
      }
      playerModelMesh = null;
    }
    playerPaintMat = withEnv(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(carColor || '#f8f9fa'),
      metalness: 0.45,
      roughness: 0.3,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.1
    }));
    playerAccentMat = withEnv(new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentColor || '#ff007f'),
      metalness: 0.35,
      roughness: 0.32
    }));
    const visual = makeCarVisual(carTypeFor(carId), playerPaintMat, playerAccentMat, '#ff2238');
    playerModelMesh = visual.group;
    playerGlowMat = visual.glowMat;
    playerPreset = visual.preset;
    playerBodyContainer.add(playerModelMesh);
  }
  ensurePlayerCarModel('retro', '#f8f9fa', '#ff007f');

  // Headlight pools on the road: soft additive gradients, one draw call.
  const beamTex = (() => {
    const cvs = document.createElement('canvas');
    cvs.width = 64;
    cvs.height = 128;
    const c2 = cvs.getContext('2d');
    if (c2) {
      const along = c2.createLinearGradient(0, 128, 0, 0);
      along.addColorStop(0, 'rgba(255,255,255,0.95)');
      along.addColorStop(0.35, 'rgba(255,255,255,0.55)');
      along.addColorStop(1, 'rgba(255,255,255,0)');
      c2.fillStyle = along;
      c2.fillRect(0, 0, 64, 128);
      c2.globalCompositeOperation = 'destination-in';
      const across = c2.createLinearGradient(0, 0, 64, 0);
      across.addColorStop(0, 'rgba(0,0,0,0)');
      across.addColorStop(0.5, 'rgba(0,0,0,1)');
      across.addColorStop(1, 'rgba(0,0,0,0)');
      c2.fillStyle = across;
      c2.fillRect(0, 0, 64, 128);
    }
    const t = new THREE.CanvasTexture(cvs);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const headlightBeamMat = new THREE.MeshBasicMaterial({
    color: '#ffe9b8',
    map: beamTex,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const beamGeo = new THREE.PlaneGeometry(3.4, 15.5);
  beamGeo.rotateX(-Math.PI / 2);
  const leftHeadlight = new THREE.Mesh(beamGeo, headlightBeamMat);
  leftHeadlight.position.set(-0.72, 0.1, -9.6);
  leftHeadlight.rotation.y = 0.05;
  const rightHeadlight = new THREE.Mesh(beamGeo, headlightBeamMat);
  rightHeadlight.position.set(0.72, 0.1, -9.6);
  rightHeadlight.rotation.y = -0.05;
  leftHeadlight.renderOrder = 2;
  rightHeadlight.renderOrder = 2;
  playerBodyContainer.add(leftHeadlight, rightHeadlight);

  // Tail light streaks (shown at speed, while drifting and on nitro)
  const trailMat = new THREE.MeshBasicMaterial({
    color: '#ff1e42',
    map: beamTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const trailGeo = new THREE.PlaneGeometry(0.34, 3.6);
  trailGeo.rotateX(Math.PI / 2);
  const leftTailTrail = new THREE.Mesh(trailGeo, trailMat);
  leftTailTrail.position.set(-0.6, 0.6, 4.0);
  const rightTailTrail = new THREE.Mesh(trailGeo, trailMat);
  rightTailTrail.position.set(0.6, 0.6, 4.0);
  playerBodyContainer.add(leftTailTrail, rightTailTrail);

  // 3-Tier Nitro Flames: a hot core inside a softer outer cone
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: '#fff7e0',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const flameGeo = new THREE.ConeGeometry(0.2, 1.9, 10, 1, true);
  flameGeo.rotateX(Math.PI / 2);
  const flameCoreGeo = new THREE.ConeGeometry(0.09, 1.0, 8, 1, true);
  flameCoreGeo.rotateX(Math.PI / 2);
  flameCoreGeo.translate(0, 0, -0.42);
  const leftFlame = new THREE.Mesh(flameGeo, flameMat);
  leftFlame.add(new THREE.Mesh(flameCoreGeo, flameCoreMat));
  leftFlame.position.set(-0.4, 0.36, 3.15);
  const rightFlame = new THREE.Mesh(flameGeo, flameMat);
  rightFlame.add(new THREE.Mesh(flameCoreGeo, flameCoreMat));
  rightFlame.position.set(0.4, 0.36, 3.15);
  leftFlame.visible = false;
  rightFlame.visible = false;
  playerBodyContainer.add(leftFlame, rightFlame);

  // Translucent Cyan 3D Rival Ghost Car
  const ghostRoot = new THREE.Group();
  const ghostSet = getCarGeo('coupe');
  const ghostCarVisual = new THREE.Group();
  ghostCarVisual.add(
    new THREE.Mesh(ghostSet.paint, carDetailMat),
    new THREE.Mesh(ghostSet.glass, carDetailMat),
    new THREE.Mesh(ghostSet.detail, carDetailMat)
  );
  makeGhostMaterialize(THREE, ghostCarVisual);
  ghostRoot.add(ghostCarVisual);

  const ghostAura = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.55, 24),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  ghostAura.rotation.x = -Math.PI / 2;
  ghostAura.position.y = 0.08;
  ghostRoot.add(ghostAura);
  ghostRoot.visible = false;
  scene.add(ghostRoot);

  // Pooled 3D Traffic: a mix of coupes, vans, GTs and wedges in road-car colours
  const trafficPool = [];
  const trafficColorPalette = ['#d9a441', '#3b82c4', '#c2413b', '#2f8f5b', '#7c4dbd', '#e5e7eb', '#1f2937', '#e07a2f'];
  const trafficTypes = ['coupe', 'van', 'gt', 'coupe', 'wedge', 'van', 'coupe'];
  for (let i = 0; i < MAX_TRAFFIC_POOL; i++) {
    const paint = withEnv(new THREE.MeshStandardMaterial({
      color: new THREE.Color(trafficColorPalette[(i * 3) % trafficColorPalette.length]),
      metalness: 0.4,
      roughness: 0.36
    }));
    const visual = makeCarVisual(trafficTypes[i % trafficTypes.length], paint, trafficTrimMat, '#ff1a2e');
    visual.group.visible = false;
    scene.add(visual.group);
    trafficPool.push({ group: visual.group, brakeMat: visual.glowMat });
  }
  // The driver to beat on this stage: a sports car in their own color with a gold arrow over it
  const rivalPaint = withEnv(new THREE.MeshStandardMaterial({ color: '#f4efe2', metalness: 0.45, roughness: 0.3 }));
  const rivalVisual = makeCarVisual('gt', rivalPaint, trafficTrimMat, '#ff1a2e');
  const rivalArrow = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.8, 4), new THREE.MeshBasicMaterial({ color: '#ffc43d', fog: false, toneMapped: false }));
  rivalArrow.rotation.x = Math.PI;
  rivalVisual.group.add(rivalArrow);
  rivalVisual.group.visible = false;
  scene.add(rivalVisual.group);

  // Finish Gantry Arch
  const finishArch = assetTemplates.arch ? assetTemplates.arch.clone(true) : createProceduralArch(THREE);
  finishArch.visible = false;
  scene.add(finishArch);

  // The tunnel: one closed tube that follows the road, under a grassy hill, with a stone mouth.
  // Its light is painted into the walls, so nothing flickers past however fast the car goes.
  const TUBE = ROAD_HALF_WIDTH + 1.7;
  const TUBE_RING = [[-TUBE, -0.1], [-TUBE, 2.1], [-TUBE, 2.4], [-TUBE, 5.0], [-TUBE + 2.7, 7.5],
    [TUBE - 2.7, 7.5], [TUBE, 5.0], [TUBE, 2.4], [TUBE, 2.1], [TUBE, -0.1]];
  const TUBE_STRIPS = [
    [[0.2, 0.125, 0.062], [0.4, 0.27, 0.14]], [[0.8, 0.6, 0.32], [0.8, 0.6, 0.32]],
    [[0.36, 0.23, 0.11], [0.3, 0.185, 0.085]], [[0.3, 0.185, 0.085], [0.085, 0.055, 0.035]],
    [[0.07, 0.046, 0.032], [0.07, 0.046, 0.032]], [[0.085, 0.055, 0.035], [0.3, 0.185, 0.085]],
    [[0.3, 0.185, 0.085], [0.36, 0.23, 0.11]], [[0.8, 0.6, 0.32], [0.8, 0.6, 0.32]],
    [[0.4, 0.27, 0.14], [0.2, 0.125, 0.062]]
  ];
  const HILL_FOOT = 27;
  const HILL_RING = [[-HILL_FOOT, -1.2], [-TUBE - 4, 8.4], [-TUBE + 1, 10.6], [TUBE - 1, 10.6], [TUBE + 4, 8.4], [HILL_FOOT, -1.2]];
  const HILL_SHADE = [0.62, 0.95, 1.15, 1.15, 0.95, 0.62];
  const tubeGeo = createRibbonGeometry(THREE, RIBBON_STEPS, TUBE_STRIPS.length);
  const hillGeo = createRibbonGeometry(THREE, RIBBON_STEPS, HILL_RING.length - 1);
  setStripNormals(hillGeo, 0, RIBBON_STEPS, -0.55, 0.83, 0);
  setStripNormals(hillGeo, 1, RIBBON_STEPS, -0.35, 0.94, 0);
  setStripNormals(hillGeo, 3, RIBBON_STEPS, 0.35, 0.94, 0);
  setStripNormals(hillGeo, 4, RIBBON_STEPS, 0.55, 0.83, 0);
  const tubeMesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  const hillMesh = new THREE.Mesh(hillGeo, groundMat);
  const sodiumLightMat = new THREE.MeshBasicMaterial({ color: '#ffd487', toneMapped: false });
  const lampInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.12, 2.1), sodiumLightMat, RIBBON_STEPS * 2);
  lampInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lampInst.count = 0;
  // Where the road goes on past what is drawn, the tube ends in the dark and not in the sky
  const tubeEnd = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(TUBE_RING.map(([x, y]) => new THREE.Vector2(x, y)))),
    new THREE.MeshBasicMaterial({ color: '#2b1c10', side: THREE.DoubleSide, fog: false }));
  tubeEnd.visible = false;
  for (const m of [tubeMesh, hillMesh, lampInst, tubeEnd]) { m.frustumCulled = false; scene.add(m); }

  const mouth = new THREE.Group();
  {
    const face = new THREE.Shape();
    face.moveTo(-HILL_FOOT - 1, -2.4);
    face.lineTo(-TUBE - 4.6, 9);
    face.lineTo(-TUBE + 0.6, 11.6);
    face.lineTo(TUBE - 0.6, 11.6);
    face.lineTo(TUBE + 4.6, 9);
    face.lineTo(HILL_FOOT + 1, -2.4);
    face.lineTo(TUBE, -2.4);
    for (let k = TUBE_RING.length - 1; k >= 0; k--) face.lineTo(TUBE_RING[k][0], TUBE_RING[k][1]);
    face.lineTo(-TUBE, -2.4);
    const wall = new THREE.ExtrudeGeometry(face, { depth: 1.1, bevelEnabled: false });
    const stone = [0.42, 0.4, 0.4], pale = [0.72, 0.69, 0.66], dark = [0.26, 0.25, 0.27];
    const parts = [{ geo: wall, color: stone }];
    // Pale stones around the opening and a coping along the top
    const ring = TUBE_RING.map(([x, y]) => [x, Math.max(0, y)]).filter((q, k) => k !== 1 && k !== 2 && k !== 7 && k !== 8);
    for (let k = 0; k < ring.length - 1; k++) {
      const [ax, ay] = ring[k], [bx, by] = ring[k + 1];
      const len = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(len / 1.5));
      const ang = Math.atan2(by - ay, bx - ax), ox = -Math.sin(ang) * 0.42, oy = Math.cos(ang) * 0.42;
      for (let j = 0; j < n; j++) {
        const f = (j + 0.5) / n;
        parts.push({ geo: boxAt(THREE, len / n - 0.08, 0.95, 0.5, 0, 0, 0, 0, 0, ang).translate(ax + (bx - ax) * f + ox, ay + (by - ay) * f + oy, 1.25), color: j % 2 ? pale : [0.6, 0.57, 0.55] });
      }
    }
    parts.push({ geo: boxAt(THREE, TUBE * 2 - 0.6, 0.6, 2, 0, 11.7, 0.6), color: pale });
    for (const s of [-1, 1]) {
      parts.push({ geo: boxAt(THREE, 5.9, 0.6, 2, s * (TUBE + 2), 10.4, 0.6, 0, 0, -s * 0.464), color: pale });
      parts.push({ geo: boxAt(THREE, 0.9, 12, 0.7, s * (TUBE + 4.4), 3.4, 1.2), color: dark });
    }
    // The name board, and the yellow and black warning stripes a driver looks for
    parts.push({ geo: boxAt(THREE, 6.4, 1.3, 0.3, 0, 9.85, 1.3), color: [0.03, 0.16, 0.12] });
    parts.push({ geo: boxAt(THREE, 5.2, 0.16, 0.1, 0, 10.05, 1.5), color: [0.85, 0.85, 0.8] });
    parts.push({ geo: boxAt(THREE, 3.4, 0.16, 0.1, 0, 9.65, 1.5), color: [0.85, 0.85, 0.8] });
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        parts.push({ geo: boxAt(THREE, 0.7, 0.42, 0.2, s * (TUBE - 0.2), 1.1 + k * 0.42, 1.6), color: k % 2 ? [0.02, 0.02, 0.025] : [1, 0.62, 0.03] });
      }
    }
    mouth.add(new THREE.Mesh(mergeColoredParts(THREE, parts), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }
  mouth.visible = false;
  scene.add(mouth);

  // Only the steps that lie in the tunnel are drawn
  const tubeIndexAll = Array.from(tubeGeo.index.array);
  const hillIndexAll = Array.from(hillGeo.index.array);
  let tunnelKey = '';
  const inTunnel = new Uint8Array(RIBBON_STEPS + 1);
  function cutTo(on, geo, all, strips) {
    const out = geo.index.array;
    let n = 0;
    for (let st = 0; st < strips; st++) {
      for (let i = 0; i < RIBBON_STEPS; i++) {
        if (!on[i] || !on[i + 1]) continue;
        const o = (st * RIBBON_STEPS + i) * 6;
        for (let k = 0; k < 6; k++) out[n++] = all[o + k];
      }
    }
    geo.index.needsUpdate = true;
    geo.setDrawRange(0, n);
  }
  const tubeFog = new THREE.Color();
  const sodiumGlow = new THREE.Color('#ffb866');
  let inside = 0; // 0 in the open, 1 under the lamps

  // The bridge: red towers, two cables that swing from one to the next, a hanger at every post,
  // and water far below. Arrows are painted on the road where it gives a push.
  const DECK = ROAD_HALF_WIDTH + 1.75;
  const bridgePool = [];
  const steelMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  {
    const red = linearRgb(THREE, '#d2452c'), deep = linearRgb(THREE, '#9c2f22'), stone = [0.36, 0.35, 0.37];
    const parts = [];
    for (const s of [-1, 1]) {
      parts.push({ geo: boxAt(THREE, 1.0, 17.2, 1.3, s * (DECK + 0.35), 7.4, 0), color: red });
      parts.push({ geo: boxAt(THREE, 1.4, 0.5, 1.7, s * (DECK + 0.35), 16.1, 0), color: deep });
      parts.push({ geo: boxAt(THREE, 2.6, 9, 3.4, s * (DECK + 0.35), -5.6, 0), color: stone });
      for (const y of [10.4, 14.4]) parts.push({ geo: boxAt(THREE, 3.2, 0.4, 0.7, s * (DECK - 1.2), y - 0.9, 0, 0, 0, s * 0.62), color: deep });
    }
    parts.push({ geo: boxAt(THREE, DECK * 2 + 0.2, 0.8, 0.95, 0, 10.4, 0), color: red });
    parts.push({ geo: boxAt(THREE, DECK * 2 + 0.2, 0.8, 0.95, 0, 14.4, 0), color: red });
    const towerGeo = mergeColoredParts(THREE, parts);
    const beaconGeo = mergeColoredParts(THREE, [-1, 1].map((s) => ({ geo: boxAt(THREE, 0.45, 0.45, 0.45, s * (DECK + 0.35), 16.6, 0) })));
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff5a4a', toneMapped: false });
    for (let i = 0; i < MAX_BRIDGE_TOWERS; i++) {
      const bg = new THREE.Group();
      bg.add(new THREE.Mesh(towerGeo, steelMat), new THREE.Mesh(beaconGeo, beaconMat));
      bg.visible = false;
      scene.add(bg);
      bridgePool.push(bg);
    }
  }
  const cableGeo = createRibbonGeometry(THREE, RIBBON_STEPS, 6);
  for (const [s, nx, ny] of [[0, 1, 0], [1, -1, 0], [2, 0, 1], [3, 0, 1], [4, -1, 0], [5, 1, 0]]) setStripNormals(cableGeo, s, RIBBON_STEPS, nx, ny, 0);
  const cableMesh = new THREE.Mesh(cableGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const hangerInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 1, 0.09).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#c8503a' }), RIBBON_STEPS * 2);
  const arrowGeo = mergeColoredParts(THREE, [-1, 1].map((s) => ({ geo: boxAt(THREE, 4.2, 0.02, 0.62, s * 1.72, 0.055, 0, 0, -s * 0.62) })));
  const arrowInst = new THREE.InstancedMesh(arrowGeo, new THREE.MeshBasicMaterial({ color: '#3fa9d8' }), RIBBON_STEPS);
  for (const m of [cableMesh, hangerInst, arrowInst]) { m.frustumCulled = false; scene.add(m); }
  for (const m of [hangerInst, arrowInst]) { m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  const cableIndexAll = Array.from(cableGeo.index.array);
  const onBridge = new Uint8Array(RIBBON_STEPS + 1);
  let bridgeKey = '';
  let bridgeStart = 0; // the first road step of the bridge in view
  const steelRed = linearRgb(THREE, '#d2452c');
  const deckGrey = [0.2, 0.2, 0.22];
  const cableHeight = (rel) => {
    const d = Math.abs(((rel % BRIDGE_SPAN) + BRIDGE_SPAN) % BRIDGE_SPAN - BRIDGE_SPAN / 2);
    const k = 1 - d / (BRIDGE_SPAN / 2);
    return 1.6 + 14.2 * k * k;
  };

  // Billboard particles: soft tyre smoke (normal blend) and hot sparks (additive).
  // Each system is one THREE.Points draw call with per-point size, alpha and colour.
  const smokeTex = (() => {
    const cvs = document.createElement('canvas');
    cvs.width = 64;
    cvs.height = 64;
    const c2 = cvs.getContext('2d');
    if (c2) {
      let seed = 99;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let k = 0; k < 9; k++) {
        const r = 12 + rand() * 12;
        const x = 32 + (rand() - 0.5) * 22;
        const y = 32 + (rand() - 0.5) * 22;
        const g = c2.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.42)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c2.fillStyle = g;
        c2.fillRect(0, 0, 64, 64);
      }
    }
    const t = new THREE.CanvasTexture(cvs);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();

  function makePointCloud(max, tex, additive) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(max * 3);
    const col = new Float32Array(max * 3);
    const size = new Float32Array(max);
    const alpha = new Float32Array(max);
    for (let i = 0; i < max; i++) pos[i * 3 + 1] = -500;
    const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
    const colAttr = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
    const sizeAttr = new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage);
    const alphaAttr = new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('aColor', colAttr);
    geo.setAttribute('aSize', sizeAttr);
    geo.setAttribute('aAlpha', alphaAttr);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: tex }, uScale: { value: 400 } },
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        attribute vec3 aColor;
        uniform float uScale;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vAlpha = aAlpha;
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(512.0, aSize * uScale / max(0.2, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          float a = t.a * vAlpha;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vColor * t.rgb, a);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 4;
    const state = Array.from({ length: max }, () => ({
      on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, decay: 1, size0: 1, size1: 1, peak: 1, r: 1, g: 1, b: 1, grav: 0
    }));
    return { points, mat, pos, col, size, alpha, posAttr, colAttr, sizeAttr, alphaAttr, state, max, cursor: 0, live: 0 };
  }
  const SMOKE_MAX = 150;
  const SPARK_MAX = 64;
  const smokeFx = makePointCloud(SMOKE_MAX, smokeTex, false);
  const sparkFx = makePointCloud(SPARK_MAX, glowTex, true);
  scene.add(smokeFx.points, sparkFx.points);

  const smokeCool = new THREE.Color('#d9d2dc');
  const smokeWarm = new THREE.Color('#ffd3a6');
  const sparkCol = new THREE.Color('#ffc861');

  function emitFx(fx, x, y, z, vx, vy, vz, color, life, size0, size1, peak, grav) {
    const p = fx.state[fx.cursor];
    fx.cursor = (fx.cursor + 1) % fx.max;
    if (!p.on) fx.live++;
    p.on = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = 1;
    p.decay = 1 / Math.max(0.05, life);
    p.size0 = size0;
    p.size1 = size1;
    p.peak = peak;
    p.r = color.r; p.g = color.g; p.b = color.b;
    p.grav = grav;
  }

  function stepFx(fx, dt, drag) {
    if (fx.live <= 0) return;
    const damp = Math.pow(drag, dt * 60);
    for (let i = 0; i < fx.max; i++) {
      const p = fx.state[i];
      if (!p.on) continue;
      p.life -= dt * p.decay;
      if (p.life <= 0) {
        p.on = false;
        fx.live--;
        fx.alpha[i] = 0;
        fx.pos[i * 3 + 1] = -500;
        continue;
      }
      p.vx *= damp;
      p.vz *= damp;
      p.vy = p.vy * damp + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.05 && p.grav < 0) { p.y = 0.05; p.vy *= -0.35; }
      const age = 1 - p.life;
      fx.pos[i * 3] = p.x;
      fx.pos[i * 3 + 1] = p.y;
      fx.pos[i * 3 + 2] = p.z;
      fx.size[i] = p.size0 + (p.size1 - p.size0) * Math.sqrt(age);
      fx.alpha[i] = p.peak * Math.min(1, age * 7) * p.life;
      fx.col[i * 3] = p.r;
      fx.col[i * 3 + 1] = p.g;
      fx.col[i * 3 + 2] = p.b;
    }
    fx.posAttr.needsUpdate = true;
    fx.colAttr.needsUpdate = true;
    fx.sizeAttr.needsUpdate = true;
    fx.alphaAttr.needsUpdate = true;
  }

  // Skid marks: a ring of dark road decals laid from the rear wheels while
  // drifting, stored in track distance so they stay glued to the asphalt.
  const SKID_MAX = 48;
  const skidGeo = new THREE.PlaneGeometry(1, 1);
  skidGeo.rotateX(-Math.PI / 2);
  const skidMat = new THREE.MeshBasicMaterial({
    color: '#08070b',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3
  });
  const skidInst = new THREE.InstancedMesh(skidGeo, skidMat, SKID_MAX);
  skidInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  skidInst.frustumCulled = false;
  skidInst.count = 0;
  skidInst.renderOrder = 1;
  scene.add(skidInst);
  // Headlight pool on the road ahead, lit once the sun is down
  const headGeo = new THREE.PlaneGeometry(9.5, 19);
  headGeo.rotateX(-Math.PI / 2);
  headGeo.translate(0, 0, -12.2);
  const headMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: '#ffe9bf', transparent: true, opacity: 0, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
  });
  const headPool = new THREE.Mesh(headGeo, headMat);
  headPool.renderOrder = 2;
  headPool.visible = false;
  scene.add(headPool);
  const skids = Array.from({ length: SKID_MAX }, () => ({ on: false, p0: 0, p1: 0, x0: 0, x1: 0 }));
  let skidCursor = 0;
  const lastWheel = [{ ok: false, pos: 0, x: 0 }, { ok: false, pos: 0, x: 0 }];

  // Spline scratch arrays
  const splineX = new Float32Array(RIBBON_STEPS + 1);
  const splineY = new Float32Array(RIBBON_STEPS + 1);
  const splineZ = new Float32Array(RIBBON_STEPS + 1);
  const splineYaw = new Float32Array(RIBBON_STEPS + 1);
  const sampled = { x: 0, y: 0, z: 0, yaw: 0 };

  function sampleSpline(stepFloat) {
    const sf = Math.max(0, Math.min(RIBBON_STEPS - 0.001, stepFloat));
    const i = Math.floor(sf);
    const f = sf - i;
    sampled.x = splineX[i] + (splineX[i + 1] - splineX[i]) * f;
    sampled.y = splineY[i] + (splineY[i + 1] - splineY[i]) * f;
    sampled.z = splineZ[i] + (splineZ[i + 1] - splineZ[i]) * f;
    sampled.yaw = splineYaw[i];
    return sampled;
  }

  function writeStrip(geo, strip, stepIdx, lx, ly, lz, rx, ry, rz, lr, lg, lb, rr, rg, rb, vCoord) {
    const k = strip * (RIBBON_STEPS + 1) + stepIdx;
    const pos = geo.attributes.position.array;
    const col = geo.attributes.color.array;
    const i0 = k * 6;
    pos[i0] = lx;     pos[i0 + 1] = ly; pos[i0 + 2] = lz;
    pos[i0 + 3] = rx; pos[i0 + 4] = ry; pos[i0 + 5] = rz;
    col[i0] = lr;     col[i0 + 1] = lg; col[i0 + 2] = lb;
    col[i0 + 3] = rr; col[i0 + 4] = rg; col[i0 + 5] = rb;
    const uv = geo.attributes.uv.array;
    const u0 = k * 4;
    uv[u0] = 0; uv[u0 + 1] = vCoord;
    uv[u0 + 2] = 1; uv[u0 + 3] = vCoord;
  }

  const dummyObj = new THREE.Object3D();
  const pineTintCols = pineTints.map((h) => new THREE.Color(h));
  const leafTintCols = leafTints.map((h) => new THREE.Color(h));
  const rockTintCols = rockTints.map((h) => new THREE.Color(h));

  // The look of the current stage, sent by the game: only touched when it changes
  let lookKey = '';
  let baseSun = sunLight.intensity, baseRim = rimLight.intensity, baseHead = 0;
  const baseHemi = hemiLight.color.clone();
  let broad = 0;
  const verge = new THREE.Color('#899365');
  const outer = new THREE.Color('#4b6c55');
  const water = new THREE.Color('#35506e');
  const farWater = new THREE.Color('#8a8fa8');
  const deepWater = new THREE.Color('#1d4a63');
  const pineMul = new THREE.Color(1, 1, 1);
  const rockMul = new THREE.Color(1, 1, 1);
  function applyLook(state) {
    const g = state.look;
    if (!g || state.lookKey === lookKey) return;
    lookKey = state.lookKey;
    broad = state.broad || 0;
    const u = skyDome.material.uniforms;
    u.uTopColor.value.set(g.top);
    u.uMidColor.value.set(g.mid);
    u.uWarmColor.value.set(g.warm);
    u.uHorizonColor.value.set(g.horizon);
    u.uHazeColor.value.set(g.haze);
    u.uGlowTint.value.fromArray(g.glowT);
    u.uCloudTint.value.fromArray(g.cloudT);
    u.uCore.value = g.core;
    u.uStars.value = state.lookKey === '0>0:1' ? 0 : state.stars || 0;
    u.uAurora.value = state.aurora || 0;
    scene.fog.color.set(g.fog);
    scene.fog.density = g.fogD;
    scene.background.set(g.fog);
    baseHemi.set(g.hemiSky);
    farWater.set(g.horizon);
    water.set(g.fog).lerp(deepWater, 0.7);
    farWater.lerp(water, 0.35).multiplyScalar(1.25);
    water.multiplyScalar(1.25);
    hemiLight.groundColor.set(g.hemiGround);
    hemiLight.intensity = g.hemiI;
    sunLight.color.set(g.sun);
    baseSun = g.sunI;
    rimLight.color.set(g.rim);
    baseRim = g.rimI;
    [farRidge, midRidge, nearRidge].forEach((ring, i) => ring.userData.paint(...g.ridges[i]));
    valleyFloor.material.color.set(g.valley);
    pineMat.emissive.set(g.pineGlow);
    pineMul.set(g.pine);
    rockMul.set(g.rock);
    verge.set(g.verge);
    outer.set(g.outer);
    pineTints.forEach((h, i) => pineTintCols[i].set(h).multiply(pineMul));
    rockTints.forEach((h, i) => rockTintCols[i].set(h).multiply(rockMul));
    g.leaves.forEach((h, i) => leafTintCols[i].set(h));
    baseHead = (state.night || 0) * 0.5;
  }

  function placeInstance(inst, idx, x, y, z, rotY, sx, sy, sz, tiltZ) {
    dummyObj.position.set(x, y, z);
    dummyObj.rotation.set(0, rotY, tiltZ);
    dummyObj.scale.set(sx, sy, sz);
    dummyObj.updateMatrix();
    inst.setMatrixAt(idx, dummyObj.matrix);
  }

  function drawTunnel(baseSegIdx, numSegments, segments, dt) {
    const here = segments[baseSegIdx];
    inside += ((here && here.tunnel ? 1 : 0) - inside) * (1 - Math.exp(-dt * 6));
    if (inside < 0.002) inside = 0;
    const key = inTunnel.join('');
    if (key !== tunnelKey) {
      tunnelKey = key;
      cutTo(inTunnel, tubeGeo, tubeIndexAll, TUBE_STRIPS.length);
      cutTo(inTunnel, hillGeo, hillIndexAll, HILL_RING.length - 1);
    }
    const any = key.includes('1');
    tubeMesh.visible = hillMesh.visible = any;
    // Eyes and lights: the evening stays outside, the lamps take over
    sunLight.intensity = baseSun * (1 - inside * 0.6);
    rimLight.intensity = baseRim * (1 - inside * 0.5);
    hemiLight.color.copy(baseHemi).lerp(sodiumGlow, inside * 0.7);
    headMat.opacity = Math.max(baseHead, inside * 0.3);
    headPool.visible = headMat.opacity > 0.05;
    let first = -1;
    for (let i = 1; i <= RIBBON_STEPS && first < 0; i++) if (inTunnel[i] && !inTunnel[i - 1]) first = i;
    mouth.visible = first > 0;
    if (first > 0) {
      mouth.position.set(splineX[first], splineY[first], splineZ[first]);
      mouth.rotation.y = splineYaw[first];
    }
    tubeEnd.visible = !!inTunnel[RIBBON_STEPS];
    tubeEnd.position.set(splineX[RIBBON_STEPS], splineY[RIBBON_STEPS], splineZ[RIBBON_STEPS]);
    if (!any) return;
    const open = (i) => { const s = segments[((baseSegIdx + i - 4) % numSegments + numSegments) % numSegments]; return !(s && s.tunnel); };
    tubeFog.copy(scene.fog.color);
    const thick = scene.fog.density * (1 - inside * 0.7);
    for (let i = 0; i <= RIBBON_STEPS; i++) {
      if (!inTunnel[i]) continue;
      const x = splineX[i], y = splineY[i], z = splineZ[i];
      // Daylight reaches a few steps in from either end
      let day = 0;
      for (let k = 1; k <= 7 && !day; k++) if (open(i - k) || open(i + k)) day = Math.exp(-(k - 1) * 0.55) * 0.4;
      const depth = Math.max(0, camZ - z) * thick;
      const haze = 1 - Math.exp(-depth * depth);
      const lamp = ((baseSegIdx + i - 4) % numSegments + numSegments) % numSegments % 3 === 0 ? 0.8 : 0.74;
      const paint = lamp * (1 - haze), air = day * (1 - haze) + haze;
      const airR = tubeFog.r * air, airG = tubeFog.g * air, airB = tubeFog.b * air;
      for (let s = 0; s < TUBE_STRIPS.length; s++) {
        const a = TUBE_RING[s], b = TUBE_RING[s + 1], ca = TUBE_STRIPS[s][0], cb = TUBE_STRIPS[s][1];
        writeStrip(tubeGeo, s, i, x + a[0], y + a[1], z, x + b[0], y + b[1], z,
          ca[0] * paint + airR, ca[1] * paint + airG, ca[2] * paint + airB,
          cb[0] * paint + airR, cb[1] * paint + airG, cb[2] * paint + airB, 0);
      }
      const v = (baseSegIdx + i - 4) * 0.27;
      for (let s = 0; s < HILL_RING.length - 1; s++) {
        const a = HILL_RING[s], b = HILL_RING[s + 1], sa = HILL_SHADE[s], sb = HILL_SHADE[s + 1];
        writeStrip(hillGeo, s, i, x + a[0], y + a[1], z, x + b[0], y + b[1], z,
          verge.r * sa, verge.g * sa, verge.b * sa, verge.r * sb, verge.g * sb, verge.b * sb, v);
      }
    }
    for (const g of [tubeGeo, hillGeo]) {
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
      g.attributes.uv.needsUpdate = true;
    }
  }
  let destroyed = false;
  let lastGuardrailImpulse = 0;
  let elapsed = 0;
  let camX = 0;
  let camY = 4;
  let camZ = 7.8;
  let lookX = 0;
  let lookY = 1.4;
  let camReady = false;
  let bodyYaw = 0;
  let bodyRoll = 0;
  let bodyRollVel = 0;
  let bodyPitch = 0;
  let bodyPitchVel = 0;

  const updatePointScale = () => {
    const hPx = renderer.domElement.height || 720;
    const s = (hPx * 0.5) / Math.tan((camera.fov * Math.PI / 180) * 0.5);
    smokeFx.mat.uniforms.uScale.value = s;
    sparkFx.mat.uniforms.uScale.value = s;
  };

  const onResize = () => {
    if (destroyed) return;
    const w = Math.max(1, window.innerWidth || 1280);
    const h = Math.max(1, window.innerHeight || 720);
    applyPixelRatio();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    updatePointScale();
  };
  window.addEventListener('resize', onResize, { passive: true });

  function syncState(state) {
    if (destroyed || !state) return;

    applyLook(state);
    const dt = Math.max(0.001, Math.min(state.dt || 0.016, 0.05));
    elapsed += dt;
    const segments = state.segments || [];
    const numSegments = segments.length || 1;
    const segLen = state.segmentLength || 200;
    const totalTrackLen = numSegments * segLen;
    const rawPos = state.position || 0;
    const modPos = (rawPos % totalTrackLen + totalTrackLen) % totalTrackLen;
    const baseSegIdx = Math.floor(modPos / segLen) % numSegments;
    const baseFrac = (modPos % segLen) / segLen;
    const segAbsBase = Math.floor(rawPos / segLen);
    const baseSeg = segments[baseSegIdx] || { curve: 0, p1: { world: { y: 0 } } };
    const baseWorldY = (baseSeg.p1?.world?.y || 0) * 0.0045;
    const reducedMotion = !!state.prefersReducedMotion;

    const playerXNorm = state.playerX || 0;
    const targetWorldX = playerXNorm * ROAD_HALF_WIDTH;
    const steer = state.steer || 0;
    const speed = state.speed || 0;
    const isDrifting = !!state.isPowerDrifting;
    const nitroTier = state.activeNitroTier || 0;
    const isBraking = !!state.isBraking;
    const isGameOver = !!state.isGameOver;

    if (state.activeCar) {
      ensurePlayerCarModel(state.activeCar.id, state.activeCar.color, state.activeCar.accent);
    }

    // Step spring-damper chassis physics for real guardrail impulse & suspension response
    let renderedCarX = targetWorldX;
    lastGuardrailImpulse = 0;
    if (chassisPhysicsActive) {
      const springK = 140.0;
      const damperC = 19.5;
      const ax = (targetWorldX - chassisX) * springK - chassisVx * damperC;
      chassisVx += ax * dt;
      chassisX += chassisVx * dt;
      const railLimit = ROAD_HALF_WIDTH - 0.55;
      if (Math.abs(chassisX) > railLimit) {
        const sign = Math.sign(chassisX);
        const pen = Math.abs(chassisX) - railLimit;
        chassisX = sign * railLimit;
        if (chassisVx * sign > 0) chassisVx *= -0.58;
        lastGuardrailImpulse = -sign * Math.min(1.0, pen * 0.75 + 0.15);
        if (speed > 80 && !isGameOver) {
          for (let k = 0; k < 3; k++) {
            emitFx(sparkFx,
              chassisX + sign * 1.0, 0.55 + Math.random() * 0.3, 0.2 + Math.random() * 1.6,
              -sign * (1.5 + Math.random() * 4.0), 2.0 + Math.random() * 3.5, 6.0 + Math.random() * 8.0,
              sparkCol, 0.45 + Math.random() * 0.3, 0.22, 0.08, 1.0, -16);
          }
        }
      }
      renderedCarX = chassisX;
    }

    // Build the curved road spline. Each step is one track segment; the whole
    // ribbon slides by the fraction of the current segment for smooth motion.
    let curX = 0;
    let dx = -(baseSeg.curve || 0) * baseFrac * 0.022;
    const BEHIND_STEPS = 4;
    let anyWater = false;
    for (let i = 0; i <= RIBBON_STEPS; i++) {
      const forwardIdx = i - BEHIND_STEPS;
      const segIdx = ((baseSegIdx + forwardIdx) % numSegments + numSegments) % numSegments;
      const seg = segments[segIdx] || baseSeg;
      const segY = ((seg.p1?.world?.y || 0) * 0.0045) - baseWorldY;
      splineX[i] = forwardIdx < 0 ? 0 : curX;
      splineY[i] = segY;
      splineZ[i] = -(forwardIdx - baseFrac) * STEP_Z;
      splineYaw[i] = forwardIdx < 0 ? 0 : -Math.atan2(dx, STEP_Z);

      const absSeg = segAbsBase + forwardIdx;
      const band = (((Math.floor(absSeg / 3) % 2) + 2) % 2) === 0;
      const isTunnel = !!seg.tunnel;
      inTunnel[i] = isTunnel ? 1 : 0;
      const isBridge = !!seg.bridge;
      onBridge[i] = isBridge ? 1 : 0;
      const isBoost = !!seg.boost;

      let roadR = band ? 0.175 : 0.16;
      let roadG = band ? 0.185 : 0.17;
      let roadB = band ? 0.225 : 0.208;
      if (isTunnel) {
        roadR *= 0.95; roadG *= 0.8; roadB *= 0.6;
      } else if (isBoost) {
        roadR = band ? 0.12 : 0.14;
        roadG = band ? 0.34 : 0.3;
        roadB = band ? 0.52 : 0.47;
      }

      const x = splineX[i];
      const y = splineY[i];
      const z = splineZ[i];
      const texV = absSeg * 0.45;
      const dashV = absSeg * 0.5;

      writeStrip(roadGeo, 0, i, x - ROAD_HALF_WIDTH, y, z, x + ROAD_HALF_WIDTH, y, z,
        roadR, roadG, roadB, roadR, roadG, roadB, absSeg * 0.26);

      // Painted lines: dashed warm-white centre line, solid white edge lines
      const lineDim = isTunnel ? 0.6 : 1.0;
      const cR = 1.0 * lineDim, cG = 0.86 * lineDim, cB = 0.55 * lineDim;
      const eR = 0.95 * lineDim, eG = 0.94 * lineDim, eB = 0.9 * lineDim;
      writeStrip(lineGeo, 0, i, x - 0.17, y + 0.04, z, x + 0.17, y + 0.04, z, cR, cG, cB, cR, cG, cB, dashV);
      writeStrip(lineGeo, 1, i, x - ROAD_HALF_WIDTH + 0.36, y + 0.04, z, x - ROAD_HALF_WIDTH + 0.6, y + 0.04, z, eR, eG, eB, eR, eG, eB, 0.75);
      writeStrip(lineGeo, 2, i, x + ROAD_HALF_WIDTH - 0.6, y + 0.04, z, x + ROAD_HALF_WIDTH - 0.36, y + 0.04, z, eR, eG, eB, eR, eG, eB, 0.75);

      // Kerbs: red/white blocks, amber/blue on bridges, raised at the outer lip
      const kR = isBridge ? 1.0 : (isTunnel ? 0.62 : 1.0);
      const kG = isBridge ? 0.8 : (isTunnel ? 0.62 : 1.0);
      const kB = isBridge ? 0.4 : (isTunnel ? 0.66 : 1.0);
      writeStrip(kerbGeo, 0, i, x - ROAD_HALF_WIDTH - 0.95, y + 0.07, z, x - ROAD_HALF_WIDTH, y + 0.025, z, kR, kG, kB, kR, kG, kB, dashV);
      writeStrip(kerbGeo, 1, i, x + ROAD_HALF_WIDTH, y + 0.025, z, x + ROAD_HALF_WIDTH + 0.95, y + 0.07, z, kR, kG, kB, kR, kG, kB, dashV);

      // Grass verges: dry grass by the road, deep forest further out
      const shade = band ? 1.0 : 0.93;
      const vR = isTunnel ? 0.2 : verge.r * shade, vG = isTunnel ? 0.17 : verge.g * shade, vB = isTunnel ? 0.13 : verge.b * shade; // bare concrete inside
      const oR = outer.r * shade, oG = outer.g * shade, oB = outer.b * shade;
      const dropY = isBridge ? y - 16 : y - 0.12;
      const edgeY = isBridge ? y - 16 : y - 0.04;
      writeStrip(groundGeo, 0, i, x - 76, dropY - 2.5, z, x - ROAD_HALF_WIDTH - 0.9, edgeY, z, oR, oG, oB, vR, vG, vB, texV * 0.6);
      writeStrip(groundGeo, 1, i, x + ROAD_HALF_WIDTH + 0.9, edgeY, z, x + 76, dropY - 2.5, z, vR, vG, vB, oR, oG, oB, texV * 0.6);

      // Below a bridge the ground falls away under a sheet of water; everywhere else the sheet lies buried
      const wet = isBridge || segments[(segIdx + 1) % numSegments]?.bridge || segments[(segIdx + numSegments - 1) % numSegments]?.bridge;
      if (wet) anyWater = true;
      const wY = wet ? y - 8.2 : y - 30;
      writeStrip(waterGeo, 0, i, x - 170, wY, z, x, wY, z, farWater.r, farWater.g, farWater.b, water.r, water.g, water.b, absSeg * 0.2);
      writeStrip(waterGeo, 1, i, x, wY, z, x + 170, wY, z, water.r, water.g, water.b, farWater.r, farWater.g, farWater.b, absSeg * 0.2);

      // W-beam guardrails
      const rl = isTunnel ? 0.55 : 1.0;
      writeStrip(railGeo, 0, i, x - ROAD_HALF_WIDTH - 1.25, y + 0.5, z, x - ROAD_HALF_WIDTH - 1.25, y + 0.94, z, rl, rl, rl, rl, rl, rl, texV);
      writeStrip(railGeo, 1, i, x + ROAD_HALF_WIDTH + 1.25, y + 0.94, z, x + ROAD_HALF_WIDTH + 1.25, y + 0.5, z, rl, rl, rl, rl, rl, rl, texV);

      if (forwardIdx >= 0) {
        curX += dx;
        dx += (seg.curve || 0) * 0.022;
      }
    }

    waterMesh.visible = anyWater;
    if (anyWater && !reducedMotion) waterTex.offset.y = (elapsed * 0.05) % 1;
    for (const g of [roadGeo, lineGeo, kerbGeo, groundGeo, railGeo].concat(anyWater ? waterGeo : [])) {
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
      g.attributes.uv.needsUpdate = true;
    }

    // Roadside: guardrail posts, reflectors, trees, rocks, tunnels, bridges, finish arch
    let lampsUsed = 0;
    let bridgeUsed = 0;
    let hangersUsed = 0;
    let arrowsUsed = 0;
    let archPlaced = false;
    let postUsed = 0;
    let reflUsed = 0;
    let pineUsed = 0;
    let leafUsed = 0;
    let rockUsed = 0;
    const swayAmp = reducedMotion ? 0 : 0.03;
    const groundSlope = 2.58 / (76 - ROAD_HALF_WIDTH - 0.9);

    for (let i = 1; i < RIBBON_STEPS - 1; i++) {
      const forwardIdx = i - BEHIND_STEPS;
      const segIdx = ((baseSegIdx + forwardIdx) % numSegments + numSegments) % numSegments;
      const seg = segments[segIdx];
      if (!seg) continue;
      const x = splineX[i];
      const y = splineY[i];
      const z = splineZ[i];
      const yaw = splineYaw[i];
      const nx = splineX[i + 1] - x;
      const ny = splineY[i + 1] - y;

      for (const side of [-1, 1]) {
        placeInstance(postInst, postUsed++, x + side * (ROAD_HALF_WIDTH + 1.36), y, z, yaw, 1, 1, 1, 0);
        if (segIdx % 2 === 0) {
          placeInstance(reflectorInst, reflUsed++, x + side * (ROAD_HALF_WIDTH + 1.36), y + 1.06, z, yaw, 1, 1, 1, 0);
        }
      }

      if (seg.finish && !archPlaced) {
        finishArch.visible = true;
        finishArch.position.set(x, y, z);
        finishArch.rotation.y = yaw;
        archPlaced = true;
      }

      if (seg.tunnel) {
        if (segIdx % 3 === 0) {
          for (const side of [-1, 1]) placeInstance(lampInst, lampsUsed++, x + side * (TUBE - 1.9), y + 6.62, z, yaw, 1, 1, 1, side * 0.75);
        }
        // Pines on the hill, and the forest behind it
        for (const side of [-1, 1]) {
          const salt = segIdx * 8 + (side > 0 ? 1 : 0);
          const h = ihash(salt * 13 + 5);
          if (ihash(salt * 3 + 1) < 0.5 && pineUsed < MAX_PINES) {
            const lat = TUBE + 5 + h * 11;
            const sc = 0.8 + ihash(salt * 11 + 4) * 0.6;
            pineInst.setColorAt(pineUsed, pineTintCols[Math.floor(h * 40) % pineTintCols.length]);
            placeInstance(pineInst, pineUsed++, x + side * lat, y + 8.2 - (lat - TUBE - 4) * 0.69, z, h * 6.283, sc, sc, sc, 0);
          }
        }
      }

      if (seg.bridge) {
        if (!onBridge[i - 1] || i === 1) {
          bridgeStart = segIdx;
          for (let k = 0; k < 400 && segments[((bridgeStart - 1) % numSegments + numSegments) % numSegments]?.bridge; k++) bridgeStart--;
        }
        const rel = segIdx - bridgeStart;
        const top = cableHeight(rel);
        if (rel % BRIDGE_SPAN === BRIDGE_SPAN / 2 && bridgeUsed < MAX_BRIDGE_TOWERS) {
          const bg = bridgePool[bridgeUsed++];
          bg.visible = true;
          bg.position.set(x, y, z);
          bg.rotation.y = yaw;
        } else {
          for (const side of [-1, 1]) placeInstance(hangerInst, hangersUsed++, x + side * DECK, y + 0.3, z, yaw, 1, top - 0.3, 1, 0);
        }
        for (const side of [-1, 1]) {
          const cx = x + side * DECK, s = side > 0 ? 1 : 0;
          writeStrip(cableGeo, s, i, cx, y + top - 0.22, z, cx, y + top + 0.22, z, ...steelRed, ...steelRed, 0);
          writeStrip(cableGeo, 2 + s, i, cx - 0.2, y + top + 0.22, z, cx + 0.2, y + top + 0.22, z, ...steelRed, ...steelRed, 0);
          writeStrip(cableGeo, 4 + s, i, cx, y - 1.3, z, cx, y, z, ...deckGrey, ...deckGrey, 0);
        }
      }
      if (seg.boost && segIdx % 4 === 0) placeInstance(arrowInst, arrowsUsed++, x, y, z, yaw, 1, 1, 1, 0);

      if (seg.tunnel || seg.bridge) continue;

      for (const side of [-1, 1]) {
        const salt = segIdx * 8 + (side > 0 ? 1 : 0);
        // Near row of trees just past the guardrail
        if (ihash(salt * 3 + 1) < 0.62) {
          const f = ihash(salt * 5 + 2);
          const lat = ROAD_HALF_WIDTH + 3.4 + ihash(salt * 7 + 3) * 5.5;
          const gy = y + ny * f - 0.04 - (lat - ROAD_HALF_WIDTH - 0.9) * groundSlope;
          const px = x + nx * f + side * lat;
          const pz = z - f * STEP_Z;
          const sc = 0.8 + ihash(salt * 11 + 4) * 0.7;
          const h = ihash(salt * 13 + 5);
          const sway = Math.sin(elapsed * 1.5 + h * 6.283) * swayAmp;
          if (h < 0.62 * (1 - broad) && pineUsed < MAX_PINES) {
            pineInst.setColorAt(pineUsed, pineTintCols[Math.floor(h * 40) % pineTintCols.length]);
            placeInstance(pineInst, pineUsed++, px, gy, pz, h * 6.283, sc, sc * (0.9 + h * 0.4), sc, sway);
          } else if (leafUsed < MAX_BROADLEAF) {
            leafInst.setColorAt(leafUsed, leafTintCols[Math.floor(h * 97) % leafTintCols.length]);
            placeInstance(leafInst, leafUsed++, px, gy, pz, h * 6.283, sc, sc, sc, sway * 0.7);
          }
        }
        // Far forest rows
        for (let row = 0; row < 2; row++) {
          const rs = salt * 17 + row * 101;
          if (ihash(rs + 1) < 0.8) {
            const f = ihash(rs + 2);
            const lat = ROAD_HALF_WIDTH + 12 + row * 14 + ihash(rs + 3) * 12;
            const gy = y + ny * f - 0.04 - Math.min(2.58, (lat - ROAD_HALF_WIDTH - 0.9) * groundSlope);
            const px = x + nx * f + side * lat;
            const pz = z - f * STEP_Z;
            const sc = 1.0 + ihash(rs + 4) * 0.9;
            const h = ihash(rs + 5);
            if (h < 0.72 * (1 - broad) && pineUsed < MAX_PINES) {
              pineInst.setColorAt(pineUsed, pineTintCols[Math.floor(h * 40) % pineTintCols.length]);
              placeInstance(pineInst, pineUsed++, px, gy, pz, h * 6.283, sc, sc * (0.9 + h * 0.5), sc, 0);
            } else if (leafUsed < MAX_BROADLEAF) {
              leafInst.setColorAt(leafUsed, leafTintCols[Math.floor(h * 97) % leafTintCols.length]);
              placeInstance(leafInst, leafUsed++, px, gy, pz, h * 6.283, sc, sc, sc, 0);
            }
          }
        }
        // Small rocks by the rail, the odd big boulder further out
        if (ihash(salt * 19 + 7) < 0.3 && rockUsed < MAX_ROCKS) {
          const f = ihash(salt * 23 + 8);
          const lat = ROAD_HALF_WIDTH + 2.1 + ihash(salt * 29 + 9) * 1.4;
          const sc = 0.35 + ihash(salt * 31 + 10) * 0.45;
          rockInst.setColorAt(rockUsed, rockTintCols[Math.floor(f * 50) % rockTintCols.length]);
          placeInstance(rockInst, rockUsed++, x + nx * f + side * lat, y - 0.08, z - f * STEP_Z, f * 6.283, sc * 1.3, sc, sc, 0);
        }
        if (segIdx % 9 === (side > 0 ? 4 : 0) && rockUsed < MAX_ROCKS) {
          const f = ihash(salt * 37 + 11);
          const lat = ROAD_HALF_WIDTH + 15 + ihash(salt * 41 + 12) * 14;
          const sc = 2.4 + ihash(salt * 43 + 13) * 3.6;
          const gy = y - 0.04 - Math.min(2.58, (lat - ROAD_HALF_WIDTH - 0.9) * groundSlope);
          rockInst.setColorAt(rockUsed, rockTintCols[Math.floor(f * 50) % rockTintCols.length]);
          placeInstance(rockInst, rockUsed++, x + nx * f + side * lat, gy - sc * 0.15, z - f * STEP_Z, f * 6.283, sc * 1.4, sc * 1.1, sc, 0);
        }
      }
    }

    if (!archPlaced) finishArch.visible = false;
    lampInst.count = lampsUsed;
    if (lampsUsed) lampInst.instanceMatrix.needsUpdate = true;
    drawTunnel(baseSegIdx, numSegments, segments, dt);
    for (let i = bridgeUsed; i < bridgePool.length; i++) bridgePool[i].visible = false;
    hangerInst.count = hangersUsed;
    arrowInst.count = arrowsUsed;
    if (hangersUsed) hangerInst.instanceMatrix.needsUpdate = true;
    if (arrowsUsed) arrowInst.instanceMatrix.needsUpdate = true;
    onBridge[0] = 0; // the loop above starts at the second step
    onBridge[RIBBON_STEPS] = onBridge[RIBBON_STEPS - 1] = 0;
    const deckKey = onBridge.join('');
    if (deckKey !== bridgeKey) {
      bridgeKey = deckKey;
      cutTo(onBridge, cableGeo, cableIndexAll, 6);
    }
    cableMesh.visible = hangersUsed > 0;
    if (cableMesh.visible) {
      cableGeo.attributes.position.needsUpdate = true;
      cableGeo.attributes.color.needsUpdate = true;
    }
    postInst.count = postUsed;
    reflectorInst.count = reflUsed;
    pineInst.count = pineUsed;
    leafInst.count = leafUsed;
    rockInst.count = rockUsed;
    for (const inst of [postInst, reflectorInst, pineInst, leafInst, rockInst]) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }

    // Player car: eased yaw, sprung roll and pitch (follow-through wobble), road buzz
    const carDriftYaw = isDrifting ? -steer * 0.28 : -steer * 0.1;
    const targetRoll = -steer * 0.08 + lastGuardrailImpulse * 0.14;
    const targetPitch = nitroTier > 0 ? 0.045 : (isBraking ? -0.04 : 0);
    bodyYaw += (carDriftYaw - bodyYaw) * (1 - Math.exp(-dt * 12));
    bodyRollVel += ((targetRoll - bodyRoll) * 160 - bodyRollVel * 13) * dt;
    bodyRoll += bodyRollVel * dt;
    bodyPitchVel += ((targetPitch - bodyPitch) * 140 - bodyPitchVel * 12) * dt;
    bodyPitch += bodyPitchVel * dt;
    const speedNorm = Math.min(1, speed / 320);
    const buzz = reducedMotion || isGameOver ? 0 : Math.sin(elapsed * 41) * 0.006 * speedNorm + Math.sin(elapsed * 13.7) * 0.004 * speedNorm;

    const carSample = sampleSpline(BEHIND_STEPS + baseFrac);
    const carY = carSample.y + 0.04;
    playerRoot.position.set(renderedCarX, carY, 0.6);
    if (headPool.visible) {
      headPool.position.set(renderedCarX, carY + 0.06, 0.6);
      headPool.rotation.y = splineYaw[BEHIND_STEPS + 2] * 0.5 + bodyYaw * 0.4;
    }
    playerBodyContainer.rotation.set(bodyPitch, bodyYaw, bodyRoll);
    playerBodyContainer.position.y = buzz;

    if (playerGlowMat) playerGlowMat.opacity = isBraking ? 1.0 : (isDrifting ? 0.85 : 0.5);
    const showTrails = (isDrifting || nitroTier > 0 || speed > 210) && !isGameOver;
    leftTailTrail.visible = showTrails;
    rightTailTrail.visible = showTrails;
    if (showTrails) {
      const trailScaleZ = 0.75 + (speed / 320) * 1.45 + nitroTier * 0.35;
      leftTailTrail.scale.set(1, 1, trailScaleZ);
      rightTailTrail.scale.set(1, 1, trailScaleZ);
      trailMat.opacity = isDrifting ? 0.72 : 0.42;
    }

    const showFlames = (nitroTier > 0 || speed > 270) && !isGameOver;
    leftFlame.visible = showFlames;
    rightFlame.visible = showFlames;
    if (showFlames) {
      const fLen = 0.8 + nitroTier * 0.55 + Math.random() * 0.35;
      leftFlame.scale.set(1, 1, fLen);
      rightFlame.scale.set(1, 1, fLen);
      flameMat.color.set(nitroTier === 3 ? '#fde047' : (nitroTier === 2 ? '#fb923c' : '#38bdf8'));
    }

    // Tyre smoke and skid marks from the rear wheels
    const pp = playerPreset;
    const cosY = Math.cos(bodyYaw);
    const sinY = Math.sin(bodyYaw);
    const sliding = !isGameOver && speed > 110 && (isDrifting || Math.abs(steer) > 0.55);
    for (let w = 0; w < 2; w++) {
      const lx = (w === 0 ? -1 : 1) * (pp.w / 2 - 0.12);
      const lz = pp.wb;
      const wx = renderedCarX + lx * cosY + lz * sinY;
      const wz = 0.6 - lx * sinY + lz * cosY;
      if (sliding) {
        const heavy = isDrifting ? 1 : 0.45;
        if (Math.random() < heavy) {
          emitFx(smokeFx,
            wx + (Math.random() - 0.5) * 0.3, carY + 0.3, wz + 0.2,
            (Math.random() - 0.5) * 2.2 - steer * 1.6, 0.6 + Math.random() * 1.1, 7 + Math.random() * 7,
            nitroTier > 0 ? smokeWarm : smokeCool,
            0.9 + Math.random() * 0.5, 0.8, 3.6 + Math.random() * 1.6, isDrifting ? 0.6 : 0.38, 0.25);
        }
        // Skid decal from where this wheel was last frame to where it is now (track distance)
        const trackNow = rawPos - (wz / STEP_Z) * segLen;
        const lw = lastWheel[w];
        if (isDrifting && lw.ok) {
          const sk = skids[skidCursor];
          skidCursor = (skidCursor + 1) % SKID_MAX;
          sk.on = true;
          sk.p0 = lw.pos;
          sk.p1 = trackNow;
          sk.x0 = lw.x;
          sk.x1 = wx;
        }
        lw.ok = isDrifting;
        lw.pos = trackNow;
        lw.x = wx;
      } else {
        lastWheel[w].ok = false;
      }
    }
    stepFx(smokeFx, dt, 0.955);
    stepFx(sparkFx, dt, 0.985);

    let skidUsed = 0;
    for (let k = 0; k < SKID_MAX; k++) {
      const sk = skids[k];
      if (!sk.on) continue;
      const z0 = -((sk.p0 - rawPos) / segLen) * STEP_Z;
      const z1 = -((sk.p1 - rawPos) / segLen) * STEP_Z;
      if (Math.min(z0, z1) > 18 || Math.abs(z1 - z0) > 30) {
        sk.on = false;
        continue;
      }
      const ddx = sk.x1 - sk.x0;
      const ddz = z1 - z0;
      const len = Math.sqrt(ddx * ddx + ddz * ddz) + 0.05;
      placeInstance(skidInst, skidUsed++, (sk.x0 + sk.x1) * 0.5, carY + 0.005, (z0 + z1) * 0.5, Math.atan2(ddx, ddz), 0.26, 1, len, 0);
    }
    skidInst.count = skidUsed;
    if (skidUsed > 0) skidInst.instanceMatrix.needsUpdate = true;

    // Traffic: placed by track distance on the same spline (passed cars stay visible)
    const trafficCars = state.trafficCars || [];
    let trafficUsed = 0;
    rivalVisual.group.visible = false;
    for (let c = 0; c < trafficCars.length && trafficUsed < MAX_TRAFFIC_POOL; c++) {
      const car = trafficCars[c];
      let relZWorld = ((car.z - modPos) % totalTrackLen + totalTrackLen) % totalTrackLen;
      if (relZWorld > totalTrackLen * 0.5) relZWorld -= totalTrackLen;
      const stepFloat = (relZWorld / segLen) + baseFrac + BEHIND_STEPS;
      if (stepFloat >= 0.5 && stepFloat < RIBBON_STEPS - 1) {
        const sp = sampleSpline(stepFloat);
        if (car.rival) {
          rivalVisual.group.visible = true;
          rivalVisual.group.position.set(sp.x + car.offset * ROAD_HALF_WIDTH, sp.y + 0.04, sp.z);
          rivalVisual.group.rotation.y = sp.yaw - ((car.targetOffset || 0) - car.offset) * 0.18;
          rivalVisual.glowMat.opacity = car.braking ? 1.0 : 0.42;
          rivalPaint.color.set(car.color);
          rivalArrow.position.y = 2.9 + Math.sin(elapsed * 6) * 0.14;
          rivalArrow.rotation.y = elapsed * 2.2;
          continue;
        }
        const slot = trafficPool[trafficUsed++];
        slot.group.visible = true;
        slot.group.position.set(sp.x + car.offset * ROAD_HALF_WIDTH, sp.y + 0.04, sp.z);
        slot.group.rotation.y = sp.yaw;
        slot.brakeMat.opacity = car.braking ? 1.0 : 0.42;
      }
    }
    for (let i = trafficUsed; i < trafficPool.length; i++) {
      trafficPool[i].group.visible = false;
    }

    // Translucent cyan rival ghost car
    const ghost = state.ghostState;
    if (ghost && ghost.active && Number.isFinite(ghost.zProgress)) {
      const relGhostWorld = ghost.zProgress - rawPos;
      const stepFloat = (relGhostWorld / segLen) + baseFrac + BEHIND_STEPS;
      if (stepFloat >= 1 && stepFloat < RIBBON_STEPS - 1) {
        const sp = sampleSpline(stepFloat);
        ghostRoot.visible = true;
        ghostRoot.position.set(sp.x + (ghost.xOffset || 0) * ROAD_HALF_WIDTH, sp.y + 0.08, sp.z);
        ghostRoot.rotation.y = sp.yaw - (ghost.yawAngle || 0);
        ghostAura.rotation.z += dt * 3.0;
      } else {
        ghostRoot.visible = false;
      }
    } else {
      ghostRoot.visible = false;
    }

    // Eased chase camera with look-ahead into bends, speed FOV and trauma shake
    const trauma = state.screenTrauma || 0;
    const shakeAmp = (!reducedMotion && trauma > 0) ? trauma * trauma * 0.55 : 0;
    const shakeX = shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeY = shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0;

    const targetFov = 62 + Math.min(20, (speed / 340) * 12 + nitroTier * 4.5);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();

    const tCamX = renderedCarX * 0.72 - steer * 0.85;
    const tCamY = carY + 3.85 + (nitroTier > 0 ? -0.25 : 0);
    const tCamZ = isGameOver ? 9.6 : 7.8;
    const tLookX = renderedCarX * 0.55 + splineX[BEHIND_STEPS + 8] * 0.45 + (splineX[BEHIND_STEPS + 14] - splineX[BEHIND_STEPS + 8]) * 0.12;
    const tLookY = splineY[BEHIND_STEPS + 6] + 1.35;
    if (!camReady) {
      camX = tCamX; camY = tCamY; camZ = tCamZ; lookX = tLookX; lookY = tLookY;
      camReady = true;
    }
    const kPos = 1 - Math.exp(-dt * 9);
    const kLook = 1 - Math.exp(-dt * 6);
    camX += (tCamX - camX) * kPos;
    camY += (tCamY - camY) * kPos;
    camZ += (tCamZ - camZ) * (1 - Math.exp(-dt * 3));
    lookX += (tLookX - lookX) * kLook;
    lookY += (tLookY - lookY) * kLook;

    camera.position.set(camX + shakeX, camY + shakeY, camZ);
    camera.lookAt(lookX, lookY, -26);
    if (!reducedMotion) camera.rotateZ(-bodyYaw * 0.06);
    updatePointScale();

    skyDome.position.copy(camera.position);
    skyDome.material.uniforms.uTime.value = elapsed;
    farRidge.position.copy(camera.position);
    midRidge.position.copy(camera.position);
    nearRidge.position.copy(camera.position);
    valleyFloor.position.set(camera.position.x, camera.position.y - 10, camera.position.z);

    governResolution();
    renderer.render(scene, camera);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    api.ready = false;
    api.chassisPhysicsActive = false;
    chassisPhysicsActive = false;
    window.removeEventListener('resize', onResize);

    disposeObjectTree(scene);
    for (const key of Object.keys(assetTemplates)) {
      if (assetTemplates[key]) {
        disposeObjectTree(assetTemplates[key]);
        assetTemplates[key] = null;
      }
    }

    try { if (envTarget) envTarget.dispose(); } catch (_) {}
    try { smokeTex.dispose(); } catch (_) {}
    try { renderer.dispose(); } catch (_) {}
    try { renderer.forceContextLoss?.(); } catch (_) {}

    if (webglCanvas) {
      try {
        webglCanvas.width = 0;
        webglCanvas.height = 0;
        webglCanvas.remove();
      } catch (_) {}
      webglCanvas = null;
    }
  }

  bootMark('built');
  await precompileStaged([scene, ...Object.values(assetTemplates)]);
  if (destroyed) return null;
  bootMark('compiled');

  const api = {
    ready: true,
    gltfLoaded,
    chassisPhysicsActive,
    canvas: webglCanvas,
    syncState,
    getGuardrailImpulse: () => lastGuardrailImpulse,
    destroy
  };

  window.__tougeWebGL = api;
  // Reflections arrive a moment after the first frames (see bakeEnvironment).
  setTimeout(bakeEnvironment, 900);
  return api;
}

const bootstrapPromise = initTougeWebGL();
export default bootstrapPromise;
