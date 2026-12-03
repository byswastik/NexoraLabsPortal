const THREE_URL = '/vendor/three.module.min.js';
const GLTF_URL = '/vendor/GLTFLoader.js';

const ROAD_HALF_WIDTH = 7.4;
const RIBBON_STEPS = 54;
const STEP_Z = 3.9;
const MAX_TRAFFIC_POOL = 14;
const MAX_PROP_POOL = 28;
const MAX_TUNNEL_ARCHES = 10;
const MAX_BRIDGE_PYLONS = 8;
const MAX_PARTICLES_3D = 96;

function createSkyDome(THREE) {
  const geo = new THREE.SphereGeometry(420, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#101a38') },
      uMidColor: { value: new THREE.Color('#473566') },
      uWarmColor: { value: new THREE.Color('#c85a53') },
      uHorizonColor: { value: new THREE.Color('#f6a63b') },
      uSunDir: { value: new THREE.Vector3(0.0, 0.19, -0.98).normalize() }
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
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uWarmColor, smoothstep(0.0, 0.16, h));
        col = mix(col, uMidColor, smoothstep(0.14, 0.42, h));
        col = mix(col, uTopColor, smoothstep(0.38, 0.85, h));
        float sunDot = max(dot(d, uSunDir), 0.0);
        float sunCore = smoothstep(0.9945, 0.9975, sunDot);
        float sunGlow = pow(sunDot, 22.0) * 0.55 + pow(sunDot, 6.0) * 0.18;
        col += vec3(1.0, 0.88, 0.55) * sunGlow;
        col = mix(col, vec3(1.0, 0.98, 0.85), sunCore);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

function createProceduralCarMesh(THREE, bodyColor = '#f8fafc', accentColor = '#e11d48', isGT = false) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor),
    metalness: 0.45,
    roughness: 0.3
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#111827'),
    metalness: 0.3,
    roughness: 0.65
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    metalness: 0.4,
    roughness: 0.35
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0f172a'),
    metalness: 0.8,
    roughness: 0.15
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#090d16'),
    roughness: 0.85
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(isGT ? 2.15 : 1.92, 0.52, isGT ? 4.55 : 4.25), bodyMat);
  lower.position.set(0, 0.52, 0);
  group.add(lower);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(isGT ? 2.18 : 1.95, 0.12, isGT ? 4.3 : 4.05), accentMat);
  stripe.position.set(0, 0.36, 0);
  group.add(stripe);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(isGT ? 1.56 : 1.5, 0.46, isGT ? 1.85 : 1.95), glassMat);
  cabin.position.set(0, 0.98, isGT ? 0.1 : 0.15);
  group.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(isGT ? 1.48 : 1.44, 0.08, isGT ? 1.35 : 1.45), bodyMat);
  roof.position.set(0, 1.22, isGT ? 0.14 : 0.2);
  group.add(roof);

  const wingDeck = new THREE.Mesh(new THREE.BoxGeometry(isGT ? 2.18 : 1.82, 0.08, 0.38), trimMat);
  wingDeck.position.set(0, isGT ? 1.12 : 0.96, 1.95);
  group.add(wingDeck);
  for (const sx of [-0.62, 0.62]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.22), trimMat);
    strut.position.set(sx, isGT ? 0.93 : 0.84, 1.92);
    group.add(strut);
  }

  const diff = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.22, 0.24), trimMat);
  diff.position.set(0, 0.24, 2.08);
  group.add(diff);

  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelOffsets = [
    [-0.96, 0.35, -1.32],
    [0.96, 0.35, -1.32],
    [-0.98, 0.35, 1.32],
    [0.98, 0.35, 1.32]
  ];
  for (const [wx, wy, wz] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    group.add(w);
  }

  return group;
}

function createProceduralPine(THREE) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 2.6, 6),
    new THREE.MeshStandardMaterial({ color: '#422818', roughness: 0.9 })
  );
  trunk.position.y = 1.3;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#1b4d36', roughness: 0.82 });
  const tiers = [
    { r: 2.3, h: 3.4, y: 3.6 },
    { r: 1.75, h: 3.0, y: 5.5 },
    { r: 1.15, h: 2.5, y: 7.2 }
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), foliageMat);
    cone.position.y = t.y;
    g.add(cone);
  }
  return g;
}

function createProceduralCliff(THREE) {
  const mat = new THREE.MeshStandardMaterial({ color: '#39344a', roughness: 0.92, flatShading: true });
  const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 0), mat);
  mesh.scale.set(1.2, 2.2, 1.5);
  mesh.position.y = 7.0;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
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

