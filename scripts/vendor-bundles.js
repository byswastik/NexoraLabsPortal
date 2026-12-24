/**
 * Packs the libraries that only come in many small pieces into one module each (public/vendor/esm/),
 * for the React games that app builders hand out. Run by hand when a version changes:
 *
 *   npm install --ignore-scripts esbuild react@18 three@0.187 @react-three/fiber@8 …   (in <dir>)
 *   node scripts/vendor-bundles.js <dir> [file names, without .mjs, to pack only these]
 *
 * React, three.js and Rapier stay outside: a game must have only one of each, see shared/game-modules.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SHIMS } from '../portal/creator/buildShims.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.resolve(process.argv[2] || '.');
const only = process.argv.slice(3);
const esbuild = createRequire(path.join(from, 'package.json'))('esbuild');

const fileFor = (name) => name.replace(/^@/, '').replace(/\//g, '-');
const OUTSIDE = ['koota', 'effector', 'phaser', 'mobx-react-lite', 'katex', '@mantine/core', '@mantine/hooks', 'framer-motion', 'p5', 'chart.js', '@tsparticles/engine', '@emotion/react', 'swiper', 'i18next', 'pixi.js', '@react-three/drei', '@react-three/rapier', 'leva', 'preact', 'preact/hooks', 'mobx', 'immer', 'miniplex', 'cannon-es', 'three-mesh-bvh', 'vue', '@dnd-kit/core', 'react-dnd', 'xstate', 'react', 'react-dom', 'react/jsx-runtime', 'three', '@dimforge/rapier3d-compat', '@react-three/fiber', 'postprocessing', 'three/addons/loaders/GLTFLoader.js'];

// Drei fetches skies, clouds and fonts from other sites, which a game here may not. These do without:
// the sky of an Environment is painted, and Text is drawn on a small canvas.
const DREI = `
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, Children, isValidElement } from 'react';
import { useThree, useFrame, useLoader } from '@react-three/fiber';
import { Center, ContactShadows } from '@react-three/drei';
export { OrbitControls, MapControls, PointerLockControls, FirstPersonControls, KeyboardControls, useKeyboardControls, PerspectiveCamera,
  OrthographicCamera, CameraShake, Sky, Stars, Sparkles, Html, Float, Billboard, RoundedBox, Line, QuadraticBezierLine, CubicBezierLine,
  CatmullRomLine, Trail, useTrail, ContactShadows, AccumulativeShadows, RandomizedLight, Shadow, SoftShadows, Grid, Center, Edges, Outlines,
  Instances, Instance, Merged, Points, Point, Segments, Segment, shaderMaterial, GradientTexture, Preload, AdaptiveDpr, AdaptiveEvents,
  PerformanceMonitor, Detailed, Box, Circle, Cone, Cylinder, Sphere, Plane, Tube, Torus, TorusKnot, Tetrahedron, Ring, Polyhedron,
  Icosahedron, Octahedron, Dodecahedron, Extrude, Lathe, Capsule, Shape, MeshDistortMaterial, MeshWobbleMaterial, MeshReflectorMaterial,
  MeshTransmissionMaterial, Backdrop, Loader, useProgress, useCursor, Reflector, useTexture, useAnimations, Clone, SpotLight, Hud, View, Stats,
  BakeShadows, ScrollControls, useScroll, Scroll, PresentationControls, Bounds, useBounds, Resize,
  CycleRaycast, DragControls, Select, useSelect, ScreenSpace, ScreenSizer, PositionalAudio, Effects, isWebGL2Available, GradientType, Image, Sampler, useSurfaceSampler, ComputedAttribute,
  MarchingCube, MarchingCubes, MarchingPlane, Decal, Svg, AsciiRenderer, CubeCamera, useCubeCamera, DeviceOrientationControls, FlyControls, TrackballControls, ArcballControls, CameraControls,
  MotionPathControls, useMotion, CubeTexture, useCubeTexture, Texture, Fbx, useFBX, useSpriteLoader, SpriteAnimator, useSpriteAnimator, useDepthBuffer, useAspect, useCamera, Bvh, useBVH, useContextBridge,
  useIntersect, BBAnchor, TrailTexture, useTrailTexture, CurveModifier, MeshRefractionMaterial, MeshDiscardMaterial, PointMaterial, PointMaterialImpl, ScreenQuad, Caustics, SpotLightShadow, ShadowAlpha,
  PointsBuffer, PositionPoint, PositionMesh, InstancedAttribute, createInstances, meshBounds, usePerformanceMonitor, RenderTexture, RenderCubeTexture, Mask, useMask, Fisheye, MeshPortalMaterial, PivotControls,
  TransformControls, useHelper, Helper, GizmoHelper, GizmoViewport, GizmoViewcube, useGizmoContext, Wireframe, useFBO, Fbo, Progress, IsObject } from '@react-three/drei';

const SKIES = { sunset: ['#2b2d5b', '#f08a5d', '#3a2a3a'], dawn: ['#7a9cc6', '#f6c9b0', '#6b5a5e'], night: ['#05070f', '#1b2440', '#06070c'],
  city: ['#7fa3c7', '#dfe6ee', '#5a5f66'], park: ['#6db3f2', '#e4f1fb', '#4f7a3a'], forest: ['#5f8f7a', '#cfe0c8', '#2f4a2a'],
  studio: ['#ffffff', '#c9ccd3', '#5c5f66'], lobby: ['#d9c7ad', '#f3e7d3', '#5b4c3c'], apartment: ['#e9dfd0', '#f6efe4', '#6a5c4c'],
  warehouse: ['#a3a7ad', '#d7dade', '#4b4e53'] };
const paint = (preset) => {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 128);
  const [up, rim, down] = SKIES[preset] || SKIES.city;
  sky.addColorStop(0, up); sky.addColorStop(0.49, rim); sky.addColorStop(0.52, down); sky.addColorStop(1, down);
  c.fillStyle = sky; c.fillRect(0, 0, 256, 128);
  if (preset !== 'night') { const sun = c.createRadialGradient(180, 40, 1, 180, 40, 26); sun.addColorStop(0, '#fff'); sun.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sun; c.fillRect(0, 0, 256, 128); }
  const map = new THREE.CanvasTexture(canvas);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};
export function Environment({ preset = 'city', background = false, environmentIntensity = 1, backgroundIntensity = 1, children }) {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const map = paint(preset);
    const pmrem = new THREE.PMREMGenerator(gl);
    const lit = pmrem.fromEquirectangular(map);
    const before = [scene.environment, scene.background];
    if (background !== 'only') { scene.environment = lit.texture; scene.environmentIntensity = environmentIntensity; }
    if (background) { scene.background = map; scene.backgroundIntensity = backgroundIntensity; }
    return () => { [scene.environment, scene.background] = before; lit.dispose(); pmrem.dispose(); map.dispose(); };
  }, [gl, scene, preset, background, environmentIntensity, backgroundIntensity]);
  return children || null;
}
export const Lightformer = () => null;
export const useEnvironment = ({ preset } = {}) => useMemo(() => paint(preset), [preset]);

export const Stage = ({ children, environment = 'city', intensity = 0.5, shadows = 'contact' }) => <>
  <ambientLight intensity={intensity} /><directionalLight position={[4, 8, 5]} intensity={intensity * 3} castShadow={Boolean(shadows)} />
  <Center>{children}</Center>{shadows ? <ContactShadows position={[0, -1.2, 0]} blur={2} opacity={0.5} /> : null}
  {environment ? <Environment preset={typeof environment === 'string' ? environment : environment.preset} /> : null}</>;

// Puffs instead of the picture Drei loads
export const Clouds = ({ children, limit, range, material, texture, ...props }) => <group {...props}>{children}</group>;
export const Cloud = forwardRef(({ segments = 20, bounds = [5, 1, 1], volume = 6, speed = 0, opacity = 1, color = '#ffffff', seed = 1, fade, growth, smallestVolume, concentrate, texture, material, limit, range, children, ...props }, ref) => {
  const puffs = useMemo(() => { let n = seed * 9301 + 7; const r = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    return Array.from({ length: Math.min(segments, 24) }, () => { const x = r() * 2 - 1; return [[x * bounds[0], (r() * 2 - 1) * bounds[1], (r() * 2 - 1) * bounds[2]], (1.15 - Math.abs(x)) * volume * 0.16 * (0.6 + r() * 0.6)]; }); }, [segments, volume, seed, bounds.join()]);
  return <group ref={ref} {...props}>{puffs.map(([at, size], i) => <mesh key={i} position={at} scale={size}><icosahedronGeometry args={[1, 2]} /><meshLambertMaterial color={color} transparent opacity={opacity * 0.55} depthWrite={false} /></mesh>)}{children}</group>;
});

const words = (children) => Children.toArray(children).filter((c) => typeof c === 'string' || typeof c === 'number').join('');
/** Words in the scene. The size follows troika's: fontSize is the height of a line in the scene's units. */
export const Text = forwardRef(({ children, text, fontSize = 1, color, anchorX = 'center', anchorY = 'middle', maxWidth, textAlign = 'left', lineHeight = 1.2, letterSpacing, font, fontWeight = 600, outlineWidth = 0,
  outlineColor = '#000', outlineOpacity, outlineBlur, strokeWidth, strokeColor, fillOpacity = 1, characters, sdfGlyphSize, onSync, depthOffset, curveRadius, overflowWrap, whiteSpace, direction, ...props }, ref) => {
  const label = String(text ?? words(children));
  const own = Children.toArray(children).find((c) => isValidElement(c));
  const ink = color ?? own?.props?.color ?? '#ffffff';
  const map = useMemo(() => new THREE.CanvasTexture(document.createElement('canvas')), []);
  const size = useMemo(() => {
    const px = 96, canvas = map.image, c = canvas.getContext('2d');
    const look = (fontWeight === 'normal' ? 400 : fontWeight) + ' ' + px + 'px system-ui, sans-serif';
    c.font = look;
    const wide = maxWidth ? (maxWidth / fontSize) * px : Infinity;
    const lines = label.split('\\n').flatMap((row) => { const out = []; let line = ''; for (const word of row.split(' ')) { const next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > wide) { out.push(line); line = word; } else line = next; } return [...out, line]; });
    const edge = Math.max(4, (typeof outlineWidth === 'number' ? outlineWidth / fontSize : parseFloat(outlineWidth) / 100 || 0) * px);
    const step = px * (typeof lineHeight === 'number' ? lineHeight : 1.2);
    canvas.width = Math.max(1, Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width)) + edge * 2));
    canvas.height = Math.ceil(lines.length * step + edge * 2);
    c.font = look; c.textBaseline = 'middle'; c.textAlign = textAlign === 'justify' ? 'left' : textAlign; c.lineJoin = 'round';
    const x = textAlign === 'center' ? canvas.width / 2 : textAlign === 'right' ? canvas.width - edge : edge;
    lines.forEach((l, i) => { const y = edge + step * (i + 0.5); if (outlineWidth) { c.lineWidth = edge * 2; c.strokeStyle = new THREE.Color(outlineColor).getStyle(); c.strokeText(l, x, y); } c.fillStyle = new THREE.Color(ink).getStyle(); c.fillText(l, x, y); });
    map.dispose(); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
    return [(canvas.width / px) * fontSize, (canvas.height / px) * fontSize];
  }, [label, fontSize, ink, maxWidth, textAlign, lineHeight, fontWeight, outlineWidth, outlineColor]);
  useEffect(() => () => map.dispose(), [map]);
  const x = anchorX === 'left' ? size[0] / 2 : anchorX === 'right' ? -size[0] / 2 : typeof anchorX === 'number' ? size[0] / 2 - anchorX : 0;
  const y = /^top/.test(anchorY) ? -size[1] / 2 : /^bottom/.test(anchorY) ? size[1] / 2 : typeof anchorY === 'number' ? -size[1] / 2 + anchorY : 0;
  return <group ref={ref} {...props}><mesh position={[x, y, 0]} scale={[size[0], size[1], 1]}><planeGeometry /><meshBasicMaterial map={map} transparent opacity={fillOpacity} side={THREE.DoubleSide} toneMapped={false} depthWrite={false} /></mesh></group>;
});
export const Text3D = forwardRef(({ size = 1, height, curveSegments, bevelEnabled, bevelSize, bevelThickness, bevelSegments, bevelOffset, letterSpacing, lineHeight, smooth, font, ...props }, ref) => <Text ref={ref} fontSize={size * 1.3} anchorX="left" anchorY="bottom" fontWeight={800} {...props} />);

export const useGLTF = (path) => {
  const gltf = useLoader(GLTFLoader, path);
  return useMemo(() => { const one = (g) => { const nodes = {}, materials = {}; g.scene.traverse((o) => { if (o.name) nodes[o.name] = o; if (o.material?.name) materials[o.material.name] = o.material; }); return Object.assign(g, { nodes, materials }); }; return Array.isArray(gltf) ? gltf.map(one) : one(gltf); }, [gltf]);
};
useGLTF.preload = (path) => useLoader.preload(GLTFLoader, path);
useGLTF.clear = (path) => useLoader.clear(GLTFLoader, path);
useGLTF.setDecoderPath = () => {};
export const Gltf = forwardRef(({ src, ...props }, ref) => <primitive ref={ref} object={useGLTF(src).scene.clone()} {...props} />);
// What asks other sites for tables, matcaps, films or faces: a quiet answer each, so that the game goes on
export const useDetectGPU = () => ({ tier: 2, isMobile: false, fps: 60, gpu: 'unknown', type: 'BENCHMARK' });
export const DetectGPU = ({ children }) => (typeof children === 'function' ? children(useDetectGPU()) : children || null);
const shine = () => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const c = canvas.getContext('2d'); const g = c.createRadialGradient(48, 40, 4, 64, 64, 66);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#a9b1c4'); g.addColorStop(1, '#2b2f3d'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; return map; };
const flat = () => { const map = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); map.needsUpdate = true; return map; };
export const useMatcapTexture = () => useMemo(() => [shine(), '', 1], []);
export const useNormalTexture = () => useMemo(() => [flat(), '', 1], []);
export const MatcapTexture = ({ children }) => children?.(useMatcapTexture()) || null;
export const NormalTexture = ({ children }) => children?.(useNormalTexture()) || null;
export const EnvironmentMap = Environment, EnvironmentCube = Environment, EnvironmentPortal = Environment;
export const useVideoTexture = (src, { start = true, muted = true, loop = true, ...rest } = {}) => { const map = useMemo(() => { const film = Object.assign(document.createElement('video'), { muted, loop, playsInline: true, ...rest });
  if (typeof src === 'string') film.src = src; else film.srcObject = src; const t = new THREE.VideoTexture(film); t.colorSpace = THREE.SRGBColorSpace; return t; }, [src]);
  useEffect(() => { if (start) map.image.play().catch(() => {}); return () => map.image.pause(); }, [map, start]); return map; };