function tintCarModel(THREE, group, hexColor, accentHex) {
  const tint = new THREE.Color(hexColor);
  const accent = new THREE.Color(accentHex || hexColor);
  let meshIdx = 0;
  group.traverse((node) => {
    if (node.isMesh && node.material) {
      const mat = Array.isArray(node.material) ? node.material[0].clone() : node.material.clone();
      const name = (node.name || '').toLowerCase();
      if (name.includes('wheel') || name.includes('tire') || name.includes('glass') || name.includes('window')) {
        // Keep dark tires and tinted glass
      } else if (name.includes('wing') || name.includes('spoiler') || name.includes('accent') || name.includes('stripe')) {
        if (mat.color) mat.color.lerp(accent, 0.72);
      } else if (meshIdx === 0 || name.includes('body') || name.includes('chassis') || name.includes('hull')) {
        if (mat.color) mat.color.lerp(tint, 0.65);
      }
      if ('metalness' in mat) mat.metalness = Math.max(0.25, mat.metalness || 0.35);
      if ('roughness' in mat) mat.roughness = Math.min(0.55, mat.roughness || 0.38);
      node.material = mat;
      meshIdx++;
    }
  });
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

function setStaticRibbonNormals(geo, nx, ny, nz) {
  const norm = geo?.attributes?.normal?.array;
  if (!norm) return;
  for (let i = 0; i < norm.length; i += 3) {
    norm[i] = nx;
    norm[i + 1] = ny;
    norm[i + 2] = nz;
  }
  geo.attributes.normal.needsUpdate = true;
}

function createAsphaltTexture(THREE) {
  const cvs = document.createElement('canvas');
  cvs.width = 128;
  cvs.height = 128;
  const ctx = cvs.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4d8e2';
    ctx.fillRect(0, 0, 128, 128);
    const wearLeft = ctx.createLinearGradient(14, 0, 44, 0);
    wearLeft.addColorStop(0, 'rgba(15, 23, 42, 0)');
    wearLeft.addColorStop(0.5, 'rgba(15, 23, 42, 0.16)');
    wearLeft.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = wearLeft;
    ctx.fillRect(14, 0, 30, 128);

    const wearRight = ctx.createLinearGradient(84, 0, 114, 0);
    wearRight.addColorStop(0, 'rgba(15, 23, 42, 0)');
    wearRight.addColorStop(0.5, 'rgba(15, 23, 42, 0.16)');
    wearRight.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = wearRight;
    ctx.fillRect(84, 0, 30, 128);

    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 1600; i++) {
      const x = Math.floor(rand() * 128);
      const y = Math.floor(rand() * 128);
      const v = rand() > 0.5 ? 245 : 155;
      ctx.fillStyle = `rgba(${v},${v},${Math.min(255, v + 6)},0.22)`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRibbonGeometry(THREE, steps) {
  const vertCount = (steps + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  for (let i = 0; i < vertCount; i++) {
    normals[i * 3] = 0;
    normals[i * 3 + 1] = 1;
    normals[i * 3 + 2] = 0;
    uvs[i * 2] = i % 2;
    uvs[i * 2 + 1] = Math.floor(i / 2) * 0.35;
  }
  const indices = new Uint16Array(steps * 6);
  for (let i = 0; i < steps; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    const o = i * 6;
    // Counter-clockwise when viewed from +Y above: normal points +Y
    indices[o] = a;
    indices[o + 1] = b;
    indices[o + 2] = c;
    indices[o + 3] = b;
    indices[o + 4] = d;
    indices[o + 5] = c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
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
  const hudCanvas = options.hudCanvas || document.getElementById('gameCanvas');
  if (typeof WebGLRenderingContext === 'undefined' || window.__NEXORA_DISABLE_WEBGL) {
    return null;
  }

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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGpu ? 1.5 : 2));
  renderer.setSize(window.innerWidth || 1280, window.innerHeight || 720, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#362c4d', 0.0046);

  const camera = new THREE.PerspectiveCamera(
    64,
    Math.max(1, window.innerWidth || 1280) / Math.max(1, window.innerHeight || 720),
    0.4,
    520
  );
  camera.position.set(0, 4.1, 8.5);
  camera.lookAt(0, 1.4, -22);

  // Golden-hour alpine lighting
  const hemiLight = new THREE.HemisphereLight('#fde68a', '#1e293b', 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffb454', 2.2);
  sunLight.position.set(16, 26, -64);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#fb7185', 0.75);
  rimLight.position.set(-22, 12, 24);
  scene.add(rimLight);

  // Sunset Sky Dome + Distant Mountain Silhouette Ring
  const skyDome = createSkyDome(THREE);
  scene.add(skyDome);

  const ridgeGeo = new THREE.CylinderGeometry(310, 325, 68, 40, 1, true);
  const ridgePos = ridgeGeo.attributes.position;
  for (let i = 0; i < ridgePos.count; i++) {
    const y = ridgePos.getY(i);
    if (y > 0) {
      const x = ridgePos.getX(i);
      const z = ridgePos.getZ(i);
      const ang = Math.atan2(z, x);
      const peak = Math.sin(ang * 7.0) * 14 + Math.cos(ang * 13.0) * 9 + Math.sin(ang * 3.0) * 12;
      ridgePos.setY(i, y + peak);
    }
  }
  ridgeGeo.computeVertexNormals();
  const ridgeMat = new THREE.MeshBasicMaterial({
    color: '#231e3b',
    side: THREE.BackSide,
    fog: false
  });
  const mountainRing = new THREE.Mesh(ridgeGeo, ridgeMat);
  mountainRing.position.y = 6;
  scene.add(mountainRing);

  // Dynamic curved road ribbons with procedural asphalt aggregate grain
  const asphaltTex = createAsphaltTexture(THREE);
  const roadSurfaceMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: asphaltTex
  });
  const ribbonMat = new THREE.MeshLambertMaterial({
    vertexColors: true
  });
  const groundMat = new THREE.MeshLambertMaterial({
    vertexColors: true
  });
  const railMat = new THREE.MeshLambertMaterial({
    color: '#e2e8f0',
    emissive: '#475569',
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide
  });

  const roadGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const leftCurbGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const rightCurbGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const stripeGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const leftGroundGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const rightGroundGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const leftRailGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  const rightRailGeo = createRibbonGeometry(THREE, RIBBON_STEPS);
  setStaticRibbonNormals(leftRailGeo, 0.96, 0.28, 0);
  setStaticRibbonNormals(rightRailGeo, -0.96, 0.28, 0);

  const roadMesh = new THREE.Mesh(roadGeo, roadSurfaceMat);
  const leftCurbMesh = new THREE.Mesh(leftCurbGeo, ribbonMat);
  const rightCurbMesh = new THREE.Mesh(rightCurbGeo, ribbonMat);
  const stripeMesh = new THREE.Mesh(stripeGeo, ribbonMat);
  const leftGroundMesh = new THREE.Mesh(leftGroundGeo, groundMat);
  const rightGroundMesh = new THREE.Mesh(rightGroundGeo, groundMat);
  const leftRailMesh = new THREE.Mesh(leftRailGeo, railMat);
  const rightRailMesh = new THREE.Mesh(rightRailGeo, railMat);

  roadMesh.frustumCulled = false;
  leftCurbMesh.frustumCulled = false;
  rightCurbMesh.frustumCulled = false;
  stripeMesh.frustumCulled = false;
  leftGroundMesh.frustumCulled = false;
  rightGroundMesh.frustumCulled = false;
  leftRailMesh.frustumCulled = false;
  rightRailMesh.frustumCulled = false;

  scene.add(
    leftGroundMesh,
    rightGroundMesh,
    roadMesh,
    leftCurbMesh,
    rightCurbMesh,
    stripeMesh,
    leftRailMesh,
    rightRailMesh
  );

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

  // Player Car Assembly
  const playerRoot = new THREE.Group();
  scene.add(playerRoot);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#04070d',
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  });
  const playerShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.1), shadowMat);
  playerShadow.rotation.x = -Math.PI / 2;
  playerShadow.position.y = 0.04;
  playerRoot.add(playerShadow);

  const playerBodyContainer = new THREE.Group();
  playerRoot.add(playerBodyContainer);

  let currentCarKey = '';
  let playerModelMesh = null;

  function ensurePlayerCarModel(carId, carColor, accentColor) {
    const key = `${carId}:${carColor}`;
    if (key === currentCarKey && playerModelMesh) return;
    currentCarKey = key;
    if (playerModelMesh) {
      playerBodyContainer.remove(playerModelMesh);
      disposeObjectTree(playerModelMesh);
      playerModelMesh = null;
    }
    const useGT = carId === 'gt' || carId === 'midnight';
    if (useGT && assetTemplates.gt) {
      playerModelMesh = assetTemplates.gt.clone(true);
      tintCarModel(THREE, playerModelMesh, carColor, accentColor);
    } else if (!useGT && assetTemplates.ae86) {
      playerModelMesh = assetTemplates.ae86.clone(true);
      tintCarModel(THREE, playerModelMesh, carColor, accentColor);
    } else {
      playerModelMesh = createProceduralCarMesh(THREE, carColor, accentColor, useGT);
    }
    playerBodyContainer.add(playerModelMesh);
  }
  ensurePlayerCarModel('retro', '#f8f9fa', '#ff007f');

  // Dynamic Headlight Cones
  const headlightBeamMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const beamGeo = new THREE.PlaneGeometry(2.3, 14.5);
  beamGeo.rotateX(-Math.PI / 2);
  const leftHeadlight = new THREE.Mesh(beamGeo, headlightBeamMat);
  leftHeadlight.position.set(-0.78, 0.14, -9.2);
  leftHeadlight.rotation.y = 0.06;
  const rightHeadlight = new THREE.Mesh(beamGeo, headlightBeamMat);
  rightHeadlight.position.set(0.78, 0.14, -9.2);
  rightHeadlight.rotation.y = -0.06;
  playerBodyContainer.add(leftHeadlight, rightHeadlight);

  // Twin Glowing Taillight Clusters + Dynamic Taillight Trails
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff2244' });
  const leftTail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), tailMat);
  leftTail.position.set(-0.62, 0.62, 2.15);
  const rightTail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), tailMat);
  rightTail.position.set(0.62, 0.62, 2.15);
  playerBodyContainer.add(leftTail, rightTail);

  const trailMat = new THREE.MeshBasicMaterial({
    color: '#ff1e42',
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const trailGeo = new THREE.PlaneGeometry(0.24, 3.6);
  trailGeo.rotateX(-Math.PI / 2);
  const leftTailTrail = new THREE.Mesh(trailGeo, trailMat);
  leftTailTrail.position.set(-0.64, 0.54, 4.0);
  const rightTailTrail = new THREE.Mesh(trailGeo, trailMat);
  rightTailTrail.position.set(0.64, 0.54, 4.0);
  playerBodyContainer.add(leftTailTrail, rightTailTrail);

  // 3-Tier Nitro Flame Cones
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const flameGeo = new THREE.ConeGeometry(0.18, 1.9, 8);
  flameGeo.rotateX(Math.PI / 2);
  const leftFlame = new THREE.Mesh(flameGeo, flameMat);
  leftFlame.position.set(-0.46, 0.34, 3.05);
  const rightFlame = new THREE.Mesh(flameGeo, flameMat);
  rightFlame.position.set(0.46, 0.34, 3.05);
  leftFlame.visible = false;
  rightFlame.visible = false;
  playerBodyContainer.add(leftFlame, rightFlame);

  // Translucent Cyan 3D Rival Ghost Car
  const ghostRoot = new THREE.Group();
  const ghostCarVisual = assetTemplates.ae86
    ? assetTemplates.ae86.clone(true)
    : createProceduralCarMesh(THREE, '#22d3ee', '#38bdf8', false);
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

  // Pooled 3D Traffic Cars
  const trafficPool = [];
  const trafficColorPalette = ['#f59e0b', '#38bdf8', '#f43f5e', '#22c55e', '#a855f7', '#e2e8f0'];
  for (let i = 0; i < MAX_TRAFFIC_POOL; i++) {
    const grp = new THREE.Group();
    const useGT = i % 3 === 1;
    const visual = (useGT && assetTemplates.gt)
      ? assetTemplates.gt.clone(true)
      : (assetTemplates.ae86 ? assetTemplates.ae86.clone(true) : createProceduralCarMesh(THREE, trafficColorPalette[i % trafficColorPalette.length], '#0f172a', useGT));
    if (assetTemplates.ae86 || assetTemplates.gt) {
      tintCarModel(THREE, visual, trafficColorPalette[i % trafficColorPalette.length], '#0f172a');
    }
    grp.add(visual);
    const brakeMat = new THREE.MeshBasicMaterial({ color: '#dc2626' });
    const bL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.08), brakeMat);
    bL.position.set(-0.58, 0.62, 2.15);
    const bR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.08), brakeMat);
    bR.position.set(0.58, 0.62, 2.15);
    grp.add(bL, bR);
    grp.visible = false;
    scene.add(grp);
    trafficPool.push({ group: grp, brakeMat });
  }

  // Pooled Roadside Alpine Pines & Coastal Cliffs
  const pinePool = [];
  const cliffPool = [];
  for (let i = 0; i < MAX_PROP_POOL; i++) {
    const p = assetTemplates.pine ? assetTemplates.pine.clone(true) : createProceduralPine(THREE);
    p.visible = false;
    scene.add(p);
    pinePool.push(p);
  }
  for (let i = 0; i < 14; i++) {
    const c = assetTemplates.cliff ? assetTemplates.cliff.clone(true) : createProceduralCliff(THREE);
    c.visible = false;
    scene.add(c);
    cliffPool.push(c);
  }

  // Finish Gantry Arch
  const finishArch = assetTemplates.arch ? assetTemplates.arch.clone(true) : createProceduralArch(THREE);
  finishArch.visible = false;
  scene.add(finishArch);

  // Alpine Tunnel Arches Pool
  const tunnelPool = [];
  const tunnelWallMat = new THREE.MeshStandardMaterial({ color: '#1e2433', roughness: 0.85, metalness: 0.15 });
  const sodiumLightMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  for (let i = 0; i < MAX_TUNNEL_ARCHES; i++) {
    const tg = new THREE.Group();
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.6, 8.2), tunnelWallMat);
    leftWall.position.set(-ROAD_HALF_WIDTH - 1.2, 3.8, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.6, 8.2), tunnelWallMat);
    rightWall.position.set(ROAD_HALF_WIDTH + 1.2, 3.8, 0);
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 3.5, 1.1, 8.2), tunnelWallMat);
    roofSlab.position.set(0, 7.6, 0);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.8), sodiumLightMat);
    lamp.position.set(0, 7.0, 0);
    tg.add(leftWall, rightWall, roofSlab, lamp);
    tg.visible = false;
    scene.add(tg);
    tunnelPool.push(tg);
  }

  // Boost Bridge Pylons Pool
  const bridgePool = [];
  const pylonMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.55, roughness: 0.35 });
  const boostGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  for (let i = 0; i < MAX_BRIDGE_PYLONS; i++) {
    const bg = new THREE.Group();
    for (const sx of [-ROAD_HALF_WIDTH - 1.0, ROAD_HALF_WIDTH + 1.0]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.65, 12.0, 0.65), pylonMat);
      tower.position.set(sx, 5.2, 0);
      bg.add(tower);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 2.4, 0.45, 0.55), pylonMat);
    cross.position.set(0, 10.6, 0);
    const boostPad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 3.2), boostGlowMat);
    boostPad.position.set(0, 0.06, 0);
    bg.add(cross, boostPad);
    bg.visible = false;
    scene.add(bg);
    bridgePool.push(bg);
  }

  // Pooled 3D Drift Smoke & Spark Particles (InstancedMesh = 1 draw call)
  const particleGeo = new THREE.IcosahedronGeometry(0.16, 0);
  const particleMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  });
  const particleInst = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES_3D);
  particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleInst.frustumCulled = false;
  scene.add(particleInst);

  const pState = Array.from({ length: MAX_PARTICLES_3D }, () => ({
    active: false,
    x: 0, y: -50, z: 0,
    vx: 0, vy: 0, vz: 0,
    life: 0, scale: 1
  }));
  const dummyObj = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < MAX_PARTICLES_3D; i++) {
    dummyObj.position.set(0, -100, 0);
    dummyObj.scale.set(0.001, 0.001, 0.001);
    dummyObj.updateMatrix();
    particleInst.setMatrixAt(i, dummyObj.matrix);
    particleInst.setColorAt(i, tmpColor.set('#e2e8f0'));
  }
  particleInst.instanceMatrix.needsUpdate = true;
  if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;

  function emit3DParticle(x, y, z, vx, vy, vz, hexColor, scale = 1.0) {
    for (let i = 0; i < MAX_PARTICLES_3D; i++) {
      const p = pState[i];
      if (!p.active) {
        p.active = true;
        p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz;
        p.life = 1.0;
        p.scale = scale;
        particleInst.setColorAt(i, tmpColor.set(hexColor));
        if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;
        return;
      }
    }
  }

  // Spline scratch arrays
  const splineX = new Float32Array(RIBBON_STEPS + 1);
  const splineY = new Float32Array(RIBBON_STEPS + 1);
  const splineZ = new Float32Array(RIBBON_STEPS + 1);
  const splineYaw = new Float32Array(RIBBON_STEPS + 1);

  function setRibbonQuad(geo, stepIdx, lx, ly, lz, rx, ry, rz, r, g, b, vCoord = null) {
    const pos = geo.attributes.position.array;
    const col = geo.attributes.color.array;
    const i0 = stepIdx * 6;
    pos[i0] = lx;     pos[i0 + 1] = ly; pos[i0 + 2] = lz;
    pos[i0 + 3] = rx; pos[i0 + 4] = ry; pos[i0 + 5] = rz;
    col[i0] = r;      col[i0 + 1] = g;  col[i0 + 2] = b;
    col[i0 + 3] = r;  col[i0 + 4] = g;  col[i0 + 5] = b;
    if (vCoord !== null && geo.attributes.uv) {
      const uv = geo.attributes.uv.array;
      const u0 = stepIdx * 4;
      uv[u0] = 0; uv[u0 + 1] = vCoord;
      uv[u0 + 2] = 1; uv[u0 + 3] = vCoord;
    }
  }

  let destroyed = false;
  let lastGuardrailImpulse = 0;

  const onResize = () => {
    if (destroyed) return;
    const w = Math.max(1, window.innerWidth || 1280);
    const h = Math.max(1, window.innerHeight || 720);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', onResize, { passive: true });

  function syncState(state) {
    if (destroyed || !state) return;

    const dt = Math.max(0.001, Math.min(state.dt || 0.016, 0.05));
    const segments = state.segments || [];
    const numSegments = segments.length || 1;
    const segLen = state.segmentLength || 200;
    const totalTrackLen = numSegments * segLen;
    const modPos = ((state.position || 0) % totalTrackLen + totalTrackLen) % totalTrackLen;
    const baseSegIdx = Math.floor(modPos / segLen) % numSegments;
    const baseFrac = (modPos % segLen) / segLen;
    const baseSeg = segments[baseSegIdx] || { curve: 0, p1: { world: { y: 0 } } };
    const baseWorldY = (baseSeg.p1?.world?.y || 0) * 0.0045;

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
          emit3DParticle(
            chassisX + sign * 1.05,
            0.65,
            0.2,
            -sign * (2.5 + Math.random() * 3.0),
            1.5 + Math.random() * 2.5,
            5.0 + Math.random() * 4.0,
            '#fde047',
            0.55
          );
        }
      }
      renderedCarX = chassisX;
    }

    // Build 3D curved road spline extending cleanly behind camera (z=+14) through the mountain pass ahead
    let curX = 0;
    let dx = -(baseSeg.curve || 0) * baseFrac * 0.022;
    const BEHIND_STEPS = 4;
    for (let i = 0; i <= RIBBON_STEPS; i++) {
      const forwardIdx = i - BEHIND_STEPS;
      const segIdx = ((baseSegIdx + forwardIdx) % numSegments + numSegments) % numSegments;
      const seg = segments[segIdx] || baseSeg;
      const segY = ((seg.p1?.world?.y || 0) * 0.0045) - baseWorldY;
      splineX[i] = forwardIdx < 0 ? 0 : curX;
      splineY[i] = segY;
      splineZ[i] = -forwardIdx * STEP_Z;
      splineYaw[i] = forwardIdx < 0 ? 0 : -Math.atan2(dx, STEP_Z);

      const stripePhase = Math.floor((baseSegIdx + forwardIdx + 1000) / 3) % 2 === 0;
      const isTunnel = !!seg.tunnel;
      const isBridge = !!seg.bridge;
      const isBoost = !!seg.boost;

      let roadR = stripePhase ? 0.19 : 0.15;
      let roadG = stripePhase ? 0.21 : 0.17;
      let roadB = stripePhase ? 0.27 : 0.22;
      if (isTunnel) {
        roadR *= 0.72; roadG *= 0.72; roadB *= 0.85;
      } else if (isBoost) {
        roadR = stripePhase ? 0.12 : 0.16;
        roadG = stripePhase ? 0.36 : 0.24;
        roadB = stripePhase ? 0.56 : 0.38;
      }

      const curbR = isBridge ? (stripePhase ? 0.96 : 0.22) : (stripePhase ? 0.86 : 0.94);
      const curbG = isBridge ? (stripePhase ? 0.68 : 0.74) : (stripePhase ? 0.15 : 0.95);
      const curbB = isBridge ? (stripePhase ? 0.12 : 0.95) : (stripePhase ? 0.18 : 0.96);

      const gR = isBridge ? 0.07 : (stripePhase ? 0.11 : 0.15);
      const gG = isBridge ? 0.15 : (stripePhase ? 0.26 : 0.32);
      const gB = isBridge ? 0.26 : (stripePhase ? 0.19 : 0.23);

      const x = splineX[i];
      const y = splineY[i];
      const z = splineZ[i];

      const texV = (Math.floor((state.position || 0) / segLen) + forwardIdx) * 0.45;
      setRibbonQuad(roadGeo, i, x - ROAD_HALF_WIDTH, y, z, x + ROAD_HALF_WIDTH, y, z, roadR, roadG, roadB, texV);
      setRibbonQuad(leftCurbGeo, i, x - ROAD_HALF_WIDTH - 0.95, y + 0.03, z, x - ROAD_HALF_WIDTH, y + 0.03, z, curbR, curbG, curbB);
      setRibbonQuad(rightCurbGeo, i, x + ROAD_HALF_WIDTH, y + 0.03, z, x + ROAD_HALF_WIDTH + 0.95, y + 0.03, z, curbR, curbG, curbB);

      const sR = stripePhase ? 0.98 : roadR;
      const sG = stripePhase ? 0.92 : roadG;
      const sB = stripePhase ? 0.74 : roadB;
      setRibbonQuad(stripeGeo, i, x - 0.18, y + 0.05, z, x + 0.18, y + 0.05, z, sR, sG, sB);

      const dropY = isBridge ? y - 8.0 : y - 0.12;
      setRibbonQuad(leftGroundGeo, i, x - 76, dropY - 2.5, z, x - ROAD_HALF_WIDTH - 0.9, y - 0.04, z, gR, gG, gB);
      setRibbonQuad(rightGroundGeo, i, x + ROAD_HALF_WIDTH + 0.9, y - 0.04, z, x + 76, dropY - 2.5, z, gR, gG, gB);

      setRibbonQuad(leftRailGeo, i, x - ROAD_HALF_WIDTH - 1.25, y + 0.35, z, x - ROAD_HALF_WIDTH - 1.25, y + 1.05, z, 0.88, 0.92, 0.96);
      setRibbonQuad(rightRailGeo, i, x + ROAD_HALF_WIDTH + 1.25, y + 1.05, z, x + ROAD_HALF_WIDTH + 1.25, y + 0.35, z, 0.88, 0.92, 0.96);

      if (forwardIdx >= 0) {
        curX += dx;
        dx += (seg.curve || 0) * 0.022;
      }
    }

    for (const g of [roadGeo, leftCurbGeo, rightCurbGeo, stripeGeo, leftGroundGeo, rightGroundGeo, leftRailGeo, rightRailGeo]) {
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
      if (g.attributes.uv) g.attributes.uv.needsUpdate = true;
    }

    // Position Roadside Alpine Props, Cliffs, Tunnel Arches, Bridge Pylons & Finish Arch
    let pineUsed = 0;
    let cliffUsed = 0;
    let tunnelUsed = 0;
    let bridgeUsed = 0;
    let archPlaced = false;

    for (let i = 1; i < RIBBON_STEPS - 2; i++) {
      const forwardIdx = i - BEHIND_STEPS;
      const segIdx = ((baseSegIdx + forwardIdx) % numSegments + numSegments) % numSegments;
      const seg = segments[segIdx];
      if (!seg) continue;

      if (seg.finish && !archPlaced) {
        finishArch.visible = true;
        finishArch.position.set(splineX[i], splineY[i], splineZ[i]);
        finishArch.rotation.y = splineYaw[i];
        archPlaced = true;
      }

      if (seg.tunnel && (segIdx % 5 === 0) && tunnelUsed < MAX_TUNNEL_ARCHES) {
        const tg = tunnelPool[tunnelUsed++];
        tg.visible = true;
        tg.position.set(splineX[i], splineY[i], splineZ[i]);
        tg.rotation.y = splineYaw[i];
      }

      if (seg.bridge && (segIdx % 7 === 0) && bridgeUsed < MAX_BRIDGE_PYLONS) {
        const bg = bridgePool[bridgeUsed++];
        bg.visible = true;
        bg.position.set(splineX[i], splineY[i], splineZ[i]);
        bg.rotation.y = splineYaw[i];
      }

      if (!seg.tunnel && !seg.bridge && (segIdx % 3 === 0) && pineUsed < MAX_PROP_POOL) {
        const side = (segIdx % 2 === 0) ? -1 : 1;
        const p = pinePool[pineUsed++];
        p.visible = true;
        const lat = side * (ROAD_HALF_WIDTH + 3.4 + ((segIdx * 17) % 7));
        p.position.set(splineX[i] + lat, splineY[i] - 0.1, splineZ[i]);
        const s = 0.85 + ((segIdx * 13) % 5) * 0.12;
        p.scale.set(s, s, s);
      }

      if (!seg.tunnel && !seg.bridge && (segIdx % 11 === 0) && cliffUsed < cliffPool.length) {
        const side = (segIdx % 22 === 0) ? -1 : 1;
        const c = cliffPool[cliffUsed++];
        c.visible = true;
        c.position.set(splineX[i] + side * (ROAD_HALF_WIDTH + 19.0), splineY[i] - 1.5, splineZ[i]);
      }
    }

    if (!archPlaced) finishArch.visible = false;
    for (let i = pineUsed; i < pinePool.length; i++) pinePool[i].visible = false;
    for (let i = cliffUsed; i < cliffPool.length; i++) cliffPool[i].visible = false;
    for (let i = tunnelUsed; i < tunnelPool.length; i++) tunnelPool[i].visible = false;
    for (let i = bridgeUsed; i < bridgePool.length; i++) bridgePool[i].visible = false;

    // Position Player Car
    const carDriftYaw = isDrifting ? -steer * 0.28 : -steer * 0.1;
    const carRoll = -steer * 0.08 + lastGuardrailImpulse * 0.14;
    const carPitch = nitroTier > 0 ? 0.045 : (isBraking ? -0.04 : 0);

    playerRoot.position.set(renderedCarX, splineY[BEHIND_STEPS] + 0.04, 0.6);
    playerBodyContainer.rotation.set(carPitch, carDriftYaw, carRoll);

    tailMat.color.set(isBraking ? '#ff1133' : (isDrifting ? '#ff3355' : '#b91c1c'));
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

    // Emit 3D drift smoke & spark particles
    if (!isGameOver && speed > 130 && (isDrifting || Math.abs(steer) > 0.45)) {
      const smokeCol = nitroTier > 0 ? '#fde68a' : '#cbd5e1';
      emit3DParticle(
        renderedCarX - 0.85, 0.24, 2.0,
        (Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 1.2, 4.5 + Math.random() * 3.0,
        smokeCol, 1.15
      );
      emit3DParticle(
        renderedCarX + 0.85, 0.24, 2.0,
        (Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 1.2, 4.5 + Math.random() * 3.0,
        isDrifting ? '#fb7185' : smokeCol, 1.15
      );
    }

    // Update 3D Particle Pool
    let particlesChanged = false;
    for (let i = 0; i < MAX_PARTICLES_3D; i++) {
      const p = pState[i];
      if (!p.active) continue;
      p.life -= dt * 2.1;
      if (p.life <= 0) {
        p.active = false;
        dummyObj.position.set(0, -100, 0);
        dummyObj.scale.set(0.001, 0.001, 0.001);
        dummyObj.updateMatrix();
        particleInst.setMatrixAt(i, dummyObj.matrix);
        particlesChanged = true;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const sc = p.scale * (0.45 + (1.0 - p.life) * 1.2) * Math.min(1, p.life * 2.2);
        dummyObj.position.set(p.x, p.y, p.z);
        dummyObj.scale.set(sc, sc, sc);
        dummyObj.updateMatrix();
        particleInst.setMatrixAt(i, dummyObj.matrix);
        particlesChanged = true;
      }
    }
    if (particlesChanged) {
      particleInst.instanceMatrix.needsUpdate = true;
    }

    // Position Active Traffic Fleet
    const trafficCars = state.trafficCars || [];
    let trafficUsed = 0;
    for (let c = 0; c < trafficCars.length && trafficUsed < MAX_TRAFFIC_POOL; c++) {
      const car = trafficCars[c];
      const relZWorld = ((car.z - modPos) % totalTrackLen + totalTrackLen) % totalTrackLen;
      const stepFloat = (relZWorld / segLen) + BEHIND_STEPS;
      if (stepFloat >= BEHIND_STEPS + 0.4 && stepFloat < RIBBON_STEPS - 1) {
        const s0 = Math.floor(stepFloat);
        const frac = stepFloat - s0;
        const sx = splineX[s0] + (splineX[s0 + 1] - splineX[s0]) * frac;
        const sy = splineY[s0] + (splineY[s0 + 1] - splineY[s0]) * frac;
        const sz = splineZ[s0] + (splineZ[s0 + 1] - splineZ[s0]) * frac;
        const slot = trafficPool[trafficUsed++];
        slot.group.visible = true;
        slot.group.position.set(sx + car.offset * ROAD_HALF_WIDTH, sy + 0.04, sz);
        slot.group.rotation.y = splineYaw[s0];
        slot.brakeMat.color.set(car.braking ? '#ff0033' : '#991b1b');
      }
    }
    for (let i = trafficUsed; i < trafficPool.length; i++) {
      trafficPool[i].group.visible = false;
    }

    // Position Translucent Cyan 3D Rival Ghost Car
    const ghost = state.ghostState;
    if (ghost && ghost.active && Number.isFinite(ghost.zProgress)) {
      const relGhostWorld = ghost.zProgress - (state.position || 0);
      const stepFloat = (relGhostWorld / segLen) + BEHIND_STEPS;
      if (stepFloat >= 1 && stepFloat < RIBBON_STEPS - 1) {
        const clampedStep = Math.max(0, Math.min(RIBBON_STEPS - 2, Math.floor(stepFloat)));
        const frac = Math.max(0, Math.min(1, stepFloat - clampedStep));
        const gx = splineX[clampedStep] + (splineX[clampedStep + 1] - splineX[clampedStep]) * frac;
        const gy = splineY[clampedStep] + (splineY[clampedStep + 1] - splineY[clampedStep]) * frac;
        const gz = splineZ[clampedStep] + (splineZ[clampedStep + 1] - splineZ[clampedStep]) * frac;
        ghostRoot.visible = true;
        ghostRoot.position.set(gx + (ghost.xOffset || 0) * ROAD_HALF_WIDTH, gy + 0.08, gz);
        ghostRoot.rotation.y = splineYaw[clampedStep] - (ghost.yawAngle || 0);
        ghostAura.rotation.z += dt * 3.0;
      } else {
        ghostRoot.visible = false;
      }
    } else {
      ghostRoot.visible = false;
    }

    // Smooth Chase Camera with Dynamic Velocity FOV Dilation & Trauma Shake
    const trauma = state.screenTrauma || 0;
    const reducedMotion = !!state.prefersReducedMotion;
    const shakeAmp = (!reducedMotion && trauma > 0) ? trauma * trauma * 0.55 : 0;
    const shakeX = shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeY = shakeAmp ? (Math.random() - 0.5) * shakeAmp : 0;

    const targetFov = 62 + Math.min(20, (speed / 340) * 12 + nitroTier * 4.5);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();

    const camOffsetX = renderedCarX * 0.72 - steer * 0.85 + shakeX;
    const camOffsetY = splineY[BEHIND_STEPS] + 3.85 + (nitroTier > 0 ? -0.25 : 0) + shakeY;
    const camZ = isGameOver ? 9.6 : 7.8;

    camera.position.set(camOffsetX, camOffsetY, camZ);
    camera.lookAt(
      renderedCarX * 0.55 + splineX[BEHIND_STEPS + 8] * 0.45,
      splineY[BEHIND_STEPS + 6] + 1.35,
      -26
    );

    skyDome.position.copy(camera.position);
    mountainRing.position.set(camera.position.x, camera.position.y - 6, camera.position.z);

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
  return api;
}

const bootstrapPromise = initTougeWebGL();
export default bootstrapPromise;