export const VideoTexture = ({ children, src, ...props }) => children?.(useVideoTexture(src, props)) || null;
export const StatsGl = () => null, Splat = () => null, FaceControls = () => null, FaceLandmarker = ({ children }) => children || null, Facemesh = () => null, WebcamVideoTexture = () => null, ScreenVideoTexture = () => null;
`;

const BUNDLES = {
  'react-three-fiber': `export * from '@react-three/fiber';`,
  'react-three-drei': DREI,
  'react-three-rapier': `export * from '@react-three/rapier';`,
  postprocessing: `export * from 'postprocessing';`,
  'react-three-postprocessing': `export * from '@react-three/postprocessing';`,
  zustand: `export * from 'zustand'; export * from 'zustand/middleware'; export { useShallow } from 'zustand/react/shallow'; export { shallow } from 'zustand/shallow'; export { create as default } from 'zustand';`,
  // A made game has no address of its own, so its pages are kept in memory
  'react-router-dom': `import { MemoryRouter, createMemoryRouter } from 'react-router-dom'; export * from 'react-router-dom'; export { MemoryRouter as BrowserRouter, MemoryRouter as HashRouter };
    export const createBrowserRouter = (routes) => createMemoryRouter(routes); export const createHashRouter = createBrowserRouter; export default {};`,
  'react-query': `export * from '@tanstack/react-query';`,
  'radix-ui': `export * from 'radix-ui';`,
  recharts: `export * from 'recharts';`,
  'inkjs-full': `import * as ink from 'inkjs/full'; export * from 'inkjs/full'; export default ink;`,
  sonner: `export * from 'sonner';`,
  'next-themes': `export * from 'next-themes';`
};
const JOBS = { 'inkjs-full': ['inkjs/full'], 'chart.js': ['chart.js'], postprocessing: ['postprocessing'], 'react-three-fiber': ['@react-three/fiber'], 'three-tsl': ['three/tsl'], 'react-three-drei': ['@react-three/drei'], 'react-three-rapier': ['@react-three/rapier'] };
// Small things around a React project, each as its own file. `+` when the package has a default export,
// `=` when it has nothing else.
for (const one of `zod+ date-fns react-hook-form immer @emotion/react @emotion/styled+ styled-components+ @react-spring/web @react-spring/three @use-gesture/react react-dnd react-dnd-html5-backend
  react-dnd-touch-backend @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @dnd-kit/modifiers react-hot-toast+ use-sound+ react-confetti= react-use cmdk vaul embla-carousel-react= input-otp
  react-resizable-panels react-konva mitt= eventemitter3+ bezier-easing= chroma-js= tinycolor2= xstate @xstate/react axios+ react-day-picker maath/random maath/easing maath/misc @hookform/resolvers/zod
  redux react-redux @reduxjs/toolkit mobx mobx-react-lite nanostores @nanostores/react @preact/signals-core @preact/signals @preact/signals-react swr+ use-immer react-use-measure+ react-hotkeys-hook
  react-draggable= react-rnd leva @formkit/auto-animate+ @formkit/auto-animate/react @react-three/cannon react-chessboard react-markdown+ miniplex miniplex-react= gl-matrix poly-decomp= earcut+ rbush=
  kdbush= quickselect= delaunator= fastnoise-lite= open-simplex-noise bitecs javascript-astar= p2-es ecsy tonal marked decimal.js+ big.js+ bignumber.js+ file-saver= jszip= qrcode= html2canvas=
  hotkeys-js= mousetrap= keyboardjs= screenfull= camera-controls= meshline three-spritetext= three-bvh-csg lit ogl littlejsengine excalibur melonjs twgl.js regl= rxjs
  underscore+ ramda roughjs= preact/compat+ rxjs/operators ecctrl= pixi-filters @pixi/sound @pixi/tilemap tweakpane stats-gl= alea=
  @headlessui/react @hello-pangea/dnd react-countup+ react-type-animation react-simple-typewriter react-parallax-tilt= react-modal= react-select+ react-slick= re-resizable react-responsive-masonry+
  react-swipeable react-transition-group react-error-boundary react-intersection-observer react-chartjs-2 qrcode.react react-qr-code= react-confetti-explosion= lottie-web= lottie-react react-joystick-component suspend-react
  its-fine @react-three/csg swiper swiper/react swiper/modules keen-slider= keen-slider/react i18next+ react-i18next js-cookie= dompurify= papaparse= crypto-js= md5= events+ buffer tiny-emitter= ts-pattern tslib
  random-seed= prando= randomcolor= polished color= fraction.js= mathjs katex= short-uuid recoil yup luxon wavesurfer.js= ngraph.path= ngraph.graph= behaviortree= sudoku-gen random-words notistack @mui/material
  popmotion oimo pizzicato= velocity-animate= @mojs/core= ky+ path-browserify= tailwind-variants react-bootstrap react-tsparticles+ tsparticles-slim @tsparticles/react+ @tsparticles/slim @tsparticles/engine html-to-image
  dom-to-image= @tonejs/midi noisejs perlin-noise= maath
  pixi-viewport @pixi/ui boardgame.io/client boardgame.io/react boardgame.io/core boardgame.io/ai boardgame.io/multiplayer honeycomb-grid detect-collisions flatbush= heap-js+ tinyqueue= priorityqueuejs=
  poisson-disk-sampling= @timohausmann/quadtree-js= break_infinity.js= break_eternity.js= three.quarks three-csg-ts three-nebula+ usehooks-ts ahooks react-window react-typed typewriter-effect= lenis= lenis/react+
  an-array-of-english-words= unique-names-generator react-countdown+ react-intl use-local-storage-state= redux-persist redux-persist/integration/react redux-persist/lib/storage= kbar+ prismjs= perfect-freehand+
  tinykeys tunnel-rat= wgpu-matrix flatqueue= chance+ party-js= three-pathfinding navmesh react-use-gesture
  mobx-react koota/react effector effector-react react-colorful culori react-device-detect react-virtuoso @uidotdev/usehooks n8ao gifuct-js @floating-ui/react expr-eval react-flip-toolkit
  signature_pad= react-sketch-canvas react-canvas-draw= dagre= fflate nanoevents invariant= tiny-invariant= fast-deep-equal= remeda ml-matrix+ @stitches/react comlink @mantine/hooks antd vanilla-tilt= split-type=`.split(/\s+/)) {
  const name = one.replace(/[+=]$/, '');
  BUNDLES[fileFor(name)] = `export * from '${name}';${/[+=]$/.test(one) ? `export { default } from '${name}';` : ''}`;
  JOBS[fileFor(name)] = [name];
}
// These have one thing to give, and no names
for (const name of ['phaser-matter-collision-plugin', 'nosleep.js', 'three-custom-shader-material', 'three-custom-shader-material/vanilla', 'react-flip-move', 'compromise']) BUNDLES[fileFor(name)] = `export { default } from '${name}';`;
// Names that other packages go by here, which a second module hands on together with a default
for (const name of ['@hello-pangea/dnd', '@react-spring/web', '@react-three/fiber']) BUNDLES[fileFor(name)] = `export * from '${name}'; export default {};`;
// Older packages do not say which names they hold, so these are written out
for (const [name, names] of Object.entries({
  'js-chess-engine': 'Game moves status getFen move aiMove', pokersolver: 'Hand Game Card', sat: 'Vector V Circle Polygon Box Response isSeparatingAxis pointInCircle pointInPolygon testCircleCircle testPolygonCircle testCirclePolygon testPolygonPolygon',
  '@datastructures-js/priority-queue': 'MinPriorityQueue MaxPriorityQueue PriorityQueue', '@datastructures-js/queue': 'Queue', '@datastructures-js/heap': 'Heap MinHeap MaxHeap', '@datastructures-js/graph': 'Graph DirectedGraph',
  'fast-simplex-noise': 'makeNoise2D makeNoise3D makeNoise4D', 'js-quadtree': 'Box Circle Point QuadTree', 'react-timer-hook': 'useStopwatch useTime useTimer', 'react-katex': 'BlockMath InlineMath',
  'prop-types': 'array bigint bool func number object string symbol any arrayOf element elementType instanceOf node objectOf oneOf oneOfType shape exact checkPropTypes resetWarningCache PropTypes'
})) BUNDLES[fileFor(name)] = `import * as all from '${name}'; const whole = all.default || all; export default whole; ${names.split(' ').map((n) => `export const ${n} = whole.${n};`).join(' ')}`;
// Parts with a look of their own bring it along
const dressed = (name, css, more = '') => `export * from '${name}'; ${more} import css from '${css}'; const s = document.createElement('style'); s.textContent = css; document.head.prepend(s);`;
Object.assign(BUNDLES, {
  'phaser-navmesh': `export { PhaserNavMeshPlugin, PhaserNavMesh, PhaserNavMeshPlugin as default } from 'phaser-navmesh';`,
  'js-sha256': `import all from 'js-sha256'; export const { sha256, sha224 } = all; export default sha256;`,
  // koota/react asks the same heart for four inner things, so koota hands them out as well
  koota: `export * from 'koota'; export { $internal, $relationPair, createQuery, shallowEqual } from './node_modules/koota/dist/${fs.readdirSync(path.join(from, 'node_modules/koota/dist')).find((f) => /^chunk-.*\.js$/.test(f))}';`,
  'react-tooltip': dressed('react-tooltip', 'react-tooltip/dist/react-tooltip.css'),
  'react-simple-keyboard': dressed('react-simple-keyboard', 'react-simple-keyboard/build/css/index.css', `export { default } from 'react-simple-keyboard';`),
  atropos: dressed('atropos', 'atropos/css', `export { default } from 'atropos';`),
  'atropos-react': dressed('atropos/react', 'atropos/css', `export { default } from 'atropos/react';`),
  'mantine-core': dressed('@mantine/core', '@mantine/core/styles.css'),
  'mantine-notifications': dressed('@mantine/notifications', '@mantine/notifications/styles.css'),
  'xyflow-react': dressed('@xyflow/react', '@xyflow/react/dist/style.css'),
  reactflow: dressed('reactflow', 'reactflow/dist/style.css', `export { default } from 'reactflow';`),
  'chakra-ui-react': `export * from '@chakra-ui/react';`,
  // The one before is another library altogether, and most AI tools still write it
  'chakra-ui-react-2': `export * from 'chakra2';`,
  'pixi-react': fs.readFileSync(path.join(root, 'scripts/vendor-src/pixi-react.jsx'), 'utf8'),
  'faker-js-faker': `export { faker, faker as default } from '@faker-js/faker/locale/en';`,
  'highlight.js': `export { default } from 'highlight.js/lib/common';`,
  // Formulas in the browser's own letters: KaTeX's sheet and its sixty font files stay away
  katex: `import all from 'katex'; const own = (o) => ({ output: 'mathml', ...o }); const katex = { ...all, render: (t, el, o) => all.render(t, el, own(o)), renderToString: (t, o) => all.renderToString(t, own(o)) };
    export const { render, renderToString, ParseError, version } = katex; export default katex;`,
  // react-p5 as its games use it, around the p5.js a game has anyway
  'react-p5': `import p5 from 'p5'; import { createElement, useEffect, useRef } from 'react';
    export default function Sketch({ setup, draw, preload, className = '', style = {}, ...rest }) {
      const box = useRef(null), now = useRef({}); now.current = { setup, draw, preload, ...rest };
      useEffect(() => { const one = new p5((p) => { if (preload) p.preload = () => now.current.preload(p); p.setup = () => now.current.setup?.(p, box.current); p.draw = () => now.current.draw?.(p);
        for (const name of Object.keys(rest)) if (typeof rest[name] === 'function') p[name] = (...a) => now.current[name](p, ...a); }, box.current); return () => one.remove(); }, []);
      return createElement('div', { ref: box, className: 'react-p5 ' + className, style }); }`,
  'p5-wrapper-react': `export * from '@p5-wrapper/react'; export { P5Canvas as ReactP5Wrapper } from '@p5-wrapper/react';`
});
for (const part of ['client', 'react', 'core', 'ai', 'multiplayer']) JOBS[`boardgame.io-${part}`] = ['immer']; // an older one than ours
Object.assign(JOBS, { koota: ['koota'], katex: ['katex'], 'mantine-core': ['@mantine/core'], 'mantine-hooks': ['@mantine/hooks'] });
Object.assign(BUNDLES, {
  'react-native-web': `export * from 'react-native-web';`,
  'chart.js': `export * from 'chart.js'; import { Chart, registerables } from 'chart.js'; Chart.register(...registerables); export default Chart;`,
  jotai: `export * from 'jotai'; export * from 'jotai/utils'; export default {};`,
  valtio: `export * from 'valtio'; export * from 'valtio/utils'; export default {};`,
  'react-toastify': `export * from 'react-toastify'; import css from 'react-toastify/dist/ReactToastify.css'; const s = document.createElement('style'); s.textContent = css; document.head.append(s);`,
  // Vue's shop of parts, and Svelte with all its rooms in one file, because they share one memory
  pinia: `export * from 'pinia';`,
  'vue-router': `import { createMemoryHistory } from 'vue-router'; export * from 'vue-router'; export const createWebHistory = () => createMemoryHistory(); export const createWebHashHistory = createWebHistory;`,
  'vueuse-core': `export * from '@vueuse/core';`,
  jsfxr: `import all from 'jsfxr'; export const { sfxr, convert, parameters, Params, SoundEffect, waveforms } = all; export default all;`,
  pako: `import * as all from 'pako'; export * from 'pako'; export default all;`,
  // The parts people take from this shop; the whole of it is 2.4 MB
  'three-stdlib': `export { OrbitControls, MapControls, TrackballControls, FlyControls, PointerLockControls, FirstPersonControls, TransformControls, DragControls, DeviceOrientationControls,
    EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, FilmPass, GlitchPass, OutlinePass, AfterimagePass, HalftonePass, SMAAPass, FXAAShader, CopyShader, VignetteShader, RGBShiftShader, GammaCorrectionShader,
    GLTFLoader, FBXLoader, OBJLoader, MTLLoader, STLLoader, RGBELoader, SVGLoader, FontLoader, TextGeometry, SimplexNoise, ImprovedNoise, Sky, Water, Reflector, Refractor, Lensflare, LensflareElement,
    RoundedBoxGeometry, ConvexGeometry, DecalGeometry, ParametricGeometry, MarchingCubes, mergeBufferGeometries, mergeVertices, mergeBufferAttributes, toCreasedNormals, Line2, LineGeometry, LineMaterial, LineSegments2,
    LineSegmentsGeometry, SkeletonUtils, CSS2DRenderer, CSS2DObject, CSS3DRenderer, CSS3DObject, MeshSurfaceSampler, RoomEnvironment, Lut, Capsule, Octree, OBB, GPUComputationRenderer, Gyroscope } from 'three-stdlib';`,
  // three.js for WebGPU. It shares three's own classes with the rest of the game
  'three-tsl': `export * from ${JSON.stringify(path.join(from, 'node_modules/three/build/three.tsl.js'))};`,
  'three-webgpu': `export * from ${JSON.stringify(path.join(from, 'node_modules/three/build/three.webgpu.js'))};`,
  svelte: ['', 'store', 'transition', 'animate', 'easing', 'motion', 'legacy', 'reactivity', 'reactivity/window', 'events', 'internal/client', 'attachments'].map((p) => `export * as ${p.replace(/\//g, '_') || 'main'} from 'svelte${p && '/'}${p}';`).join(' ') + " import 'svelte/internal/init-operations'; import 'svelte/internal/flags/legacy';",
  // As with React Router: a made game has no address of its own
  wouter: `export * from 'wouter';`
});


const outside = (own) => ({
  name: 'outside',
  setup(build) {
    build.onResolve({ filter: /use-browser-location(?:\.js)?$/ }, () => ({ path: 'address', namespace: 'address' }));
    build.onLoad({ filter: /.*/, namespace: 'address' }, () => ({ resolveDir: from, contents: `import { memoryLocation } from 'wouter/memory-location'; const m = memoryLocation({ path: '/' }); export const useBrowserLocation = m.hook; export const navigate = m.navigate; export const useSearch = m.searchHook; export const usePathname = () => m.hook()[0]; export const useHistoryState = () => undefined; export const useLocationProperty = (f) => f();` }));
    const all = OUTSIDE.filter((n) => !own.includes(n));
    build.onResolve({ filter: /.*/ }, (a) => {
      if (a.pluginData === 'real') return { path: a.path, external: true };
      const name = a.path === 'react-dom/client' ? 'react-dom' : a.path;
      if (!all.includes(name)) return undefined;
      return a.kind === 'require-call' ? { path: name, namespace: 'required' } : { path: name, external: true };
    });
    // Pixi for React is made for React 19's inner engine. The one of React 18 asks a few things in the older way
    build.onLoad({ filter: /@pixi[\\/]react[\\/]lib[\\/]helpers[\\/]createReconciler\.mjs$/ }, () => ({ resolveDir: path.join(from, 'node_modules/react-konva'), contents: `import Reconciler from 'react-reconciler';
      export const createReconciler = (c) => Object.assign(Reconciler({ ...c, prepareUpdate: () => [], commitUpdate: (it, payload, type, before, after) => c.commitUpdate(it, type, before, after),
        getCurrentEventPriority: c.resolveUpdatePriority }), { injectIntoDevTools() {} });` }));
    build.onResolve({ filter: /^effector\/effector\.mjs$/ }, () => ({ path: 'effector', external: true }));
    build.onResolve({ filter: /^\.\/chunk-/ }, (a) => (/koota[\\/]dist[\\/]react\.js$/.test(a.importer) ? { path: 'koota', external: true } : undefined));
    build.onResolve({ filter: /^react-reconciler\/constants/ }, () => ({ path: path.join(from, 'node_modules/react-konva/node_modules/react-reconciler/constants.js') }));
    // three.js keeps its classes in one file and a few inner helpers beside them, which "three" does not hand out
    build.onResolve({ filter: /three\.core\.js$/ }, (a) => (a.namespace === 'core' ? undefined : { path: 'core', namespace: 'core' }));
    build.onLoad({ filter: /.*/, namespace: 'core' }, () => ({ resolveDir: from, contents: `export * from 'three'; export { generateUUID, floorPowerOfTwo, yieldToMain, RAD2DEG, ReversedDepthFuncs, getByteLength, isTypedArray } from ${JSON.stringify(path.join(from, 'node_modules/three/build/three.core.js'))};` }));
    if (!own.includes('three/tsl')) build.onResolve({ filter: /three\.tsl\.js$/ }, () => ({ path: 'three/tsl', external: true }));
    // Older packages say require('react'), which a module cannot
    build.onLoad({ filter: /.*/, namespace: 'required' }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)};${/^(?:react(?:-dom)?|katex|phaser)$/.test(a.path) ? `export { default } from ${JSON.stringify(a.path)};` : ''}`, resolveDir: from, pluginData: 'real' }));
  }
});

const pack = async ([name, contents]) => {
  const built = await esbuild.build({
    stdin: { contents, resolveDir: from, loader: 'jsx' }, bundle: true, format: 'esm', minify: true, target: 'es2020', jsx: 'automatic', legalComments: 'none', loader: { '.css': 'text' },
    define: { 'process.env.NODE_ENV': '"production"', __VUE_PROD_DEVTOOLS__: 'false' }, conditions: ['browser', 'production', 'module', 'import'], plugins: [outside(JOBS[name] || [])], logLevel: 'warning', metafile: true,
    outfile: path.join(root, 'public/vendor/esm', `${name}.mjs`)
  });
  const out = Object.values(built.metafile.outputs)[0];
  // An older package has no names a module could pass on by itself, so they are asked for one by one
  const passed = !contents.includes('NAMED') && !out.exports.some((n) => n !== 'default') && /^export \* from '([^']+)';/.exec(contents)?.[1];
  if (passed) {
    let named = {};
    try { named = createRequire(path.join(from, 'package.json'))(passed === 'buffer' ? 'buffer/' : passed); } catch (e) { console.log(name, 'keeps its names to itself:', String(e.message).split('\n')[0]); }
    const names = Object.keys(named).filter((n) => /^[A-Za-z_$][\w$]*$/.test(n) && n !== 'default' && n !== '__esModule');
    if (names.length) return pack([name, `/* NAMED */ import * as all from '${passed}'; ${names.map((n, i) => `const n${i} = all.${n}; export { n${i} as ${n} };`).join(' ')}${contents.includes('{ default }') ? '' : `export { default } from '${passed}';`}${contents.replace(/^export \* from '[^']+';/, '')}`]);
  }
  console.log(name, Math.round(out.bytes / 1024), 'KB, needs', [...new Set(out.imports.map((i) => i.path))].join(' ') || 'nothing', out.exports.length ? '' : 'AND HANDS OUT NOTHING');
};
await Promise.all(Object.entries(BUNDLES).filter(([name]) => !only.length || only.includes(name)).map(pack));

if (only.length) process.exit();

// The compilers for .vue and .svelte files, for makers only, see portal/creator/buildComponents.js
await Promise.all([['vue', `export { parse, compileScript, compileTemplate, compileStyle } from '@vue/compiler-sfc/dist/compiler-sfc.esm-browser.js';`], ['svelte', `export { compile, compileModule } from 'svelte/compiler';`]].map(([kind, contents]) => esbuild.build({
  stdin: { contents, resolveDir: from }, bundle: true, format: 'esm', minify: true, target: 'es2020', legalComments: 'none', logLevel: 'warning', define: { 'process.env.NODE_ENV': '"production"' },
  outfile: path.join(root, 'public/vendor/maker', `${kind}-compiler.mjs`)
})));

// The same words for Supabase as a plain script gets them, and as a built project does
fs.writeFileSync(path.join(root, 'public/vendor/own/supabase.js'), `/** Written by scripts/vendor-bundles.js: NexoraPlay's own stand-in for Supabase, see portal/creator/buildShims.js. */\nglobalThis.supabase = (function () { var exports = {};${SHIMS['@supabase/supabase-js'].code}return exports; })();\n`);

// NexoraPlay's own stand-in for the older Firebase, as one plain script
const own = await esbuild.build({ entryPoints: [path.join(root, 'scripts/vendor-src/firebase-compat.js')], bundle: true, format: 'iife', minify: true, target: 'es2020', outfile: path.join(root, 'public/vendor/own/firebase-compat.js'), metafile: true, logLevel: 'warning' });
console.log('firebase-compat', Math.round(Object.values(own.metafile.outputs)[0].bytes / 1024), 'KB');
