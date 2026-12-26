/**
 * What an AI tool hands over becomes a game: chat answers, React components, projects, archives.
 * Also the stand-ins for the parts of the browser a game's frame does not have.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zipped } from './lib/zip.js';
import { leftOut, prepareGame, readFiles } from '../portal/creator/prepareGame.js';
import { loadCompiler } from '../portal/creator/buildComponents.js';
import { buildGame, iconFor, loadBabel, loadIcons } from '../portal/creator/buildGame.js';
import { SHIMS } from '../portal/creator/buildShims.js';
import { loadDaisy, loadMoves, loadTailwind, modernOpacity, themeFrom } from '../portal/creator/buildStyles.js';
import { bestIn, keepsBest } from '../portal/creator/savedBest.js';
import { nameFromFile, toolOf } from '../portal/creator/takeGame.js';
import { LINE_MARK, brokenLine, STAND_INS_SCRIPT, tidySave, withSavedState, saveSlotFor } from '../portal/cartridge/browserStandIns.js';
import { fingerFor, fitFor, growFor, keysInGame, paceFor, readsTouch, shareOf } from '../portal/cartridge/gameControls.js';
import { ownSounds } from '../portal/cartridge/ownSounds.js';
import { drawPicture, ownPictures } from '../portal/cartridge/ownPictures.js';
import { makerKits } from '../portal/cartridge/makerKits.js';
import { pagesOf, tidyPlace } from '../portal/cartridge/morePages.js';
import { compileSandboxedCartridge, extractCartridgeTitle, gameAsFile, validateCartridgeHtml } from '../portal/cartridge/cartridgeValidator.js';
import { normalizeCdnLibraries } from '../shared/cdn-libraries.js';
import { inlineFonts, inlineModules } from '../portal/cartridge/libraryLoader.js';
import { validateEdgeCartridgeHtml } from '../functions/api/cart/[[id]].js';
import { GROUPS, inWords, lately, rememberSmall, STARTERS, starterFor } from '../portal/creator/starters.js';
import { SMALL_SCORES } from '../shared/small-scores.js';
import { remixRequest } from '../portal/creator/RemixSheet.js';
import { readSurely } from '../portal/creator/gamesApi.js';
import { qrMatrix } from '../portal/utils/qr.js';
import { GAME_MODULES, moduleForUrl } from '../shared/game-modules.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const maker = path.join(root, 'public/vendor/maker');
const text = (p) => fs.readFileSync(path.join(maker, p), 'utf8');

const box = vm.createContext({ console });
Object.assign(box, { globalThis: box, window: box, self: box });
vm.runInContext(text('babel.min.js'), box);
loadBabel(box.Babel);
for (const kind of ['vue', 'svelte']) loadCompiler(kind, await import(path.join(maker, `${kind}-compiler.mjs`)));
loadIcons(JSON.parse(text('lucide-icons.json')));
const { compile } = await import(path.join(maker, 'tailwind/lib.mjs'));
loadTailwind({ compile, theme: text('tailwind/theme.css'), preflight: text('tailwind/preflight.css') });
loadMoves(text('tailwind/animate.css'));
loadDaisy(JSON.parse(text('tailwind/daisyui.json')));

let passed = 0;
async function check(name, fn) {
  try {
    await fn();
  } catch (err) {
    console.error(`  ✘ ${name}`);
    throw err;
  }
  passed += 1;
  console.log(`  ✔ ${name}`);
}
const fails = async (input) => prepareGame(input).then(() => assert.fail('should be refused'), (e) => e);
/** Real bytes, so that the reader is tested too. */
const zip = (files) => new File([zipped(files)], 'space-dodger (2).zip', { type: 'application/zip' });
const PAGE = '<!DOCTYPE html>\n<html><head><title>Orbit</title></head><body><canvas></canvas><script>let a = 1;</script></body></html>';

console.log('What an AI tool hands over');

await check('a plain page is left exactly as it is', async () => {
  assert.equal((await prepareGame({ text: PAGE })).html, PAGE);
});

await check('a whole chat answer: the page is taken out of it', async () => {
  const { html } = await prepareGame({ text: `Sure! Here is the game:\n\n\`\`\`html\n${PAGE}\n\`\`\`\n\nWant me to add sound?\n\n\`\`\`bash\nnpx serve\n\`\`\`` });
  assert.equal(html, PAGE);
  assert.equal((await prepareGame({ text: `Here you go:\n${PAGE}\nHave fun!` })).html, PAGE, 'also when the fences got lost');
  assert.equal((await prepareGame({ text: `${PAGE}\n\`\`\`\nHow to play: arrows` })).html, PAGE);
});

await check('an answer with three files becomes one page', async () => {
  const { html } = await prepareGame({ text: '**index.html**\n```html\n<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><script src="script.js"></script></body></html>\n```\n**style.css**\n```css\nbody { color: tomato; }\n```\n**script.js**\n```javascript\nconst end = "</script>";\n```' });
  assert.match(html, /<style>\s*body \{ color: tomato; \}\s*<\/style>/);
  assert.match(html, /const end = "<\\\/script>";/);
  assert.ok(!/href="style\.css"|src="script\.js"/.test(html));
});

await check('a React component plays: compiled, mounted, styled, with its icons', async () => {
  const { html, title } = await prepareGame({ text: `"use client"
import React, { useState } from 'react';
import { Play, Github as Mark } from 'lucide-react';
import { Card } from '@/components/ui/card';
interface P { x: number }
export default function SnakeRush() {
  const [p] = useState<P>({ x: 1 });
  return <div className="min-h-screen bg-slate-900 p-4 hover:bg-black"><h1>Snake Rush</h1><Card>{p.x}</Card><Play size={20}/><Mark/></div>;
}` });
  assert.equal(title, 'Snake Rush');
  assert.match(html, /\.p-4 \{/);
  assert.match(html, /\.rounded-lg \{/, 'the card brings its own look');
  assert.match(html, /import \* as \w+ from "react"/);
  assert.match(html, /"Play":\[\[/);
  assert.match(html, /"Github":\[\[/, 'an icon that no longer exists gets a drawing too');
  assert.ok(!/interface P|useState<P>/.test(html), 'types are gone');
  const script = /<script type="module">([\s\S]*?)<\/script>/.exec(html)[1];
  new vm.Script(script.replace(/^import .*$/gm, '')); // it can be read
});

await check('a component without its import lines or its export', async () => {
  const { html } = await prepareGame({ text: 'const Tile = ({ n }) => <b>{n}</b>;\nconst MemoryGame = () => {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}><Tile n={n} /></button>;\n};' });
  assert.match(html, /exports\.default = /);
  assert.match(html, /require\("react"\)/);
});

await check('class names given later win, as with tailwind-merge', () => {
  const module = { exports: {} };
  new Function('module', 'exports', SHIMS.clsx.code)(module, module.exports);
  const { cn, clsx } = module.exports;
  assert.equal(cn('bg-white p-6 text-sm text-slate-950 rounded-lg', { 'bg-white/5': true, hidden: false }, 'text-white'), 'p-6 text-sm rounded-lg bg-white/5 text-white');
  assert.equal(cn('hover:bg-red-500 border border-white/10', 'bg-blue-500 border-red-500'), 'hover:bg-red-500 border bg-blue-500 border-red-500');
  assert.equal(clsx('a', ['b', { c: 1, d: 0 }]), 'a b c');
});

await check('a page with Babel, Tailwind and Lucide from a CDN', async () => {
  const { html } = await prepareGame({ text: `<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"></script><script>tailwind.config = { theme: { extend: { colors: { neon: { 500: '#0ff' } }, keyframes: { pop: { '0%': { opacity: 0 } } }, animation: { pop: 'pop 1s infinite' } } } }</script><script src="https://unpkg.com/lucide@latest"></script></head>
<body class="bg-black/50 animate-pop"><i data-lucide="rotate-ccw"></i><div id="root"></div><script src="https://unpkg.com/react@18/umd/react.production.min.js"></script><script src="https://unpkg.com/@babel/standalone/babel.min.js"></script><script type="text/babel">const App = () => <p className="text-neon-500">hi</p>;
ReactDOM.createRoot(document.getElementById('root')).render(<App />);</script><script>lucide.createIcons();</script></body></html>` });
  assert.ok(!/tailwindcss\.com"|babel\.min|text\/babel|tailwind\.config/.test(html));
  assert.match(html, /React\.createElement\("p"/);
  assert.match(html, /--color-neon-500: #0ff/);
  assert.match(html, /@keyframes pop/);
  assert.match(html, /"rotate-ccw":\[\[/);
});

await check('a game\'s own "* { padding: 0 }" does not win over its Tailwind classes', async () => {
  const { html } = await prepareGame({ text: '<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"></script><style>* { padding: 0; }</style></head><body class="p-4"></body></html>' });
  assert.ok(!/@layer (?:base|utilities)/.test(html), 'version 3 pages get styles without layers');
});

await check('old opacity classes are translated', () => {
  assert.equal(modernOpacity('class="bg-black bg-opacity-50 p-2"').replace(/\s+/g, ' '), 'class="bg-black/50 p-2"');
  assert.equal(modernOpacity("'bg-red-500 hover:bg-opacity-75'"), "'bg-red-500 hover:bg-red-500/75'");
  assert.match(themeFrom({ theme: { extend: { fontFamily: { game: ['Press Start 2P', 'monospace'] }, colors: { ink: { DEFAULT: '#111' } } } } }), /--font-game: "Press Start 2P", monospace;[\s\S]*|--color-ink: #111/);
});

await check('a whole project: folders, TypeScript, styles, pictures', async () => {
  const { html } = await prepareGame({ files: [
    { name: 'index.html', text: '<!DOCTYPE html><html><head></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>' },
    { name: 'src/main.tsx', text: "import { createRoot } from 'react-dom/client';\nimport App from './App';\nimport './index.css';\ncreateRoot(document.getElementById('root')!).render(<App />);" },
    { name: 'src/App.tsx', text: "import hero from './assets/hero.png';\nimport { speed } from '@/lib/speed';\nexport default function App() { return <img className='p-8' alt={String(speed)} src={hero} />; }" },
    { name: 'src/lib/speed.ts', text: 'export const speed: number = 7;' },
    { name: 'src/index.css', text: '@tailwind base;\n@tailwind utilities;\nbody { margin: 3px; }' },
    { name: 'src/assets/hero.png', dataUrl: 'data:image/png;base64,AAAA' }
  ] });
  for (const piece of ['data:image/png;base64,AAAA', 'speed = 7', 'margin: 3px', '.p-8 {']) assert.ok(html.includes(piece), piece);
  assert.ok(!html.includes('src="/src/main.tsx"'));
});

await check('files a game asks for while it runs, and a finished build', async () => {
  const file = (name, body) => ({ name, ...(typeof body === 'string' ? { text: body } : body) });
  const png = (x) => ({ dataUrl: `data:image/png;base64,${x}` });
  const { html } = await prepareGame({ files: [
    file('index.html', '<!DOCTYPE html><html><head></head><body><img src="logo.png"><script src="game.js"></script></body></html>'),
    file('game.js', "for (let i = 1; i < 3; i++) load.image('c' + i, `cards/${i}.png`); load.json('l', 'levels.json');"),
    file('logo.png', png('LOGO')), file('cards/1.png', png('ONE1')), file('cards/2.png', png('TWO2')), file('levels.json', '["\u00fc"]'), file('notes.txt', 'never asked for')
  ] });
  const list = JSON.parse(/var files=(\{.*?\}),names/.exec(html)[1]);
  assert.deepEqual(Object.keys(list), ['cards/1.png', 'cards/2.png', 'levels.json']);
  assert.equal(Buffer.from(list['levels.json'].split(',')[1], 'base64').toString('utf8'), '["\u00fc"]');
  assert.ok(html.indexOf('var files=') < html.indexOf('load.image'), 'the list comes before the game');
  assert.match(html, /<img src="data:image\/png;base64,LOGO">/);
  const built = await readFiles([zip([['dist/index.html', '<!doctype html><html><head><script type="module" crossorigin src="/assets/index-a1.js"></script></head><body></body></html>'], ['dist/assets/index-a1.js', 'document.title = "x";']])]);
  assert.match((await prepareGame({ files: built })).html, /<script type="module">\s*document\.title = "x";/);
  assert.deepEqual((await readFiles([zip([['g/index.html', PAGE], ['g/dist/index.html', PAGE]])])).map((f) => f.name), ['index.html']);
});

await check('what an app builder hands out: router, store, 3D parts, its own buttons', async () => {
  const dir = path.join(root, 'tests/fixtures/games/app-builder');
  const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
  const { html } = await prepareGame({ files: await readFiles([zip(files.map((f) => [`orb-garden-main/${f.replace(/\\/g, '/')}`, fs.readFileSync(path.join(dir, f), 'utf8')]))]) });
  const imports = [...html.matchAll(/^import \* as \w+ from "([^"]+)";$/gm)].map((m) => m[1]);
  for (const name of ['@react-three/fiber', '@react-three/drei', 'react-router-dom', 'radix-ui', 'zustand', 'sonner']) assert.ok(imports.includes(name), name);
  for (const name of imports) assert.ok(GAME_MODULES[name], `${name} is a library we keep`);
  assert.match(html, /\.animate-rise \{/, 'the project\'s own animation');
  assert.match(html, /\.bg-primary \{/);
});

await check('a Next.js page: parts fetched later, its picture, font and link', async () => {
  const { html } = await prepareGame({ files: [
    { name: 'app/page.tsx', text: '"use client"\nimport dynamic from "next/dynamic"\nimport Image from "next/image"\nimport { Inter } from "next/font/google"\nimport { useGLTF } from "@react-three/drei"\nconst inter = Inter({ subsets: ["latin"] })\nconst Scene = dynamic(() => import("@/components/scene"), { ssr: false })\nexport default function Page() { return <main className={`p-6 ${inter.className}`}><Scene/><Image src="/a.png" alt=""/></main> }' },
    { name: 'app/layout.tsx', text: 'import "./globals.css"\nexport default function Layout({ children }) { return <html><body>{children}</body></html> }' },
    { name: 'app/globals.css', text: '@import "tailwindcss";\nmain { color: tomato; }' },
    { name: 'components/scene.tsx', text: 'export default function Scene() { return <canvas id="maze"/> }' }
  ] });
  assert.match(html, /Promise\.resolve\(\)\.then\(\(\)=>require\("components\/scene\.tsx"\)\)/);
  for (const piece of ['color: tomato', '.p-6 {', '"next/dynamic"(module', 'id: "maze"']) assert.ok(html.includes(piece), piece);
});

await check('icons of other sets, shadcn parts that open, messages', async () => {
  const { html } = await prepareGame({ text: `import { useState } from "react"
import { HelpCircle } from "lucide-react"
import { FaVolumeMute, FaRedo as Again } from "react-icons/fa"
import { GiJewelCrown } from "react-icons/gi"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
export default function TileGame() { const { toast } = useToast(); const [n] = useState(0); return <div className="p-4" onClick={() => toast({ title: "Hi" })}><HelpCircle/><FaVolumeMute/><Again/><GiJewelCrown/><Dialog><DialogContent>{n}</DialogContent></Dialog></div> }` });
  for (const name of ['HelpCircle', 'FaVolumeMute', 'FaRedo', 'GiJewelCrown']) assert.ok(html.includes(`"${name}":[[`), `${name} has a drawing`);
  const icons = JSON.parse(text('lucide-icons.json'));
  assert.deepEqual(iconFor('FaVolumeMute', icons), icons.VolumeX);
  assert.deepEqual(iconFor('GiJewelCrown', icons), icons.Crown);
  assert.equal(iconFor('SiNothingLikeThis', icons)[0][0], 'circle');
  assert.match(html, /\.max-w-lg \{/, 'the window brings its own look');
});

await check('a script without a page gets one, with its canvas and its library', async () => {
  const one = (await prepareGame({ text: "const canvas = document.getElementById('gameCanvas');\nconst ctx = canvas.getContext('2d');" })).html;
  assert.match(one, /<canvas id="gameCanvas"/);
  const two = (await prepareGame({ text: 'function setup() { createCanvas(400, 400); }\nfunction draw() { background(0); }' })).html;
  assert.match(two, /src="\/vendor\/classic\/p5\.min\.js"/);
});

await check('what cannot work is said, with the name of the thing', async () => {
  assert.deepEqual({ ...await fails({ text: "import { DataGrid } from 'ag-grid-react';\nexport default () => <DataGrid />;" }) }, { code: 'needs_library', params: { name: 'ag-grid-react' } });
  assert.deepEqual({ ...await fails({ text: '<!DOCTYPE html><html><body><script src="game.js"></script></body></html>' }) }, { code: 'needs_file', params: { name: 'game.js' } });
  const cut = await fails({ text: "import React from 'react';\nexport default function A() {\n  return <div>\n    <b>" });
  assert.equal(cut.code, 'code_broken');
  assert.equal(cut.params.line, 4);
  assert.equal((await fails({ text: 'Can you make me a game about cats?' })).code, 'not_playable');
  const texts = {};
  for (const lang of ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja']) texts[lang] = (await import(`../portal/utils/locales/${lang}.js`)).default;
  for (const [lang, t] of Object.entries(texts)) for (const key of ['needs_library', 'needs_file', 'code_broken', 'bad_zip', 'too_big', 'try_again', 'not_playable']) assert.ok(t.creator[key], `${lang} ${key}`);
});


await check('a .zip is opened, its outer folder and its clutter left out', async () => {
  const files = await readFiles([zip([['dodger/index.html', PAGE], ['dodger/js/a.js', 'let b = 2;', true], ['dodger/node_modules/x/i.js', 'no'], ['dodger/package.json', '{}'], ['dodger/pic.png', 'abc']])]);
  assert.deepEqual(files.map((f) => f.name), ['index.html', 'js/a.js', 'pic.png']);
  assert.equal(files[0].text, PAGE);
  assert.equal(files[2].dataUrl, 'data:image/png;base64,YWJj');
  assert.equal((await readFiles([new File(['nonsense'], 'a.zip')]).catch((e) => e)).code, 'bad_zip');
});

await check('a project gets the major of a library it was written for', async () => {
  const main = "import Phaser from 'phaser';\nimport { animate } from 'animejs';\nnew Phaser.Game({});";
  const built = async (list) => {
    const files = await readFiles([zip([['g/index.html', '<html><head><title>G</title></head><body><script type="module" src="/src/main.js"></script></body></html>'], ['g/src/main.js', main], ['g/package.json', JSON.stringify(list)]])]);
    return (await prepareGame({ files })).html;
  };
  const four = await built({ dependencies: { phaser: '^4.0.0' } });
  assert.ok(four.includes('from "phaser@4"') && four.includes('from "animejs@4"'));
  const three = await built({ dependencies: { phaser: '~3.90.0', animejs: '^3.2.2' } });
  assert.ok(three.includes('from "phaser"') && three.includes('from "animejs"'));
  assert.ok((await built({})).includes('from "phaser"'), 'nothing said: the one AI tools know best');
  assert.equal(moduleForUrl('https://esm.sh/phaser@4.1.0'), 'phaser@4');
  assert.equal(moduleForUrl('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.webgpu.js'), 'three/webgpu');
});

await check('React 18 answers to what React 19 added', () => {
  const box = vm.createContext({ console, setTimeout });
  Object.assign(box, { window: box, self: box, globalThis: box });
  vm.runInContext(fs.readFileSync(path.join(root, 'public/vendor/classic/react.min.js'), 'utf8'), box);
  const said = vm.runInContext(`(() => {
    const { createContext, createElement, cloneElement, use, memo } = React;
    const Skin = createContext(1), Box = () => null, ref = { current: null };
    const boxed = createElement(Box, { ref }), form = createElement('form', { action() {}, id: 'f' });
    let waits = false; const later = Promise.resolve(1); try { use(later); } catch (e) { waits = e === later; }
    return [createElement(Skin, { value: 2 }).type === Skin.Provider, createElement(Skin, null, (v) => v).type === Skin, boxed.props.ref === ref && !boxed.ref, cloneElement(createElement(memo(Box)), { ref }).props.ref === ref,
      createElement('i', { ref }).ref === ref, typeof form.props.onSubmit === 'function' && !('action' in form.props), waits];
  })()`, box);
  assert.deepEqual([...said], Array(7).fill(true));
});

await check('icon sets other than Lucide are drawn with it', async () => {
  const { html } = await prepareGame({ files: [
    { name: 'App.jsx', text: "import { PlayIcon } from '@heroicons/react/24/solid'; import { IconPlayerPause } from '@tabler/icons-react'; import { SpeakerSlash } from '@phosphor-icons/react'; export default function App() { return <><PlayIcon /><IconPlayerPause /><SpeakerSlash /></>; }" }
  ] });
  const all = JSON.parse(text('lucide-icons.json'));
  for (const [name, drawn] of [['PlayIcon', 'Play'], ['IconPlayerPause', 'Pause'], ['SpeakerSlash', 'VolumeX']]) assert.ok(html.includes(`"${name}":${JSON.stringify(all[drawn])}`), name);
});

await check('files name the game only when their name says something', () => {
  assert.equal(toolOf('<script type="importmap">{"imports":{"react":"https://aistudiocdn.com/react@19"}}</script>'), 'gemini');
  assert.equal(toolOf('<meta name="author" content="Lovable"><img src="/lovable-uploads/a.png">'), 'lovable');
  assert.equal(toolOf('import { base44 } from "@/api/base44Client"; import { createClient } from "@base44/sdk";'), 'base44');
  assert.equal(toolOf('import { useRorkAgent } from "@rork-ai/toolkit-sdk";'), 'rork');
  assert.equal(toolOf('<img src="https://files.manuscdn.com/a.png">'), 'manus');
  assert.equal(toolOf('const room = new WebsimSocket();'), 'websim');
  assert.equal(toolOf('<script>const claude = 1; bolt();</script>'), '', 'no sign, no guess');
  assert.equal(nameFromFile('space-dodger (2).zip'), 'space dodger');
  for (const dull of ['index.html', 'App.tsx', 'download (3).html', 'game.js']) assert.equal(nameFromFile(dull), '', dull);
});

await check('modules come with everything they import, and nothing else', async () => {
  const real = globalThis.fetch;
  const read = [];
  globalThis.fetch = async (url) => {
    const file = path.join(root, 'public', new URL(url).pathname);
    read.push(new URL(url).pathname);
    return { ok: fs.existsSync(file), text: async () => fs.readFileSync(file, 'utf8') };
  };
  try {
    const html = await inlineModules('<script type="importmap">{"imports":{"phaser":"x"}}</script><script type="module">import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js"; const s = "tone";</script>', 'https://x.example');
    assert.ok(read.includes('/vendor/three.module.min.js') && read.includes('/vendor/three-addons/shaders/CopyShader.js'));
    assert.ok(!read.some((r) => /phaser|tone/.test(r)));
    assert.match(html, /from \\"three\/addons\/shaders\/CopyShader\.js\\"/);
    read.length = 0;
    await inlineModules('<script type="importmap">{}</script><script type="module">import {createRoot} from "react-dom/client";</script>', 'https://x.example');
    assert.deepEqual([...read].sort(), ['/vendor/classic/react-dom.min.js', '/vendor/classic/react.min.js']);
  } finally {
    globalThis.fetch = real;
  }
  for (const [name, m] of Object.entries(GAME_MODULES)) if (!m.same) assert.ok(fs.existsSync(path.join(root, 'public', m.esm || m.umd)), name);
});

await check('an older iPhone gets the same modules without an import map, and packs game files itself', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, text: async () => fs.readFileSync(path.join(root, 'public', new URL(url).pathname), 'utf8') });
  globalThis.HTMLScriptElement = { supports: () => false };
  try {
    const html = await inlineModules('<script type="importmap">{}</script><script type="module" id="g">import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js"; import("three"); const s = "$& tone";</script>', 'https://x.example');
    assert.ok(!/type="(?:importmap|module)"/.test(html));
    const libraries = [];
    let written = '';
    const window = {};
    const frame = vm.createContext({
      window, document: { write: (t) => { written += t; } }, Blob: class { constructor([t]) { this.text = t; } },
      URL: { createObjectURL: (b) => `blob:${libraries.push(b.text) - 1}` }
    });
    const [setUp, game] = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    vm.runInContext(setUp, frame);
    frame.__nexoraModule = window.__nexoraModule;
    vm.runInContext(game, frame);
    assert.match(written, /^<script type="module" id="g">import \{EffectComposer\} from "blob:\d+"; import\("blob:\d+"\); const s = "\$& tone";<\/script>$/);
    assert.ok(libraries.length > 4);
    for (const code of libraries) assert.ok(!/\bfrom\s*["'](?:three|react)/.test(code.replace(/\/\*[\s\S]*?\*\//g, '')));
  } finally {
    globalThis.fetch = realFetch;
    delete globalThis.HTMLScriptElement;
  }

  // The library that stands in for the browser's own packing speaks the same language
  const { deflateSync, Inflate } = await import(pathToFileURL(path.join(root, 'public/vendor/three-addons/libs/fflate.module.js')).href);
  const { packDeflate, unpackDeflate } = await import('../portal/utils/deflate.js');
  const bytes = new TextEncoder().encode(PAGE.repeat(400));
  const same = async (packed) => assert.deepEqual(Buffer.from(await unpackDeflate(packed, bytes.length)), Buffer.from(bytes));
  await same(await packDeflate(bytes));
  await same(deflateSync(bytes));
  await assert.rejects(unpackDeflate(deflateSync(bytes), bytes.length - 1));
  let out = 0;
  new Inflate((part) => { out += part.length; }).push(await packDeflate(bytes), true);
  assert.equal(out, bytes.length);
});

await check('fonts, icons and counters from other sites: ours, or gone', async () => {
  const head = `<link rel="preconnect" href="https://fonts.gstatic.com"><link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Nobody+Knows&display=swap" rel="stylesheet"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"><script async src="https://www.googletagmanager.com/gtag/js?id=G"></script><style>@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;900&display=swap'); b { color: red }</style>`;
  const page = PAGE.replace('<canvas>', '<i class="fas fa-star"></i><canvas>').replace('</head>', `${head}</head>`);
  assert.equal(validateEdgeCartridgeHtml(validateCartridgeHtml(page).sanitizedHtml).valid, true, 'what the maker\'s browser sends is taken');
  assert.equal(validateEdgeCartridgeHtml(PAGE.replace('</head>', '<link rel="stylesheet" href="https://evil.example/x.css"></head>')).valid, false, 'the server itself takes nothing out, it refuses');
  const compiled = compileSandboxedCartridge(page, { portalOrigin: 'https://x.example' }).compiledHtml;
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const file = path.join(root, 'public', new URL(url).pathname);
    const body = fs.readFileSync(file);
    return { ok: true, text: async () => body.toString(), arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.length) };
  };
  try {
    const html = await inlineFonts(compiled, 'https://x.example');
    assert.match(html, /@font-face\{font-family:"Press Start 2P";font-weight:400;src:url\(data:font\/woff2;base64,/);
    assert.match(html, /<style>@font-face\{font-family:"Orbitron";font-weight:400 900/);
    assert.match(html, /\.fa-star::before\{content:"\\f005"\}/);
    assert.ok(!/googletagmanager|fonts\.googleapis|cdnjs|gstatic|Nobody/.test(html));
  } finally {
    globalThis.fetch = real;
  }
});

console.log('The frame a made game runs in');

/** The stand-ins in a make-believe frame whose own storage throws, as in the real one. */
function frame(save, note, heard = {}, { pace = 0, more = {}, link = '' } = {}) {
  const sent = [];
  class HTMLAnchorElement {
    constructor(href, download) { Object.assign(this, { href, download }); }
    hasAttribute(name) { return name === 'download' && this.download !== undefined; }
    click() { sent.push({ followed: this.href }); }
    dispatchEvent(e) { sent.push({ followed: this.href, by: e.type }); return true; }
  }
  const win = {
    parent: { postMessage: (m) => sent.push({ ...JSON.parse(JSON.stringify(m)), ...(m.payload?.file && { file: m.payload.file }) }) },
    HTMLAnchorElement, Blob, atob, decodeURIComponent, Uint8Array, Map, URL: class extends URL {},
    addEventListener(type, fn) { heard[type] = fn; (heard.all ||= []).push([type, fn]); },
    document: { addEventListener() {}, body: null, dispatchEvent(e) { sent.push({ heard: e.type }); } },
    history: { pushState() { throw new Error('SecurityError'); }, back() { throw new Error('left the page'); } },
    Event, EventTarget, structuredClone, Promise, DOMException, Date, setTimeout, clearTimeout, Object, String, Proxy, Error, ...more
  };
  Object.defineProperty(win, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  win.window = win;
  const script = withSavedState(STAND_INS_SCRIPT, save, note, null, pace, link).replace(/^<script>|<\/script>$/g, '');
  vm.runInContext(script, vm.createContext(win));
  const hear = (data) => { for (const [type, fn] of heard.all || []) if (type === 'message') fn({ data, source: win.parent }); };
  return { win, sent, hear, run: (code) => vm.runInContext(code, win) };
}

await check('"Save picture" hands the file to the page, however the game goes about it', async () => {
  const f = frame({});
  f.run(`const u = URL.createObjectURL(new Blob(['abc'], { type: 'image/png' })); new HTMLAnchorElement(u, 'board.png').click(); URL.revokeObjectURL(u);`);
  f.run(`new HTMLAnchorElement('data:text/plain;base64,aGVsbG8=', 'note.txt').dispatchEvent({ type: 'click' });`);
  f.run(`new HTMLAnchorElement('data:application/json,%7B%22a%22%3A1%7D', 'save.json').click();`);
  f.run(`new HTMLAnchorElement('https://a.example/x.exe', 'x.exe').click(); new HTMLAnchorElement('https://a.example/').click();`);
  const files = f.sent.filter((m) => m.type === 'NEXORA_CARTRIDGE_FILE');
  assert.deepEqual(files.map((m) => m.payload.name), ['board.png', 'note.txt', 'save.json']);
  assert.deepEqual(await Promise.all(files.map((m) => m.file.text())), ['abc', 'hello', '{"a":1}']);
  assert.equal(files[2].file.type, 'application/json');
  assert.equal(f.sent.filter((m) => m.followed).length, 2, 'every other link is a link');
});

await check('localStorage works, starts with what was saved, and tells the page about changes', async () => {
  const f = frame({ best: '42' });
  assert.equal(f.run('localStorage.getItem("best")'), '42');
  assert.equal(f.run('localStorage.best'), '42');
  assert.equal(f.run('localStorage.getItem("none")'), null);
  f.run('localStorage.setItem("best", 50); localStorage.level = 3');
  assert.deepEqual(f.sent[0], { type: 'NEXORA_CARTRIDGE_SAVE', payload: { data: { best: '50' } } }, 'the first change goes out at once');
  assert.deepEqual(f.run('Object.keys(localStorage).join()'), 'best,level');
  assert.equal(f.run('localStorage.length'), 2);
  await new Promise((r) => setTimeout(r, 450));
  assert.deepEqual(f.sent.at(-1).payload.data, { best: '50', level: '3' });
  // Restart right after a save: the last word comes before the answer the page waits for
  f.run('localStorage.level = 4; localStorage.level = 5');
  f.hear({ type: 'NEXORA_CARTRIDGE_DESTROY' });
  assert.deepEqual([f.sent.at(-2).payload.data.level, f.sent.at(-1).type], ['5', 'NEXORA_CARTRIDGE_KEPT']);
  assert.throws(() => f.run('localStorage.setItem("x", "y".repeat(300000))'), { name: 'QuotaExceededError' });
  f.run('delete localStorage.level; localStorage.clear()');
  assert.equal(f.run('localStorage.length'), 0);
});

await check('a link the game makes about itself keeps what the game put in it, and the page hands that back', async () => {
  const host = 'https://x.test/games/shared/cartridge-host.html', home = 'https://x.test/g/abc';
  const f = frame({}, '', {}, { link: home, more: { location: { href: `${host}?match=1&run=3#a` }, navigator: {} } });
  const handed = (code) => { f.run(code); return f.sent.at(-1).payload.text; };
  assert.equal(handed('navigator.share({ text: "Go", url: location.href.split("?")[0] + "?match=XO.&run=3#b" })'), `Go ${home}?match=XO.#b`);
  assert.equal(handed('navigator.share({ text: "Mine: " + location.href + " and " + location.href.split("?")[0] })'), `Mine: ${home}?match=1#a and ${home}`);
  assert.equal(handed('navigator.share({ url: location.href.split("?")[0] + "?run=12" })'), home);
  const { linkPart } = await import('../portal/pages/CartridgePlay.js');
  assert.deepEqual(linkPart({ search: '?utm_source=x&match=XO.&fbclid=1&lang=de', hash: '#b' }), { search: 'match=XO.&', hash: '#b' });
  assert.deepEqual(linkPart({ search: '', hash: '#cart=abc' }), { search: '', hash: '' });
  assert.deepEqual(linkPart({ search: `?m=${'x'.repeat(7000)}`, hash: '' }), { search: '', hash: '' });
});

await check('an error in the game is passed on, noise is not', () => {
  const heard = {};
  const f = frame({}, '', heard);
  heard.error({ message: 'ResizeObserver loop completed with undelivered notifications.' });
  heard.error({ message: 'Uncaught TypeError: x is null', lineno: 12 });
  heard.unhandledrejection({ reason: Object.assign(new Error('play() failed'), { name: 'NotAllowedError' }) });
  heard.unhandledrejection({ reason: new Error('no level 3') });
  const at = STAND_INS_SCRIPT.split('\n').findIndex((l) => l.includes(LINE_MARK)) + 1;
  assert.equal(f.sent[0].payload.here, at, 'the frame knows on which line it stands');
  assert.deepEqual(f.sent.map((m) => [m.payload.message, m.payload.line]), [['Uncaught TypeError: x is null', 12], ['Error: no level 3', 0]]);
});

await check('the line an error came from, however the browser counts', () => {
  const code = "const board = document.getElementById('gameBoard').getContext('2d');";
  const html = withSavedState(compileSandboxedCartridge(`<!DOCTYPE html>\n<html>\n<head><title>B</title>\n<script>\nlet lives = 3;\n</script></head>\n<body>\n<canvas id="board"></canvas>\n<script>\n${code}\n</script>\n</body>\n</html>`, { portalOrigin: 'https://nexoraplay.example' }).compiledHtml, {});
  const lines = html.split('\n');
  const message = "Uncaught TypeError: Cannot read properties of null (reading 'getContext')";
  const mark = lines.findIndex((l) => l.includes(LINE_MARK)) + 1;
  const own = /<script\b[^>]*>([\s\S]*)/.exec(html.slice(html.lastIndexOf('<script', html.indexOf(LINE_MARK))))[1].split('\n').findIndex((l) => l.includes(LINE_MARK)) + 1;
  assert.equal(brokenLine(html, { message, line: lines.indexOf(code) + 1, col: 52, here: mark }), code, 'counted from the top');
  assert.equal(brokenLine(html, { message, line: lines.indexOf(code) + 11, col: 52, here: mark + 10 }), code, 'counted from the top of something above');
  assert.equal(brokenLine(html, { message, line: 2, col: 52, here: own }), code, 'counted anew in every script');
  assert.equal(brokenLine(html, { message, line: 0, here: 0 }), '');
});

await check('Claude\'s own storage, cookies and dialogs', async () => {
  const f = frame({ hi: '9' });
  assert.equal((await f.run('storage.get("hi")')).value, '9');
  await assert.rejects(f.run('storage.get("nope")'));
  assert.equal(f.run('document.cookie = "a=1; path=/"; document.cookie = "b=2"; document.cookie'), 'a=1; b=2');
  assert.equal(f.run('confirm("Play again?")'), true);
  assert.equal(f.run('prompt("Your name?", "Ada")'), 'Ada');
  f.run('alert("Game over")');
  assert.deepEqual(f.sent.at(-1), { type: 'NEXORA_CARTRIDGE_NOTE', payload: { text: 'Game over' } });
  assert.throws(() => f.run('new Worker("x")'), /not available/);
});

await check('cookies are still there tomorrow, and the game does not see where they are kept', async () => {
  const f = frame({ hi: '9' });
  f.run('document.cookie = "highscore=120; path=/; max-age=99999"; document.cookie = "old=1"; document.cookie = "old=; expires=Thu, 01 Jan 1970 00:00:00 GMT"');
  assert.deepEqual([f.run('document.cookie'), f.run('localStorage.length'), f.run('Object.keys(localStorage).join()')], ['highscore=120', 1, 'hi']);
  f.run('localStorage.clear()');
  await new Promise((ok) => setTimeout(ok, 450));
  const { data } = f.sent.filter((m) => m.type === 'NEXORA_CARTRIDGE_SAVE').at(-1).payload;
  assert.equal(frame(data).run('document.cookie'), 'highscore=120');
  assert.equal(bestIn(data), 120, 'a best score in a cookie counts as one');
  assert.equal(keepsBest('<script>document.cookie = "highscore=" + best;</script>'), true);
});

await check('a game that keeps its progress in IndexedDB finds it again', async () => {
  const f = frame({});
  const told = (g) => g.run('told.join(" ")');
  f.run(`var told = [];
    var r = indexedDB.open('game', 2);
    r.onupgradeneeded = (e) => { var db = e.target.result; told.push('from ' + e.oldVersion); db.createObjectStore('runs', { keyPath: 'id', autoIncrement: true }).createIndex('points', 'points'); db.createObjectStore('kv'); };
    r.onsuccess = (e) => {
      var tx = e.target.result.transaction(['runs', 'kv'], 'readwrite');
      [5, 40, 12].forEach((points) => tx.objectStore('runs').add({ points }));
      tx.objectStore('kv').put({ level: 3, items: ['sword'], at: new Date(5) }, 'save');
      tx.objectStore('kv').add(1, 'save').onerror = (x) => { told.push(x.target.error.name); x.preventDefault(); };
      tx.oncomplete = () => { e.target.result.transaction('runs').objectStore('runs').index('points').openCursor(null, 'prev').onsuccess = (c) => { var at = c.target.result; if (at) { told.push(at.value.points); at.continue(); } }; };
    };`);
  await new Promise((ok) => setTimeout(ok, 600));
  assert.equal(told(f), 'from 0 ConstraintError 40 12 5');
  const { data } = f.sent.filter((m) => m.type === 'NEXORA_CARTRIDGE_SAVE').at(-1).payload;
  const g = frame(data);
  g.run(`var told = []; var r = indexedDB.open('game', 2); r.onupgradeneeded = () => told.push('anew');
    r.onsuccess = () => { var s = r.result.transaction('kv').objectStore('kv'); s.get('save').onsuccess = (e) => told.push(JSON.stringify(e.target.result), e.target.result.at.getTime()); s.get('none').onsuccess = (e) => told.push(typeof e.target.result); };
    var older = indexedDB.open('game', 1); older.onerror = () => told.push(older.error.name);`);
  await new Promise((ok) => setTimeout(ok, 60));
  assert.equal(told(g).split(' ').sort().join(' '), '5 VersionError undefined {"level":3,"items":["sword"],"at":"1970-01-01T00:00:00.005Z"}');
});

await check('a game that wants a line to its own server hears that there is none', async () => {
  const f = frame({});
  f.run('var told = []; var ws = new WebSocket("wss://x.example"); told.push(ws.readyState === WebSocket.CONNECTING); ws.onerror = () => told.push("error"); ws.onclose = (e) => told.push(e.code); ws.addEventListener("close", () => told.push(ws.readyState));');
  await new Promise((ok) => setTimeout(ok, 100));
  assert.equal(f.run('told.join(" ")'), 'true error 1006 3');
});

await check('the cover of a tall game is cut where the most is going on, and an empty one is none', () => {
  const page = compileSandboxedCartridge(PAGE).compiledHtml;
  const code = page.slice(page.indexOf('function sendPicture('), page.indexOf('// Many games are made of buttons'));
  /** The cover made of a picture of this size, `lit` says which of its points are bright. */
  const cover = (width, height, lit) => {
    const told = [], cuts = [];
    const canvas = () => {
      const c = { width: 0, height: 0, toDataURL: () => `data:image/webp;base64,${'A'.repeat(400)}` };
      c.getContext = () => ({
        fillRect() {}, drawImage: (...a) => { if (a.length > 5) cuts.push([a[2], a[4]]); },
        getImageData: (x0, y0, w, h) => { const data = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i += 1) data.set(lit((i % w) / w, Math.floor(i / w) / h) ? [230, 90, 40, 255] : [14, 26, 42, 255], i * 4); return { data }; }
      });
      return c;
    };
    const window = { parent: { postMessage: (m) => told.push(m.payload.detail) } };
    vm.runInNewContext(`${code}; sendPicture({}, ${width}, ${height});`, { window, document: { createElement: canvas, body: {}, documentElement: {} }, getComputedStyle: () => ({ backgroundColor: 'rgb(14, 26, 42)' }) });
    return { told, cuts };
  };
  const bricks = cover(720, 960, (x, y) => y < 0.3 && x % 0.125 < 0.1);
  assert.equal(bricks.told.length, 1);
  assert.deepEqual(bricks.cuts, [[0, 307]], 'the wall at the top');
  const middle = cover(400, 800, (x, y) => Math.abs(y - 0.5) < 0.1 && x > 0.2);
  assert.ok(Math.abs(middle.cuts[0][0] + 128 - 400) < 50, `the middle stays the middle: ${middle.cuts}`);
  const wide = cover(640, 360, (x) => x > 0.5);
  assert.ok(!wide.cuts.length && Math.abs(wide.told[0] - 0.625) < 0.03, 'a wide one is kept whole: half of it stands out, in one shade');
  assert.deepEqual(cover(720, 960, (x, y) => y > 0.99).told, [], 'nothing to see');
});

await check('a game on a timer keeps its speed where the timer rings only half as often', () => {
  for (const [wait, busy, want] of [[16, 1, 1], [30, 1, 2], [30, 9, 1], [60, 1, 1]]) {
    let clock = 0;
    let bell = null;
    const f = frame({}, '', {}, { more: { setInterval: (fn) => { bell = fn; return 7; }, clearInterval: () => {}, performance: { now: () => clock }, spend: () => { clock += busy; } } });
    assert.equal(f.run('var steps = 0; setInterval(function (n) { steps += n; spend(); }, 1000 / 60, 1)'), 7);
    let before = 0;
    for (let i = 0; i < 300; i += 1) { const from = clock; if (i === 100) before = f.run('steps'); bell(); clock = Math.max(clock, from + wait); }
    assert.equal((f.run('steps') - before) / 200, want, `rings every ${wait} ms, ${busy} ms of work`);
    f.run('clearInterval(7)');
    const end = f.run('steps');
    bell();
    assert.equal(f.run('steps') - end, 1, 'a game that stops its timer gets no second step');
  }
});

await check('a link starts the game anew or says where it leads, and never empties the frame', () => {
  const heard = {};
  let reloads = 0;
  const location = { href: 'https://x.example/games/shared/cartridge-host.html?run=1', reload() { reloads++; } };
  const f = frame({}, '', heard, { more: { URL, location } });
  const press = (href, more = {}) => {
    const e = { defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, target: { closest: () => ({ href: new URL(href, location.href).href, hasAttribute: (n) => n in more }) } };
    heard.all.filter(([type]) => type === 'click').forEach(([, fn]) => fn(e));
    return e.defaultPrevented;
  };
  assert.deepEqual([press('#help'), press('?level=2'), press(''), press('song.mp3', { download: '' })], [false, false, false, false]);
  assert.deepEqual([press('index.html'), press('/'), press('./game')], [true, true, true]);
  assert.equal(reloads, 3);
  assert.equal(press('https://github.com/me'), true);
  assert.deepEqual(f.sent.at(-1), { type: 'NEXORA_CARTRIDGE_LINK', payload: { host: 'github.com' } });
  assert.equal(reloads, 3);
});

await check('a game that asks for the whole screen or for new addresses gets an answer', async () => {
  const heard = {};
  const f = frame({}, '', heard);
  const say = (on) => heard.all.filter(([type]) => type === 'message').forEach(([, fn]) => fn({ source: f.win.parent, data: { type: 'NEXORA_CARTRIDGE_FULLSCREEN_STATE', payload: { on } } }));
  await f.run('document.exitFullscreen()');
  assert.deepEqual(f.sent.at(-1), { type: 'NEXORA_CARTRIDGE_FULLSCREEN', payload: { on: false } });
  assert.equal(f.run('document.fullscreenEnabled'), true);
  assert.equal(f.run('document.fullscreenElement'), null);
  f.win.document.documentElement = 'the page';
  say(true);
  say(true);
  assert.equal(f.run('document.fullscreenElement'), 'the page');
  assert.equal(f.sent.filter((m) => m.heard === 'fullscreenchange').length, 1);
  f.run('history.pushState({}, "", "/level/2"); history.back()');
});

await check('a small text field grows on an iPhone when it is touched, and only there', () => {
  for (const [iphone, size, want] of [[true, '13px', '16px'], [true, '22px', ''], [false, '13px', '']]) {
    const heard = {};
    const set = [];
    frame({}, '', heard, { more: { CSS: { supports: () => iphone }, getComputedStyle: () => ({ fontSize: size }) } });
    const field = { style: { setProperty: (_, v) => set.push(v) } };
    heard.all.filter(([type]) => type === 'touchstart').forEach(([, fn]) => fn({ target: { closest: (sel) => (sel.startsWith('input') ? field : null) }, changedTouches: [], touches: [] }));
    assert.equal(set.join(), want, `${size} on ${iphone ? 'an iPhone' : 'another phone'}`);
  }
});

await check('quick taps do not zoom a game, and what it says about touches itself comes later and wins', () => {
  const html = compileSandboxedCartridge(PAGE.replace('</head>', '<style>html{touch-action:pan-y}</style></head>')).compiledHtml;
  assert.ok(html.indexOf(':where(html){touch-action:manipulation') > 0 && html.indexOf(':where(html)') < html.indexOf('html{touch-action:pan-y}'));
});

await check('a game that counts pictures runs at one speed on every screen', () => {
  for (const [hertz, want, busy = 0] of [[60, 60], [75, 60], [90, 60], [120, 60], [144, 60], [240, 60], [30, 60], [30, 30, 9], [20, 20]]) {
    let queue = [];
    let ids = 0;
    let clock = 0;
    const f = frame({}, '', {}, { pace: 60, more: {
      spend: () => { clock += busy; },
      requestAnimationFrame: (fn) => { queue.push([ids += 1, fn]); return ids; },
      cancelAnimationFrame: (id) => { queue = queue.filter(([n]) => n !== id); },
      Math, performance: { now: () => clock }
    } });
    f.run('var steps = 0, never = 0; (function loop() { steps += 1; spend(); requestAnimationFrame(loop); })(); cancelAnimationFrame(requestAnimationFrame(function () { never += 1; }));');
    for (let i = 0; i < hertz * 10; i += 1) { if (i === hertz * 3) f.run('var early = steps'); const now = queue; queue = []; now.forEach(([, fn]) => fn(1000 + (i * 1000) / hertz + (i % 3) * 0.2)); }
    const steps = f.run('steps - early') / 7;
    assert.ok(Math.abs(steps - want) <= 2, `${steps} steps a second on ${hertz} Hz${busy ? ', heavy ones' : ''}`);
    assert.equal(f.run('never'), 0);
  }
  const game = (code) => `<script>${code}</script>`;
  assert.equal(paceFor(game('function loop(){ x += 4; if (Date.now() - lastSpawn > 900) spawn(); requestAnimationFrame(loop) }')), 60);
  assert.equal(paceFor(game('function loop(t){ const dt = t - last; x += v * dt; requestAnimationFrame(loop) }')), 0);
  assert.equal(paceFor(game('function loop(now){ const s = (now - lastTime) / 1000; requestAnimationFrame(loop) }')), 0);
  assert.equal(paceFor(game('const d = clock.getDelta(); requestAnimationFrame(tick)')), 0);
  assert.equal(paceFor(game('setInterval(tick, 100)')), 0);
  assert.equal(paceFor(game('app.ticker.add(() => { ship.x += 3; })')), 60, 'Pixi calls once a picture');
  assert.equal(paceFor(game('app.ticker.add((t) => { ship.x += 3 * t.deltaTime; })')), 0);
  assert.equal(paceFor(game('engine.runRenderLoop(() => { box.rotation.y += 0.01; scene.render(); })')), 60);
  assert.equal(paceFor(game('scene.registerBeforeRender(() => { b.x += v * engine.getDeltaTime(); })')), 0);
  assert.equal(paceFor(game("onUpdate('coin', (c) => { c.angle += 90 * dt(); })")), 0);
});

await check('a save cannot break out of the page, and rubbish becomes an empty save', () => {
  const html = compileSandboxedCartridge(PAGE, { portalOrigin: 'https://x.example' }).compiledHtml;
  const out = withSavedState(html, { a: '</script><b>', b: "$&$'" }, '</script>');
  assert.equal(out.match(/<\/script>/g).length, html.match(/<\/script>/g).length);
  assert.ok(out.includes("$&$'"));
  assert.deepEqual(tidySave([1]), {});
  assert.deepEqual(tidySave({ a: 1, b: 'x' }), { b: 'x' });
  assert.deepEqual(tidySave({ a: 'x'.repeat(300000) }), {});
  assert.match(saveSlotFor('Cart_Ab-1'), /^[a-z0-9-]{1,64}$/);
});

await check('a Google AI Studio export: its missing style sheet, its AI kit, its settings', async () => {
  const dir = 'tests/fixtures/games/ai-studio';
  const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(`${dir}/${f}`).isFile()).map((name) => ({ name, text: fs.readFileSync(`${dir}/${name}`, 'utf8') }));
  const { html } = await prepareGame({ files });
  assert.ok(!/href="\/index\.css"|\bprocess\.env/.test(html));
  assert.match(html, /This game has no AI service here/);
  assert.match(html, /import \* as \w+ from "firebase\/firestore"/);
  assert.match(html, /\.bg-amber-400/);
});

await check('Firebase from Google\'s address is our own copy, and keeps documents on the device', async () => {
  const at = 'https://www.gstatic.com/firebasejs/11.6.1/firebase-';
  assert.equal(moduleForUrl(`${at}firestore.js`), 'firebase/firestore');
  assert.equal(moduleForUrl(`${at}firestore-lite.js`), 'firebase/firestore/lite');
  assert.equal(moduleForUrl(`${at}auth.js`), 'firebase/auth');
  const kept = new Map();
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) } });
  try {
    const f = await import('../public/vendor/own/firebase-firestore.mjs');
    const db = f.getFirestore();
    const col = f.collection(db, 'artifacts', 'x', 'public', 'data', 'scores');
    const shown = [];
    const stop = f.onSnapshot(f.query(col, f.orderBy('score', 'desc'), f.limit(2)), (s) => shown.push(s.docs.map((d) => d.data().score).join()));
    for (const score of [3, 9, 5]) await f.addDoc(col, { score, at: f.serverTimestamp() });
    const five = (await f.getDocs(f.query(col, f.where('score', '==', 5)))).docs[0];
    await f.updateDoc(five.ref, { score: f.increment(6), 'more.deep': 1, tags: f.arrayUnion('a', 'a') });
    await new Promise((r) => { setTimeout(r, 90); });
    assert.equal(shown.at(-1), '11,9');
    assert.deepEqual((await f.getDoc(five.ref)).data().more, { deep: 1 });
    assert.ok((await f.getDoc(five.ref)).data().at.toDate() instanceof Date);
    await assert.rejects(f.updateDoc(f.doc(col, 'nobody'), { a: 1 }), /No document/);
    await f.deleteDoc(five.ref);
    assert.equal((await f.getDocs(col)).size, 2);
    stop();
    const d = await import('../public/vendor/own/firebase-database.mjs');
    for (const n of [4, 8, 6]) d.push(d.ref({}, 'scores'), { n });
    const got = [];
    (await d.get(d.query(d.ref({}, 'scores'), d.orderByChild('n'), d.limitToLast(2)))).forEach((c) => { got.push(c.val().n); });
    assert.deepEqual(got, [6, 8]);
    await new Promise((r) => { setTimeout(r, 90); });
    assert.equal(JSON.parse(kept.get('__nexora_documents')).length, 2);
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete globalThis.localStorage;
  }
});

await check('the older Firebase, as one script, talks to the same documents', async () => {
  const world = { crypto, setTimeout, queueMicrotask, structuredClone, console };
  world.globalThis = world;
  const kept = new Map();
  world.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'public/vendor/own/firebase-compat.js'), 'utf8'), world);
  const { firebase } = world;
  firebase.initializeApp({});
  const col = firebase.firestore().collection('scores');
  for (const n of [1, 7, 4]) await col.add({ n });
  const top = await col.orderBy('n', 'desc').limit(2).get();
  assert.equal(top.docs.map((d) => d.data().n).join(), '7,4');
  await top.docs[0].ref.update({ n: firebase.firestore.FieldValue.increment(2) });
  assert.equal((await top.docs[0].ref.get()).data().n, 9);
  const made = await firebase.database().ref('p').push({ n: 3 });
  assert.equal((await firebase.database().ref(`p/${made.key}`).once('value')).val().n, 3);
});

await check('Supabase says the same as a script and in a built project', () => {
  assert.ok(fs.readFileSync(path.join(root, 'public/vendor/own/supabase.js'), 'utf8').includes(SHIMS['@supabase/supabase-js'].code), 'run scripts/vendor-bundles.js again');
});

await check('a game for something else than a browser is named, and the maker told what to ask', async () => {
  const says = async (input) => { try { await prepareGame(input); } catch (err) { return `${err.code} ${err.params.name}`; } return 'took it'; };
  const cases = {
    Python: 'import pygame\nimport random\n\npygame.init()\n\ndef main():\n    while True:\n        pass\n',
    'C#': 'using UnityEngine;\npublic class Player : MonoBehaviour {\n  void Update() { }\n}',
    Godot: 'extends CharacterBody2D\nfunc _physics_process(delta):\n\tmove_and_slide()',
    Lua: 'local x = 1\nfunction love.update(dt)\n  x = x + dt\nend',
    'C++': '#include <SFML/Graphics.hpp>\nint main() { return 0; }'
  };
  for (const [name, text] of Object.entries(cases)) assert.equal(await says({ text }), `other_language ${name}`);
  assert.equal(await says({ text: `Here it is:\n\n\`\`\`python\n${cases.Python}\`\`\`\nRun it.` }), 'other_language Python');
  assert.equal(await says({ text: `Python first:\n\`\`\`python\n${cases.Python}\`\`\`\nand for the web:\n\`\`\`html\n${PAGE}\n\`\`\`` }), 'took it');
  assert.equal(await says({ text: '// a game\nimport kaplay from "kaplay";\nkaplay();\nfunction end() {}\n' }), 'took it');
  const zip = new File([zipped([['snake/main.py', cases.Python], ['snake/apple.png', 'x']])], 'snake.zip', { type: 'application/zip' });
  await assert.rejects(readFiles([zip]), (err) => err.code === 'other_language' && err.params.name === 'Python');
});

await check('a project with a server half: its page in client/, lists shared with the server, its own addresses', async () => {
  const { html } = await prepareGame({ files: [
    { name: 'client/index.html', text: '<!DOCTYPE html><html><head><title>Orbit Dash</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script><script src="https://replit.com/public/js/replit-dev-banner.js"></script></body></html>' },
    { name: 'client/src/main.tsx', text: "import { createRoot } from 'react-dom/client';\nimport App from './App';\ncreateRoot(document.getElementById('root')!).render(<App />);" },
    { name: 'client/src/App.tsx', text: "import { Switch, Route } from 'wouter';\nimport Game from '@/pages/game';\nimport { LEVELS, insertScore } from '@shared/schema';\nimport hero from '@assets/hero.png';\nimport debounce from 'lodash/debounce';\nexport default () => <Switch><Route path='/' component={Game} /><Route>{LEVELS}{String(insertScore)}<img src={hero} onClick={debounce(() => {}, 9)} /></Route></Switch>;" },
    { name: 'client/src/pages/game.tsx', text: 'export default function Game() { return <h1>Orbit</h1>; }' },
    { name: 'shared/schema.ts', text: "import { pgTable, text } from 'drizzle-orm/pg-core';\nimport { createInsertSchema } from 'drizzle-zod';\nexport const scores = pgTable('scores', { name: text('name').notNull() });\nexport const insertScore = createInsertSchema(scores);\nexport const LEVELS = 12;" },
    { name: 'server/index.ts', text: "import express from 'express';\nexpress().listen(5000);" },
    { name: 'attached_assets/hero.png', dataUrl: 'data:image/png;base64,HERO' }
  ] });
  for (const piece of ['Orbit', 'LEVELS = 12', 'base64,HERO', 'from "wouter"', 'require("lodash").debounce']) assert.ok(html.includes(piece), piece);
  assert.ok(!html.includes('listen(5000)'), 'the server half stays out');
});

await check('every library the table names is there', () => {
  for (const [name, m] of Object.entries(GAME_MODULES)) {
    if (m.same) assert.ok(GAME_MODULES[m.same], `${name} is ${m.same}`);
    else assert.match(fs.readFileSync(path.join(root, 'public', m.esm || m.umd), 'utf8'), /export|function|=>/, name); // tiny-invariant is 150 characters and whole
  }
});

await check('Chakra comes in the version the game is written for, and Rex\'s plugins for Phaser by their npm names', async () => {
  const made = async (text) => (await prepareGame({ files: [{ name: 'index.html', text: '<!doctype html><html><head><title>T</title></head><body><div id="root"></div><script type="module" src="/main.jsx"></script></body></html>' }, { name: 'main.jsx', text }] })).html;
  assert.ok((await made("import { ChakraProvider, useToast } from '@chakra-ui/react';\nconsole.log(ChakraProvider, useToast);")).includes('from "@chakra-ui/react@2"'));
  assert.ok((await made("import { ChakraProvider, defaultSystem } from '@chakra-ui/react';\nconsole.log(ChakraProvider, defaultSystem);")).includes('from "@chakra-ui/react"'));
  assert.ok((await made("import { PlayCircleOutlined } from '@ant-design/icons';\nconsole.log(PlayCircleOutlined);")).includes('PlayCircleOutlined'));
  const stick = await made("import Phaser from 'phaser';\nimport Stick from 'phaser3-rex-plugins/plugins/virtualjoystick-plugin.js';\nimport Joy from 'phaser3-rex-plugins/plugins/virtualjoystick.js';\nconsole.log(Phaser, Stick, Joy);");
  assert.ok(stick.includes('from "phaser3-rex-plugins/virtualjoystick"'));
  assert.ok(stick.includes('new P(scene.plugins).add(scene,...rest)'));
});

await check('the letters of a three.js sign are written into the game', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, arrayBuffer: async () => fs.readFileSync(path.join(root, 'public', new URL(url).pathname)) });
  try {
    const { sanitizedHtml } = validateCartridgeHtml("<!DOCTYPE html><html><head><title>Sign</title></head><body><script type=\"module\">import { FontLoader } from 'three/addons/loaders/FontLoader.js';new FontLoader().load('https://threejs.org/examples/fonts/helvetiker_regular.typeface.json', (f) => f);</script></body></html>");
    assert.ok(sanitizedHtml.includes("'/vendor/three-fonts/helvetiker_regular.typeface.json'"));
    assert.match(await inlineFonts(sanitizedHtml, 'https://x.test'), /load\('data:application\/json;base64,[A-Za-z0-9+/=]{60000,}'/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

await check('Vue and Svelte files become plain modules', async () => {
  const vue = (await prepareGame({ text: "Here you go:\n\`\`\`vue\n<template><b class=\"p-4\" @click=\"n++\">{{ n }}</b></template>\n<script setup lang=\"ts\">\nimport { ref } from 'vue'\nconst n = ref<number>(0)\n</script>\n<style scoped>b { color: tomato; }</style>\n\`\`\`" })).html;
  for (const piece of ['<div id="app"></div>', 'createApp', 'from "vue"', 'b[data-v-']) assert.ok(vue.includes(piece), piece);
  assert.ok(!vue.includes('ref<number>'), 'types are gone');
  const { html: svelte, title } = await prepareGame({ text: fs.readFileSync(path.join(root, 'tests/fixtures/games/lamps.svelte'), 'utf8') });
  assert.equal(title, 'Lamps Out');
  for (const piece of ['<div id="app"></div>', 'from "svelte/all"', '.lit.svelte-']) assert.ok(svelte.includes(piece), piece);
  const at = 'tests/fixtures/games/vue-dash';
  const files = fs.readdirSync(at, { recursive: true }).map(String).filter((f) => fs.statSync(`${at}/${f}`).isFile()).map((name) => ({ name, text: fs.readFileSync(`${at}/${name}`, 'utf8') }));
  const { html } = await prepareGame({ files });
  for (const piece of ['from "pinia"', 'from "vue-router"', 'Vue Dash', 'color: gold']) assert.ok(html.includes(piece), piece);
  await assert.rejects(prepareGame({ text: '<template><b></template>\n<script setup>\nconst n = 1\n</script>' }), (err) => err.code === 'code_broken');
  // Ordinary pages stay pages
  assert.equal((await prepareGame({ text: PAGE })).html, PAGE);
});

await check('a map from outside is drawn square by square', async () => {
  const { drawPicture } = await import('../portal/cartridge/ownPictures.js');
  const square = (x, y) => decodeURIComponent(drawPicture(`https://a.tile.openstreetmap.org/12/${x}/${y}.png`));
  assert.ok(square(1, 2).includes('M64 0V256') && square(1, 2) !== square(2, 2) && square(1, 2) === square(1, 2));
  assert.ok(!decodeURIComponent(drawPicture('https://x.test/2024/05/12/ship.png')).includes('M64 0V256'));
});

await check('older libraries hand out their parts by name too, as bundlers let games ask for them', async () => {
  const asked = {
    buffer: 'Buffer', noisejs: 'Noise', events: 'EventEmitter', 'file-saver': 'saveAs', 'crypto-js': 'enc AES SHA256', papaparse: 'parse unparse', qrcode: 'toCanvas toDataURL', 'react-countup': 'useCountUp',
    'keen-slider-react': 'useKeenSlider', 'react-joystick-component': 'Joystick', 'react-simple-typewriter': 'Typewriter useTypewriter', 'sudoku-gen': 'getSudoku', 'tonejs-midi': 'Midi', 'react-draggable': 'DraggableCore', dagre: 'layout graphlib'
  };
  for (const [name, wanted] of Object.entries(asked)) {
    const code = fs.readFileSync(new URL(`../public/vendor/esm/${name}.mjs`, import.meta.url), 'utf8');
    const given = [...code.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((n) => n.trim().split(' as ').pop()));
    for (const one of wanted.split(' ')) assert.ok(given.includes(one), `${name} hands out no ${one}`);
  }
});

await check('a pen from CodePen: the finished half counts, and the site leaves its name out of the title', async () => {
  const { html } = await prepareGame({ files: [
    { name: 'star-hop/dist/index.html', text: '<!DOCTYPE html><html><head><title>CodePen - Star Hop</title></head><body><div id="app"></div><script src="./script.js"></script></body></html>' },
    { name: 'star-hop/dist/script.js', text: 'app.textContent = "finished";' },
    { name: 'star-hop/src/index.html', text: '<div id="app"></div>' }, { name: 'star-hop/src/script.ts', text: 'let half: string = "written";' }
  ] });
  assert.ok(html.includes('"finished"') && !html.includes('written'));
  assert.equal(extractCartridgeTitle(html), 'Star Hop');
});

await check('a start page that opens a second page takes it along, and the game goes from one to the other', async () => {
  const page = (body) => `<!DOCTYPE html><html><head><title>T</title></head><body>${body}</body></html>`;
  const picture = `data:image/png;base64,${'iVBORw0KGgo'.repeat(60)}`;
  const several = await prepareGame({ files: [
    { name: 'menu/index.html', text: page('<button onclick="window.location.href=\'game.html?level=1\'">Play</button><a href="scores.html">Scores</a>') },
    { name: 'menu/game.html', text: page('<link rel="stylesheet" href="look.css"><img src="hero.png"><script src="game.js"></script><meta http-equiv="refresh" content="9;url=scores.html">') },
    { name: 'menu/scores.html', text: page('<img src="hero.png"><script>document.title = location.search; const location2 = 1;</script>') },
    { name: 'menu/other.html', text: page('nobody leads here') },
    { name: 'menu/look.css', text: 'body{color:#fed}' }, { name: 'menu/hero.png', dataUrl: picture },
    { name: 'menu/game.js', text: "const level = new URLSearchParams(window.location.search).get('level');\nfunction over() { sessionStorage.setItem('score', 9); location.href = `index.html?from=${level}`; }" }
  ] });
  const pages = pagesOf(several.html);
  assert.deepEqual(Object.keys(pages), ['index.html', 'game.html', 'scores.html']);
  assert.match(pages['index.html'], /onclick="__nexoraPlace\.href='game\.html\?level=1'"/);
  assert.match(pages['game.html'], /URLSearchParams\(__nexoraPlace\.search\)/);
  assert.ok(pages['game.html'].includes('__nexoraPlace.href = `index.html?from=${level}`') && pages['game.html'].includes('color:#fed') && pages['game.html'].includes(picture));
  assert.match(pages['game.html'], /<meta data-nexora-go="9;url=scores\.html">/);
  assert.ok(pages['scores.html'].includes(picture));
  assert.equal(several.html.split(picture.slice(60)).length - 1, 1, 'a picture three pages have is kept once');

  assert.ok(pagesOf(validateCartridgeHtml(several.html).sanitizedHtml), 'publishing leaves the other pages in');
  const chat = await prepareGame({ text: '**index.html**\n```html\n' + page('<a href="play.html">Go</a>') + '\n```\n**play.html**\n```html\n' + page(`<canvas></canvas><script>${'draw();'.repeat(40)}</script>`) + '\n```\n' });
  assert.deepEqual(Object.keys(pagesOf(chat.html) || {}), ['index.html', 'play.html']);

  // What the frame gets, and what its wayfinder says
  const at = tidyPlace(several.html, { page: 'game.html', search: '?level=1', session: { a: 1 }, trail: ['index.html'] });
  assert.equal(tidyPlace(several.html, { page: '../me' }), null);
  assert.equal(tidyPlace(PAGE, { page: 'game.html' }), null);
  const first = compileSandboxedCartridge(several.html, {}).compiledHtml, second = compileSandboxedCartridge(several.html, { at }).compiledHtml;
  assert.ok(first.includes("game.html?level=1") && !first.includes('nexora-more-pages'));
  assert.ok(second.includes('window.__nexoraAt={"page":"game.html"') && second.includes('color:#fed'));
  const told = [];
  const box = { location: { origin: 'null', hash: '', reload() {} }, sessionStorage: {}, document: { addEventListener() {} }, history: {}, parent: { postMessage: (m) => told.push(m.payload) }, URLSearchParams, addEventListener() {}, open() {}, __nexoraAt: at };
  box.window = box;
  vm.runInNewContext(/<script>(\(function wayfinder[\s\S]*?)<\/script>/.exec(pages['game.html'])[1], box);
  box.__nexoraPlace.href = 'index.html?from=1';
  assert.equal(box.__nexoraPlace.search, '?level=1');
  assert.equal(box.__nexoraGo('https://game.invalid/scores.html#top'), true);
  for (const no of ['https://a.example/game.html', 'nothere.html', '']) assert.equal(box.__nexoraGo(no), false, no);
  box.history.back();
  assert.deepEqual(told.map((t) => [t.page + t.search + t.hash, t.trail.join(' ')]), [['index.html?from=1', 'index.html game.html?level=1'], ['scores.html#top', 'index.html game.html?level=1'], ['index.html', '']]);
  assert.ok((await gameAsFile({ html: several.html, title: 'T' }, 'https://x.test').catch((e) => e)).html?.includes('const pages = {"index.html"'));

  const { html } = await prepareGame({ files: [{ name: 'index.html', text: page('<canvas></canvas>') }, { name: 'docs/index.html', text: page('about') }, { name: 'old.html', text: page('old') }] });
  assert.match(html, /<canvas>/);
});

await check('Create React App: a page without a script, folders counted from src', async () => {
  const { html } = await prepareGame({ files: [
    { name: 'public/index.html', text: '<!DOCTYPE html><html><head><link rel="icon" href="%PUBLIC_URL%/favicon.ico"><title>Old Style</title></head><body><noscript>no</noscript><div id="root"></div></body></html>' },
    { name: 'src/index.js', text: "import React from 'react';\nimport ReactDOM from 'react-dom/client';\nimport './index.css';\nimport App from './App';\nimport reportWebVitals from './reportWebVitals';\nReactDOM.createRoot(document.getElementById('root')).render(<App />);\nreportWebVitals();" },
    { name: 'src/reportWebVitals.js', text: "export default (f) => { if (f instanceof Function) import('web-vitals').then((m) => m.getCLS(f)); };" },
    { name: 'src/App.js', text: "import Tile from 'components/Tile';\nimport logo from './logo.svg';\nexport default function App() { return <Tile name='CRA' logo={logo} />; }" },
    { name: 'src/logo.svg', dataUrl: 'data:image/svg+xml;base64,TE9HTw==' },
    { name: 'src/components/Tile.js', text: 'export default ({ name }) => <b>{name} tile</b>;' },
    { name: 'src/index.css', text: 'body { margin: 5px; }' }
  ] });
  for (const piece of [' tile', 'margin: 5px', 'TE9HTw==', '<script type="module">']) assert.ok(html.includes(piece), piece);
  assert.ok(!/%PUBLIC_URL%|src="\/src/.test(html));
});

console.log('Games for a computer, on a phone');

await check('the buttons are the keys the code reads, however it reads them', () => {
  const keys = (code) => {
    const k = keysInGame(`<script>${code}</script>`);
    return k && [Object.values(k.move).join(' '), k.act.join(' '), k.aside.join(' ')].join(' | ');
  };
  const arrows = 'ArrowLeft ArrowRight ArrowUp ArrowDown';
  assert.equal(keys("switch(e.key){case 'ArrowUp':a;break;case 'ArrowDown':b;break;case 'ArrowLeft':c;break;case 'ArrowRight':d} if(e.code==='Space')start()"), `${arrows} | Space | `);
  assert.equal(keys('keys[e.keyCode]=true; if(keys[37])x--; if(keys[39])x++; if(keys[32])shoot(); if(e.keyCode==82)reset()'), 'ArrowLeft ArrowRight | Space | KeyR');
  assert.equal(keys("if(keys['w'])a;if(keys['s'])b;if(keys.a)c;if(keys['d'])f;if(keys['e'])g;if(keys['ArrowUp'])q"), 'KeyA KeyD KeyW KeyS | KeyE | ');
  assert.equal(keys("this.cursors=this.input.keyboard.createCursorKeys();if(this.cursors.space.isDown)j;this.input.keyboard.addKey('R')"), `${arrows} | Space | KeyR`);
  assert.equal(keys("if(keyIsDown(LEFT_ARROW))x-=5;if(keyIsDown(RIGHT_ARROW))x+=5;function keyPressed(){if(key===' ')j()}"), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys('onKeyDown("left",()=>{});onKeyDown("right",()=>{});onKeyPress("space",jump)'), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys("const KEYS = ['d','f','j','k'];onkeydown=(e)=>KEYS.indexOf(e.key)"), ' | KeyD KeyF KeyJ KeyK | ');
  assert.equal(keys("if(['ArrowLeft','a'].includes(e.key))m(-1);if(['ArrowRight','d'].includes(e.key))m(1)"), 'ArrowLeft ArrowRight |  | ');
  assert.equal(keys('const KEY={LEFT:37,RIGHT:39,DOWN:40,UP:38,SPACE:32};switch(event.keyCode){case KEY.LEFT:break}'), `${arrows} | Space | `);
  assert.equal(keys("onkeydown=e=>down.add(e.key.toLowerCase());if(down.has('a')||down.has('arrowleft'))l();if(down.has('d')||down.has('arrowright'))r();if(down.has(' '))j()"), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys('const actions={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),Space:()=>hard()};onkeydown=e=>actions[e.code]?.()'), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys("this.wasd=this.input.keyboard.addKeys('W,A,S,D,SPACE')"), 'KeyA KeyD KeyW KeyS | Space | ');
  assert.equal(keys('document.addEventListener("keydown",t=>{"ArrowLeft"===t.key?n=-1:"ArrowRight"===t.key?n=1:" "===t.key&&s()})'), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys("<KeyboardControls map={[{ name: 'forward', keys: ['ArrowUp', 'KeyW'] }, { name: 'back', keys: ['ArrowDown', 'KeyS'] }, { name: 'left', keys: ['ArrowLeft', 'KeyA'] }, { name: 'right', keys: ['ArrowRight', 'KeyD'] }, { name: 'jump', keys: ['Space'] }]}>"), `${arrows} | Space | `);
  assert.equal(keys("if(/^[a-z]$/.test(e.key))guess(e.key);if(e.key==='Enter')go()"), ' |  | Enter', 'a typing game gets no letters');
  // Every engine has words of its own for its keys
  assert.equal(keys('const K=Phaser.Input.Keyboard.KeyCodes;k=this.input.keyboard.addKeys({left:K.LEFT,right:K.RIGHT,fire:K.X})'), 'ArrowLeft ArrowRight | KeyX | ');
  assert.equal(keys('if(kb.isHeld(ex.Keys.Left))l();if(kb.isHeld(ex.Keys.Right))r();if(kb.wasPressed(ex.Keys.Space))j()'), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys("kaplay({buttons:{jump:{keyboard:['space']},left:{keyboard:['left','a']},right:{keyboard:['right','d']}}})"), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys('if(app.keyboard.isPressed(pc.KEY_LEFT))l();if(app.keyboard.isPressed(pc.KEY_RIGHT))r()'), 'ArrowLeft ArrowRight |  | ');
  assert.equal(keys("Mousetrap.bind('left',l);Mousetrap.bind('right',r);Mousetrap.bind('space',s)"), 'ArrowLeft ArrowRight | Space | ');
  assert.equal(keys("if(e.key.startsWith('Arrow'))move(e.key.slice(5))"), 'ArrowLeft ArrowRight ArrowUp ArrowDown |  | ');
  assert.equal(keys("const KEY_PREFIX='game.v1';localStorage.getItem(KEY_PREFIX+KEY_BEST)"), null, 'names in a store are no keys');
  assert.equal(keys("const marks=['x','o'];cell.addEventListener('click',go)"), null, 'letters that are no keys');
});

await check('a game that answers fingers is left alone, one that knows a mouse gets a finger for it', () => {
  const page = (code) => `<script>${code}</script>`;
  assert.equal(readsTouch(page("addEventListener('touchstart',a);if(e.key==='ArrowLeft'||e.key==='ArrowRight')q")), true);
  assert.equal(readsTouch(page("start.addEventListener('pointerdown',go);if(e.key==='ArrowLeft'||e.key==='ArrowRight')q")), false, 'one press on Start does not steer');
  assert.deepEqual(fingerFor(page("c.addEventListener('mousemove',m)")), { mouse: true, drag: false });
  assert.deepEqual(fingerFor(page('new PointerLockControls(camera, document.body)')), { mouse: true, drag: false });
  assert.deepEqual(fingerFor(page("card.addEventListener('dragstart',m)")), { mouse: false, drag: true });
  assert.deepEqual(fingerFor(page("c.addEventListener('mousemove',m);c.addEventListener('touchmove',m)")), { own: true });
  assert.deepEqual(fingerFor(page("d.addEventListener('touchstart',a);d.addEventListener('touchend',b)")), { own: true }, 'a swipe');
  assert.equal(fingerFor(page("c.addEventListener('pointerdown',shoot)")), null);
  assert.equal(fingerFor(page("c.addEventListener('click',m)")), null, 'a click comes from a finger anyway');
  // p5, Phaser and KAPLAY hear a finger as their mouse: a second mouse from us would press everything twice
  assert.deepEqual(fingerFor(page('kaplay();onMousePress(jump);onMouseMove(aim)')), { own: true });
  assert.deepEqual(fingerFor(page('function setup(){createCanvas(400,400)} function mousePressed(){turn()}')), { mouse: true, drag: false, only: true });
  assert.deepEqual(fingerFor(page('function setup(){createCanvas(400,400)} function touchStarted(){turn()}')), { own: true });
  assert.deepEqual(fingerFor(page("new Phaser.Game(c);this.input.on('pointerdown',p=>{if(p.rightButtonDown())putFlag();else open()})")), { mouse: true, drag: false, hold: true, calm: true });
  assert.deepEqual(fingerFor(page("b.addEventListener('mousedown',e=>{if(e.button===2)flag(e);else open(e)})")), { mouse: true, drag: false, hold: true, calm: true });
  assert.deepEqual(fingerFor(page("b.addEventListener('mousedown',e=>{if(e.button===2)aim(e);else fire(e)})")), { mouse: true, drag: false, hold: true }, 'shots go off at once');
  assert.match(withSavedState(STAND_INS_SCRIPT, {}, '', { mouse: true, drag: false }), /var finger = \{"mouse":true,"drag":false\}, /);
  assert.match(withSavedState(STAND_INS_SCRIPT, {}), /var finger = null, /);
});

await check('two players at one keyboard get buttons for both, one player only once', () => {
  const pong = "addEventListener('keydown', (e) => { keys[e.key] = 1; }); if (keys['w']) p1.y -= 5; if (keys['s']) p1.y += 5; if (keys['ArrowUp']) p2.y -= 5; if (keys['ArrowDown']) p2.y += 5;";
  const duel = keysInGame(`<script>${pong}</script>`);
  assert.deepEqual([Object.values(duel.move), Object.values(duel.second.move)], [['KeyW', 'KeyS'], ['ArrowUp', 'ArrowDown']], 'the first player is the one on the left');
  const tanks = keysInGame(`<script>${pong} if (keys['a']) p1.x--; if (keys['d']) p1.x++; if (keys['ArrowLeft']) p2.x--; if (keys['ArrowRight']) p2.x++; if (keys[' ']) fire(p1); if (keys['Enter']) fire(p2); if (keys['r']) again();</script>`);
  assert.deepEqual([Object.keys(tanks.move).length, tanks.act, Object.keys(tanks.second.move).length, tanks.second.act, tanks.aside], [4, ['Space'], 4, ['Enter'], ['KeyR']], 'both can shoot');
  const alone = keysInGame(`<script>const player2 = new Bot(); ${pong.replace("if (keys['w'])", "if (keys['w'] || keys['ArrowUp'])")}</script>`);
  assert.deepEqual([alone.act, alone.second], [[], undefined]);
  assert.deepEqual(keysInGame("<script>onkeydown = (e) => { keys[e.code] = 1; }; if (keys.KeyA) l(); if (keys.KeyD) r(); if (keys.Space) jump();</script>").act, ['Space']);
});

await check('a finger held still is the right button, only where that one does something', () => {
  const hold = (code) => Boolean(fingerFor(`<script>${code}</script>`)?.hold);
  assert.equal(hold("cell.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleFlag(r, c); });"), true);
  assert.equal(hold('cell.oncontextmenu = function (e) { e.preventDefault(); flag(this); return false; };'), true);
  assert.equal(hold("board.addEventListener('mousedown', (e) => { if (e.button === 2) flag(e); });"), true);
  assert.equal(hold('<td onContextMenu={(e) => onFlag(e, i)}>'), true);
  assert.equal(hold('h("td",{onContextMenu:e=>{e.preventDefault(),f(i)}})'), true);
  assert.equal(hold('h("canvas",{onContextMenu:e=>e.preventDefault(),ref:c})'), false);
  assert.equal(hold("canvas.addEventListener('contextmenu', (e) => e.preventDefault());"), false);
  assert.equal(hold("canvas.addEventListener('contextmenu', e => { e.preventDefault(); });"), false);
  assert.equal(hold('window.oncontextmenu = () => false; canvas.oncontextmenu = function (e) { e.preventDefault(); return false; };'), false);
  assert.equal(Boolean(fingerFor('<body oncontextmenu="return false"><script>onclick = go</script>')?.hold), false);
});

await check('a game too big for its window is made just small enough, and a few pixels change nothing', () => {
  assert.equal(fitFor({ wide: 800, high: 600, innerWide: 400, innerHigh: 560 }), 0.5);
  assert.equal(fitFor({ wide: 800, high: 1200, innerWide: 1100, innerHigh: 600 }), 0.5);
  assert.equal(fitFor({ wide: 1100, high: 606, innerWide: 1100, innerHigh: 600 }), 1);
  assert.equal(growFor({ innerWide: 1920, innerHigh: 1080, boardWide: 800, boardHigh: 600 }).toFixed(2), '1.76');
  assert.equal(growFor({ innerWide: 1100, innerHigh: 620, boardWide: 800, boardHigh: 600 }), 1, 'large enough');
  assert.equal(growFor({ innerWide: 1100, innerHigh: 620, boardWide: 60, boardHigh: 60 }), 1, 'a picture, not a board');
  assert.equal(fitFor({ wide: 9000, high: 100, innerWide: 400, innerHigh: 560 }), 0.3);
  assert.equal(shareOf({ innerWide: 1000, boardWide: 600, boardLeft: 0, reach: 600 }), 0.6, 'a board in the corner stands in the middle');
  assert.equal(shareOf({ innerWide: 1000, boardWide: 600, boardLeft: 200, reach: 800 }), 1, 'it does already');
  assert.equal(shareOf({ innerWide: 1000, boardWide: 600, boardLeft: 0, reach: 940 }), 1, 'something stands beside it');
});

await check('a best score a game keeps for itself is found, and nothing else is taken for one', () => {
  assert.equal(bestIn({ highScore: '120' }), 120);
  assert.equal(bestIn({ 'snake.best': '40', theme: 'dark', level: '9' }), 40);
  assert.equal(bestIn({ 'nova-dash_high_score': '77.9' }), 77);
  assert.equal(bestIn({ save: '{"coins":900,"stats":{"bestScore":310}}' }), 310);
  assert.equal(bestIn({ leaderboard: '[{"name":"A","score":50},{"name":"B","score":65}]', highscores: '[10,90]' }), 90);
  assert.equal(bestIn({ bestTime: '31', coins: '500', score: '12', best_moves: '4', lastPlayed: '1766480000000' }), 0);
  assert.equal(bestIn({ best: '{broken' }), 0);
  assert.equal(keepsBest("localStorage.setItem('flappyHighScore', best)"), true);
  assert.equal(keepsBest("const KEY = 'orbit-best-score'; localStorage.setItem(KEY, s)"), true);
  assert.equal(keepsBest('localStorage.highscore = s'), true);
  assert.equal(keepsBest("localStorage.setItem('theme', 'dark')"), false);
  assert.equal(keepsBest('let bestScore = 0;'), false, 'kept nowhere');
});

await check('a thread of its own (a chess computer) runs beside the game, and questions never hang the page', async () => {
  const blobs = new Map();
  const more = { EventTarget, structuredClone, performance, Function, Symbol, clearInterval, setInterval,
    MessageEvent: class extends Event { constructor(type, init) { super(type); this.data = init.data; } },
    ErrorEvent: class extends Event { constructor(type, init) { super(type, init); this.message = init.message; } },
    fetch: async (url) => ({ text: async () => blobs.get(url) }) };
  const f = frame({}, '', {}, { more });
  f.run('var said = []; function start(url) { var w = new Worker(url); w.onmessage = function (e) { said.push(JSON.stringify(e.data)); }; w.onerror = function (e) { said.push(e.message); }; return w; }');
  blobs.set('blob:a', "self.onmessage = function (e) { var n = 0; for (var i = 0; i <= e.data.n; i++) n += i; self.postMessage({ sum: n, page: typeof document }); };");
  blobs.set('blob:b', "'use strict'; onmessage = (e) => { postMessage(Math.max(e.data, 2) * 2); }; // the end");
  blobs.set('blob:c', "function onmessage() { throw new Error('out of ideas'); }");
  blobs.set('blob:d', "var n = 0; setInterval(function () { postMessage('tick' + (++n)); }, 5);");
  f.run("start('blob:a').postMessage({ n: 10 }); start('blob:b').postMessage(4); start('blob:c').postMessage(0); var d = start('blob:d'); setTimeout(function () { d.terminate(); }, 70);");
  await new Promise((r) => setTimeout(r, 110));
  const said = f.run('said.slice()');
  for (const one of ['{"sum":55,"page":"undefined"}', '8', 'out of ideas', '"tick2"']) assert.ok(said.includes(one), `${one} in ${said}`);
  const ticks = f.run('said.length');
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(f.run('said.length'), ticks, 'a stopped thread is silent');
  assert.throws(() => f.run('while (prompt("Guess a number from 1 to 100") != 57) {}'), /input field/);
  const g = frame({}, '');
  assert.deepEqual([g.run('prompt("How many players (2 to 4)?")'), g.run('prompt("Your name?")')], ['2', 'Player']);
});

await check('files put by, the screen kept on: asked for and answered, nothing throws', async () => {
  const nav = { storage: { estimate: () => Promise.reject(new TypeError()), persist: () => Promise.reject(new TypeError()) }, wakeLock: { request: () => Promise.reject(new Error()) } };
  const f = frame({}, '', {}, { more: { navigator: nav } });
  assert.equal(await f.run("caches.open('v1').then((c) => c.addAll(['a.js'])).then(() => caches.match('a.js'))"), undefined);
  assert.equal(await f.run('navigator.storage.estimate().then((e) => e.usage)'), 0);
  assert.equal(await f.run("navigator.wakeLock.request('screen').then(async (l) => { await l.release(); return l.released; })"), true);
});

await check('a window for files is missing, so the download is taken; locks let one in after the other', async () => {
  const no = () => Promise.reject(new Error('the real one'));
  const f = frame({}, '', {}, { more: { showSaveFilePicker: no, cookieStore: { get: no }, navigator: { locks: { request: no, query: no } } } });
  assert.equal(f.run("'showSaveFilePicker' in window || 'cookieStore' in window"), false);
  assert.equal(await f.run(`(async () => {
    const said = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const first = navigator.locks.request('save', async (lock) => { said.push(lock.name); await wait(20); said.push('one'); throw new Error('broke'); }).catch((e) => said.push(e.message));
    const second = navigator.locks.request('save', { mode: 'exclusive' }, async () => { said.push('two'); return 7; });
    said.push(String(await navigator.locks.request('save', { ifAvailable: true }, (lock) => lock)));
    said.push(await second); await first;
    return said.join(' ');
  })()`), 'save null one broke two 7');
});

await check('camera and microphone: the game hears the no at once, and the page is told one time', async () => {
  class SpeechRecognition extends EventTarget { start() { throw new Error('the real one'); } }
  const f = frame({}, '', {}, { more: { SpeechRecognition, navigator: { mediaDevices: { getUserMedia() { throw new Error('the real one'); } }, webkitGetUserMedia() {} } } });
  f.sent.length = 0;
  assert.equal(await f.run("navigator.mediaDevices.getUserMedia({ video: true }).catch((e) => e.name)"), 'NotAllowedError');
  assert.equal(await f.run("new Promise((r) => navigator.webkitGetUserMedia({ audio: true }, () => r('yes'), (e) => r(e.name)))"), 'NotAllowedError');
  assert.equal(await f.run("new Promise((r) => { const ear = new SpeechRecognition(); ear.addEventListener('error', (e) => r(e.error)); ear.start(); })"), 'not-allowed');
  assert.equal(f.sent.filter((m) => m.type === 'NEXORA_CARTRIDGE_DENIED').length, 1);
});

await check('a button that would tweet a score shares it instead', () => {
  const f = frame({}, '', {}, { more: { URL, navigator: {} } });
  f.sent.length = 0;
  assert.equal(f.run("window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent('I got 120 in Cave Run!') + '&url=' + encodeURIComponent('https://a.example'), '_blank')"), null);
  f.run("window.open('https://example.com/shop?text=buy')");
  const shared = f.sent.filter((m) => m.type === 'NEXORA_CARTRIDGE_SHARE');
  assert.deepEqual(shared.map((m) => m.payload.text), ['I got 120 in Cave Run!']);
});

await check('a file started as a thread comes along inside the game', async () => {
  const page = await buildGame([
    { name: 'index.html', text: '<html><head><title>Chess</title></head><body><script src="game.js"></script></body></html>' },
    { name: 'game.js', text: 'const ai = new Worker("ai.js"); ai.postMessage(1); const two = new Worker("ai.js");' },
    { name: 'ai.js', text: 'importScripts("rules.js"); onmessage = (e) => postMessage(best(e.data)); // </script>' },
    { name: 'rules.js', text: 'function best(n) { return n + 1; }' }
  ]);
  assert.equal(page.html.match(/new Worker\(URL\.createObjectURL/g).length, 2);
  assert.ok(page.html.includes('return n + 1') && !page.html.includes('importScripts') && page.html.match(/<\/script>/g).length === 1);
  const vite = await buildGame([
    { name: 'index.html', text: '<html><head><title>Go</title></head><body><script type="module" src="/src/main.ts"></script></body></html>' },
    { name: 'src/main.ts', text: "import Deep from './deep.worker?worker'; const a: Worker = new Worker(new URL('./ai.worker.ts', import.meta.url), { type: 'module' }); const b = new Deep();" },
    { name: 'src/ai.worker.ts', text: "import { best } from './rules'; self.onmessage = (e: MessageEvent<number>) => self.postMessage(best(e.data));" },
    { name: 'src/deep.worker.ts', text: "import { best } from './rules'; self.onmessage = () => self.postMessage(best(99));" },
    { name: 'src/rules.ts', text: 'export const best = (n: number): number => n + 41;' }
  ]);
  assert.equal(vite.html.match(/new Worker\(URL\.createObjectURL/g).length, 2);
  assert.ok(!/MessageEvent<number>|new URL\(/.test(vite.html) && vite.html.includes('n + 41'));
});

await check('score calls and live play are heard in every spelling', async () => {
  const { detectScoreBridge } = await import('../portal/creator/GameDetailsSheet.js');
  const { speaksLive } = await import('../portal/components/liveGames.js');
  for (const call of ['window.NexoraCartridge?.reportScore(n)', 'NexoraCartridge.reportScore(n)', 'NexoraCartridge ?. reportScore?.(n)']) assert.ok(detectScoreBridge(`<script>${call}</script>`), call);
  assert.deepEqual(['const live = window.NexoraCartridge?.live;', 'NexoraCartridge.live.invite()', 'NexoraCartridge.lively', 'live.send(1)'].map(speaksLive), [true, true, false, false]);
});

await check('the small games are whole games that fit into a chat and pass the check', async () => {
  assert.equal(STARTERS.length, 32);
  for (const { id, title } of STARTERS) {
    const html = fs.readFileSync(path.join(root, `public/starters/${id}.txt`), 'utf8');
    const checked = validateCartridgeHtml(html);
    assert.ok(checked.valid, `${id}: ${checked.error}`);
    assert.ok(html.includes(`<title>${title}</title>`) && /reportScore\(/.test(html) && html.includes('const SETTINGS = {'), id);
    assert.ok(!/https?:\/\//.test(html), `${id} asks for something from outside`);
    // A page may not name a variable after these four: the whole script would be refused
    assert.ok(!/^(?:let|const)[^\n;]*\b(?:top|window|document|location) ?[=,;]/m.test(html), `${id} takes a name the browser keeps`);
    assert.ok(remixRequest({ title, author: 'NexoraPlay', wish: 'x'.repeat(1000), html }).length < 14_000, `${id} is long for a chat`);
    for (const loc of ['es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi']) { // in the player's language it still has to fit
      const { texts } = JSON.parse(fs.readFileSync(path.join(root, `public/starters/words-${loc}.json`), 'utf8'));
      const own = inWords(html, texts, loc);
      assert.ok(validateCartridgeHtml(own).valid && remixRequest({ title, author: 'NexoraPlay', wish: 'x'.repeat(1000), html: own }).length < 14_000, `${id} in ${loc}`);
    }
    assert.ok(fs.statSync(path.join(root, `public/starters/${id}.webp`)).size < 15_000, `${id} has a heavy picture`);
    assert.equal(starterFor(`starter-${id}`).title, title);
  }
  assert.equal(starterFor('starter-none'), null);
  assert.deepEqual(GROUPS.flatMap(([, ids]) => ids).sort(), STARTERS.map((s) => s.id).sort(), 'every small game stands once on /mini');
  const kept = new Map();
  globalThis.localStorage ??= { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, v); } };
  for (const id of ['pairs', 'sudoku', 'pairs']) rememberSmall(id);
  assert.deepEqual(lately().map((s) => s.id), ['pairs', 'sudoku'], 'the one played last comes first, and once');
  assert.deepEqual([...SMALL_SCORES.keys()].sort(), STARTERS.map((s) => `starter-${s.id}`).sort(), 'every small game has its board of the day');
  assert.equal(starterFor('cart-cave-bat-1'), null);
});

await check('an answer that was cut off, or that leaves parts out, is not taken for a whole game', async () => {
  const page = '<!DOCTYPE html><html><head><title>Dig</title><style>b{}</style></head><body><canvas></canvas><script>\nconst a = "<script";\nfunction draw() {';
  await assert.rejects(prepareGame({ text: page }), { code: 'cut_off' });
  await assert.rejects(prepareGame({ text: `Here you go:\n\`\`\`html\n${page}` }), { code: 'cut_off' });
  assert.ok((await prepareGame({ text: `${page}}\n</script></body></html>` })).html.includes('draw'));
  const two = async (second) => (await prepareGame({ text: `Here:\n\`\`\`html\n${page}\n  board.fillSt\n\`\`\`\n\nContinue\n\n\`\`\`${second}\n}\n</script></body></html>\n\`\`\`` })).html;
  assert.ok((await two("html\n  board.fillStyle = 'red';")).includes("function draw() {\n  board.fillStyle = 'red';\n}\n</script>"));
  assert.ok((await two("javascript\nfunction draw() {\n  board.fillStyle = 'red';")).includes("  board.fillStyle = 'red';\n}\n</script>"));
  const gaps = ['// ... rest of the code remains the same', '/* … existing styles … */', '<!-- ... keep the same head ... -->', '// [Previous functions stay the same]', '// Rest of your game loop goes here', '// ...(remaining code unchanged)...'];
  assert.deepEqual(gaps.map((g) => Boolean(leftOut(`let a;\n${g}\nlet b;`))), gaps.map(() => true));
  const whole = ['// the rest of the pieces fall', 'const x = [...rest];', '// ...', '// keep the same speed on every screen', '// existing gems glow', 'f(...existing, 1)', '// Remaining time in seconds', '/* previous position of the ball */'];
  assert.deepEqual(whole.filter((w) => leftOut(`let a;\n${w}\nlet b;`)), []);
  for (const { id } of STARTERS) assert.equal(leftOut(fs.readFileSync(path.join(root, `public/starters/${id}.txt`), 'utf8')), '');
});

await check('a link to a shared chat is not taken for code', async () => {
  for (const [url, name] of [['https://claude.ai/public/artifacts/0b1c-2d', 'claude.ai'], [' https://www.chatgpt.com/share/abc?x=1\n', 'chatgpt.com']]) {
    await assert.rejects(prepareGame({ text: url }), (err) => err.code === 'is_link' && err.params.name === name);
  }
  await assert.rejects(prepareGame({ text: 'https://a.example and more words' }), { code: 'not_playable' });
});

await check('a change to my own draft keeps its name and names nobody', () => {
  const mine = remixRequest({ title: 'My Game', author: 'Local Creator', wish: 'Faster', html: '<p>', own: true });
  assert.ok(!mine.includes('Local Creator') && !mine.includes('new name') && mine.includes('"My Game"'));
});

await check('a request the network swallowed is asked again, and a slow one is left alone', async () => {
  const http = await import('node:http');
  const asked = { lost: 0, half: 0, slow: 0, dead: 0 };
  const server = http.createServer((req, res) => {
    const what = req.url.slice(1);
    asked[what] += 1;
    if (what === 'dead' || (what === 'lost' && asked.lost === 1)) return;
    if (what === 'half' && asked.half === 1) { res.write('abc'); return; }
    if (what === 'slow') {
      for (let i = 0; i < 6; i += 1) setTimeout(() => (i < 5 ? res.write(`${i}`) : res.end('5')), i * 60);
      return;
    }
    res.end('whole');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const at = (what) => readSurely(`http://127.0.0.1:${server.address().port}/${what}`, { silentMs: 150 })
    .then(({ bytes }) => new TextDecoder().decode(bytes));
  try {
    assert.deepEqual(await Promise.all([at('lost'), at('half'), at('slow')]), ['whole', 'whole', '012345']);
    await assert.rejects(at('dead'));
    assert.deepEqual(asked, { lost: 2, half: 2, slow: 1, dead: 2 });
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

const folder = (dir) => {
  const at = path.join(root, 'tests/fixtures/games', dir);
  return fs.readdirSync(at, { recursive: true }).filter((f) => fs.statSync(path.join(at, f)).isFile()).map((f) => ({ name: f.split(path.sep).join('/'), text: fs.readFileSync(path.join(at, f), 'utf8') }));
};

await check('projects of several pages become one game: TanStack Start as Lovable writes it, and Next.js', async () => {
  const tower = await buildGame(folder('tile-tower'));
  assert.equal(tower.title, 'Tile Tower');
  for (const part of ['r0.update({ id: "/"', 'path: "play"', '.bg-primary {', 'animate-in', '--background: oklch(0.2 0.05 280)']) assert.ok(tower.html.replace(/_\w+\.Route\.update\(\{\s*id:/g, 'r0.update({ id:').includes(part), part);
  assert.ok(!/<urlset|error-capture/.test(tower.html), 'the half for the server stays out');
  // The same pages in a project that starts itself, from a page and a main file
  const own = await buildGame([...folder('tile-tower').filter((f) => !/router\.tsx|routeTree/.test(f.name)),
    { name: 'index.html', text: '<!doctype html><html><head><title>Tower</title></head><body><div id="app"></div><script type="module" src="/src/main.tsx"></script></body></html>' },
    { name: 'src/main.tsx', text: "import { createRoot } from 'react-dom/client';\nimport { RouterProvider, createRouter } from '@tanstack/react-router';\nimport { routeTree } from './routeTree.gen';\nconst router = createRouter({ routeTree, context: {} });\ncreateRoot(document.getElementById('app')).render(<RouterProvider router={router} />);" }]);
  assert.ok(/id="app"/.test(own.html) && /Tile Tower/.test(own.html));
  const mail = await buildGame(folder('moon-mail'));
  assert.equal(mail.title, 'Moon Mail');
  for (const part of ['path: "/play/[level]"', 'family=Press+Start+2P', ':root{--font-pixel:"Press Start 2P"']) assert.ok(mail.html.includes(part), part);
  assert.ok(!/["']html["']|["']body["'], \{/.test(mail.html), 'the frame of the document became a plain part');
});

await check('phone apps made with Expo and React Native become a game: pages, movement, touch, icons, sound', async () => {
  const frog = await buildGame(folder('pocket-frog'));
  assert.equal(frog.title, 'Pocket Frog');
  assert.ok(frog.html.includes('from "react-native-web"') && frog.html.includes('#root{display:flex'));
  assert.ok(/"play":\[\["(?:polygon|path)/.test(frog.html) && /"heart":\[\["path/.test(frog.html), 'icons by name');
  assert.ok(/path: "\/play"/.test(frog.html) && /path: "\/"/.test(frog.html), 'a page inside a group has the short address');
  assert.equal(validateCartridgeHtml(frog.html).valid, true);
  const plain = await buildGame([{ name: 'App.js', text: "import { View, Text } from 'react-native';\nimport { NavigationContainer } from '@react-navigation/native';\nimport { createBottomTabNavigator } from '@react-navigation/bottom-tabs';\nimport { GameEngine } from 'react-native-game-engine';\nimport { Audio } from 'expo-av';\nimport * as Notifications from 'expo-notifications';\nimport Ionicons from '@expo/vector-icons/Ionicons';\nimport { useFonts, PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';\nconst Tab = createBottomTabNavigator();\nexport default function App() { return <NavigationContainer><Tab.Navigator><Tab.Screen name=\"A\" component={View} /></Tab.Navigator></NavigationContainer>; }" }, { name: 'index.js', text: "import { registerRootComponent } from 'expo';\nimport App from './App';\nregisterRootComponent(App);" }]);
  assert.ok(plain.html.includes('GameEngine') && plain.html.includes('createTabs') && plain.html.includes('family=Press+Start+2P'));
});

await check('games made for Farcaster, Telegram, Discord or a phone shell hear what a plain browser would say', async () => {
  const kept = {};
  const shelf = Object.create({ getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: (k) => { delete kept[k]; } });
  const react = { useSyncExternalStore: (listen, now) => now(), useEffect() {}, useRef: () => ({}) };
  const start = (name) => { const module = { exports: {} }; new Function('module', 'exports', 'require', 'localStorage', SHIMS[name].code)(module, module.exports, () => react, shelf); return module.exports; };
  const { sdk } = start('@farcaster/frame-sdk');
  await sdk.actions.ready();
  assert.deepEqual([await sdk.isInMiniApp(), (await sdk.context).user.username], [false, 'player']);
  const app = start('@twa-dev/sdk').default;
  app.MainButton.setText('Play').show().onClick(() => {});
  assert.deepEqual([app.colorScheme, app.initDataUnsafe.user], ['dark', undefined]);
  const discord = new (start('@discord/embedded-app-sdk').DiscordSDK)('1');
  await discord.ready();
  assert.equal(start('@capacitor/core').Capacitor.isNativePlatform(), false);
  const { Preferences } = start('@capacitor/preferences');
  await Preferences.set({ key: 'best', value: '7' });
  assert.equal((await start('@capacitor/preferences').Preferences.get({ key: 'best' })).value, '7');
  const { init, id, lookup } = start('@instantdb/react');
  const db = init({ appId: 'x' });
  await db.transact([5, 9, 7].map((points) => db.tx.scores[id()].update({ points })));
  await db.transact(db.tx.scores[id()].update({ points: 1 }));
  assert.deepEqual(db.useQuery({ scores: { $: { where: { points: { $gt: 1 } }, order: { points: 'desc' }, limit: 2 } } }).data.scores.map((r) => r.points), [9, 7]);
  assert.equal(start('@instantdb/core').init({}).useQuery({ scores: {} }).data.scores.length, 4, 'still there after a reload');
  assert.equal(lookup('name', 'Mia'), 'name:Mia');
  assert.deepEqual([start('@clerk/nextjs').useUser().user.fullName, start('convex/react').useQuery('top').length], ['Player', 0]);

  const page = (code) => `<!DOCTYPE html><html><head><title>T</title></head><body><canvas></canvas><script type="module">${code}</script></body></html>`;
  const { html } = await prepareGame({ text: page("import { sdk } from 'https://esm.sh/@farcaster/miniapp-sdk@0.2';\nimport * as THREE from 'https://esm.sh/three';\nawait sdk.actions.ready();\nnew THREE.Scene();") });
  assert.ok(html.includes('displayName:"Player"') && /from\s*"three"/.test(html) && !html.includes('esm.sh'));
});

await check('scores and profiles that a project keeps online stay in the browser: Supabase and Base44', async () => {
  const kept = new Map();
  const shelf = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const start = (name) => { const module = { exports: {} }; new Function('module', 'exports', 'require', 'localStorage', SHIMS[name].code)(module, module.exports, () => ({}), shelf); return module.exports; };
  const supabase = start('@supabase/supabase-js').createClient('https://x.supabase.co', 'key');
  const heard = [];
  supabase.channel('board').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'scores' }, (p) => heard.push(p.new.name)).subscribe();
  assert.equal((await supabase.from('scores').insert({ name: 'Mia', score: 10 })).error, null);
  await supabase.from('scores').insert([{ name: 'Bo', score: 30 }, { name: 'Al', score: 20 }]);
  assert.deepEqual((await supabase.from('scores').select('*').order('score', { ascending: false }).limit(2)).data.map((r) => r.name), ['Bo', 'Al']);
  assert.equal((await supabase.from('scores').select('*').gt('score', 15).ilike('name', 'a%').single()).data.score, 20);
  assert.deepEqual([(await supabase.from('scores').select('*', { count: 'exact', head: true })).count, (await supabase.from('nobody').select().eq('id', 1).single()).error.code, (await supabase.rpc('top')).error.message], [3, 'PGRST116', 'This game has no server here']);
  assert.equal((await start('@supabase/supabase-js').createClient('u', 'k').from('scores').select()).data.length, 3, 'still there after a reload');
  const { data: { user } } = await supabase.auth.signInAnonymously();
  assert.ok(user.is_anonymous && (await supabase.auth.getSession()).data.session.user.id === user.id);
  await new Promise((done) => setTimeout(done, 5));
  assert.deepEqual(heard, ['Mia', 'Bo', 'Al']);
  const base44 = start('@base44/sdk').createClient({ appId: 'x' });
  for (const [player, points] of [['Mia', 5], ['Bo', 9]]) await base44.entities.Score.create({ player, points });
  assert.deepEqual([(await base44.entities.Score.list('-points', 1))[0].player, (await base44.entities.Score.filter({ player: 'Mia' })).length, (await base44.auth.me()).full_name], ['Bo', 1, 'Player']);
  await assert.rejects(base44.integrations.Core.InvokeLLM({ prompt: 'hi' }), /no server/);
});

await check('the calls of Claude, Websim, Spark and Gemini that their own pages offer come with the game, only when it names them', async () => {
  assert.equal(makerKits('<script>const storage = { get() {} }; storage.get("x");</script>'), '');
  const kits = makerKits("window.storage.get('a'); new WebsimSocket(); spark.kv.get('x'); __firebase_config");
  const kept = new Map();
  const window = { document: { title: 'x' } };
  const shelf = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; } };
  new Function('window', 'localStorage', kits.replace(/<\/?script>/g, ''))(window, shelf);
  await window.storage.set('best', '12');
  await window.storage.set('top:mia', { points: 4 }, true);
  assert.deepEqual([(await window.storage.get('best')).value, await window.storage.get('best', true), (await window.storage.get('top:mia', true)).value, (await window.storage.list('top:', true)).keys], ['12', null, '{"points":4}', ['top:mia']]);
  const room = new window.WebsimSocket();
  await room.initialize();
  const seen = [];
  room.subscribeRoomState((s) => seen.push(s.turn));
  room.updateRoomState({ turn: 2, old: null });
  await room.collection('score').create({ points: 3 });
  await room.collection('score').create({ points: 8 });
  assert.deepEqual([room.roomState, room.collection('score').getList().map((r) => r.points), room.collection('score').filter({ points: 3 }).getList().length, seen], [{ turn: 2 }, [8, 3], 1, [2]]);
  await window.spark.kv.set('n', [1]);
  assert.deepEqual([await window.spark.kv.get('n'), await window.spark.kv.keys(), window.__firebase_config], [[1], ['n'], '{}']);
  await assert.rejects(window.spark.llm('hi'), /no AI/);
});

await check('projects from Emergent, Manus and Trickle become a game', async () => {
  const root = 'ReactDOM.createRoot(document.getElementById("root")).render(<App/>);';
  const emergent = await buildGame([
    { name: 'frontend/public/index.html', text: '<!doctype html><html><head><title>Orbit Run</title><script src="https://assets.emergent.sh/scripts/emergent-main.js"></script></head><body><div id="root"></div></body></html>' },
    { name: 'frontend/src/index.js', text: `import React from "react";import ReactDOM from "react-dom/client";import App from "@/App";${root}` },
    { name: 'frontend/src/App.js', text: 'const API=`${process.env.REACT_APP_BACKEND_URL}/api`;export default function App(){return <h1>Orbit {API}</h1>}' },
    { name: 'backend/server.py', text: 'from fastapi import FastAPI' }
  ]);
  assert.match(emergent.html, /Orbit/);
  const manus = await buildGame([
    { name: 'client/index.html', text: '<!doctype html><html><head><title>Star Run</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script><script defer src="%VITE_ANALYTICS_ENDPOINT%/umami" data-website-id="%VITE_ANALYTICS_WEBSITE_ID%"></script></body></html>' },
    { name: 'client/src/main.tsx', text: 'import { trpc } from "@/lib/trpc";import { NAME } from "@shared/const";import { httpBatchLink } from "@trpc/client";import superjson from "superjson";import { createRoot } from "react-dom/client";const client=trpc.createClient({links:[httpBatchLink({url:"/api/trpc",transformer:superjson})]});createRoot(document.getElementById("root")!).render(<trpc.Provider client={client}><h1>{NAME}</h1></trpc.Provider>);' },
    { name: 'client/src/lib/trpc.ts', text: 'import { createTRPCReact } from "@trpc/react-query";import type { AppRouter } from "../../../server/routers";export const trpc = createTRPCReact<AppRouter>();' },
    { name: 'shared/const.ts', text: 'export const NAME="Star Run"' }, { name: 'server/routers.ts', text: 'export type AppRouter={}' }
  ]);
  assert.ok(!/umami/.test(manus.html) && /Star Run/.test(manus.html));
  const trickle = await buildGame([
    { name: 'index.html', text: '<!DOCTYPE html><html><head><title>T</title><script src="https://app.trickle.so/bridge/index.global.js"></script><script src="https://resource.trickle.so/vendor_lib/unpkg/react@18/umd/react.production.min.js"></script><script src="https://resource.trickle.so/vendor_lib/unpkg/react-dom@18/umd/react-dom.production.min.js"></script><script src="https://resource.trickle.so/vendor_lib/unpkg/@babel/standalone/babel.min.js"></script></head><body><div id="root"></div><script type="text/babel" src="components/Header.js"></script><script type="text/babel" src="app.js"></script></body></html>' },
    { name: 'app.js', text: `function App(){return <Header/>}${root}` }, { name: 'components/Header.js', text: 'function Header(){return <h1>Hi</h1>}' }
  ]);
  const checked = validateCartridgeHtml(trickle.html);
  assert.ok(checked.valid && !/trickle\.so/.test(checked.sanitizedHtml), 'no address of the tool is left');
});

await check('Tailwind 2 as one finished sheet becomes the classes the game uses', async () => {
  const made = await prepareGame({ text: '<!DOCTYPE html><html><head><title>Wind</title><link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet"></head><body class="bg-gray-900"><button class="px-4 bg-blue-500">Go</button><script>let a = 1;</script></body></html>' });
  assert.ok(/\.bg-blue-500/.test(made.html) && !/cdn\.tailwind|tailwind\.min/.test(made.html));
});

await check('pictures linked on other sites are drawn by ours, by what their names and the code say', async () => {
  const svg = (url) => decodeURIComponent(url.slice(url.indexOf(',') + 1));
  const size = (url) => /width="(\d+)" height="(\d+)"/.exec(svg(url)).slice(1).join('x');
  assert.match(drawPicture('https://a.example/x/star.png'), /^data:image\/svg\+xml/);
  assert.ok(svg(drawPicture('https://a.example/x/star.png')).includes('⭐'));
  assert.ok(svg(drawPicture('https://a.example/9f3.png', 'bird')).includes('🐤'), 'the code says what an unnamed picture is');
  assert.ok(svg(drawPicture('https://a.example/ship.png', 'player')).includes('🚀'), 'player says who, ship says what');
  assert.deepEqual(['https://placehold.co/64x32', 'https://picsum.photos/300/200', 'https://picsum.photos/seed/a/120', 'https://a.example/sky.png'].map((u) => size(drawPicture(u))), ['64x32', '300x200', '120x120', '800x600']);
  assert.equal(size(drawPicture('https://a.example/dude.png', 'dude', [32, 48, 9])), '288x48', 'a row of frames');
  for (const u of ['https://a.example/%E0%A4%A.png', 'https://a.example/"><b>.png', 'https://a.example/a.png?w=99999']) assert.ok(!/<b>/.test(svg(drawPicture(u))), u);

  assert.deepEqual(ownPictures('<img src="ship.png"> https://example.com'), { html: '<img src="ship.png"> https://example.com', script: '' });
  const game = fs.readFileSync(path.join(root, 'tests/fixtures/games/star-catcher.html'), 'utf8');
  const { html, script } = ownPictures(game);
  assert.match(html, /<img id="cat" src="data:image\/svg/);
  assert.match(html, /url\('data:image\/svg[^']+'\) center/);
  assert.ok(html.includes("this.load.image('sky', 'assets/skies/space3.png')"), 'the code itself stays as it is');
  class Media { set src(v) { this.at = v; } get src() { return this.at; } }
  class El { setAttribute(k, v) { this[k] = v; } setAttributeNS(n, k, v) { this[k] = v; } }
  class Xhr { open(...a) { this.asked = a; } }
  const window = { HTMLImageElement: Media, fetch: async (u) => u };
  const told = [];
  new Function('window', 'document', 'XMLHttpRequest', 'Element', 'parent', 'setTimeout', script.replace(/^<script>|<\/script>$/g, ''))(window, {}, Xhr, El, { postMessage: (m) => told.push(m) }, (fn) => fn());
  const x = new Xhr();
  x.open('GET', 'https://labs.phaser.io/src/games/firstgame/assets/dude.png', true);
  assert.equal(size(x.asked[1]), '288x48', 'the frames the game cuts out of it are there');
  x.open('GET', 'levels/one.json', true);
  assert.equal(x.asked[1], 'levels/one.json');
  assert.equal(size(Object.assign(new Media(), { src: 'https://labs.phaser.io/src/games/firstgame/assets/platform.png' }).src), '400x32');
  assert.deepEqual([told[0].type, told[0].payload.urls[0]], ['NEXORA_CARTRIDGE_PICTURES', 'https://placekitten.com/80/80']);
});

await check('sounds linked on other sites are played by ones of ours, by what their names and the code say', async () => {
  assert.equal(ownSounds('<audio src="coin.mp3"></audio> https://example.com'), '');
  const script = ownSounds("const jumpSound = new Audio('https://a.example/sfx/2013-preview.mp3'); play('https://a.example/laserShoot.wav')").replace(/<\/?script>/g, '');
  class Media { set src(v) { this.at = v; } get src() { return this.at; } }
  const window = { HTMLMediaElement: Media, Audio: class extends Media { constructor(u) { super(); if (u) this.at = u; } }, fetch: async (u) => u };
  class Xhr { open(...a) { this.asked = a; } }
  new Function('window', 'document', 'XMLHttpRequest', 'Element', 'parent', script)(window, { addEventListener() {} }, Xhr, { prototype: { setAttribute() {} } }, { postMessage() {} });
  const wav = (u) => Buffer.from(window.__nexoraSound(u).split(',')[1], 'base64');
  const long = (u) => (wav(u).length - 44) / 2 / 22050;
  assert.equal(wav('https://a.example/coin.mp3').toString('latin1', 0, 4), 'RIFF');
  assert.deepEqual(['coin', 'explosion', 'buttonClick', 'music/a', 'window', 'levelUp'].map((n) => Math.round(long(`https://a.example/${n}.mp3`) * 100)), [38, 90, 6, 960, 12, 90]);
  assert.equal(window.__nexoraSound('https://a.example/sfx/2013-preview.mp3'), window.__nexoraSound('https://a.example/jump.wav'), 'the code says it is a jump');
  assert.equal(window.__nexoraSound('sounds/coin.mp3'), null);
  assert.match(new window.Audio('https://a.example/coin.mp3').src, /^data:audio\/wav/);
  const x = new Xhr();
  x.open('GET', 'https://a.example/coin.mp3', true);
  assert.match(x.asked[1], /^data:audio/);
});

await check('a game with megabytes of pictures opens at once: nobody searches the pictures for links', async () => {
  let seed = 7;
  const run = Array.from({ length: 1_500_000 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[(seed = (seed * 16807) % 2147483647) & 63]).join('');
  const page = `<!DOCTYPE html><html><head><title>Heavy</title></head><body><img src="data:image/png;base64,${run}"><script>let a = 1;</script><p title="${'//a/b/'.repeat(50000)}"></p></body></html>`;
  const start = performance.now();
  const linked = normalizeCdnLibraries(page, { drop: true }).html;
  assert.equal(await inlineFonts(linked, 'https://x.example'), page);
  assert.equal(ownSounds(page), '');
  const took = performance.now() - start;
  assert.ok(took < 600, `took ${Math.round(took)} ms`);
});

await check('daisyUI: buttons, cards and themes of the classes in use, for Tailwind 3 pages and Tailwind 4 projects', async () => {
  const page = await prepareGame({ text: '<!DOCTYPE html><html data-theme="cupcake"><head><title>D</title><link href="https://cdn.jsdelivr.net/npm/daisyui@4.12.10/dist/full.min.css" rel="stylesheet"><script src="https://cdn.tailwindcss.com"></script></head><body class="bg-base-200 text-primary/50"><button class="btn btn-primary p-2">Go</button><div class="card card-bordered"></div></body></html>' });
  for (const part of ['.btn{', '.btn-primary{--btn-color:var(--color-primary)', '.card-bordered', '[data-theme="cupcake"]', '.bg-base-200', '.p-2']) assert.ok(page.html.replace(/\s*([{:;,])\s*/g, '$1').includes(part), part);
  assert.ok(!/\.navbar|\[data-theme="dracula"\]/.test(page.html), 'only what is used');
  const flat = page.html.replace(/\s+/g, ' ');
  assert.ok(flat.indexOf('--btn-p') < flat.indexOf('.p-2'), 'a class of Tailwind wins over the button');
  const project = await buildGame([{ name: 'src/App.jsx', text: 'import "./index.css";export default function App(){return <button className="btn btn-ghost">Go</button>}' }, { name: 'src/index.css', text: '@import "tailwindcss";\n@plugin "daisyui";' }]);
  assert.ok(/@layer components/.test(project.html) && /btn-ghost/.test(project.html));
  const own = await buildGame([{ name: 'src/App.jsx', text: 'import "./index.css";export default function App(){return <button className="btn p-3">Go</button>}' }, { name: 'src/index.css', text: '@import "tailwindcss";\n@plugin "daisyui" {\n themes: light --default;\n}\n@plugin "daisyui/theme" {\n name: "moss";\n default: true;\n --color-primary: oklch(55% 0.3 140);\n}\n.mine { color: red; }' }]);
  assert.ok(/\[data-theme="moss"\]/.test(own.html) && /55% 0\.3 140/.test(own.html) && /\.mine/.test(own.html) && /\.p-3/.test(own.html));
});

await check('icons by path and by name, looks by package, pictures from Figma', async () => {
  const made = await buildGame([{ name: 'App.tsx', text: "import React from 'react';\nimport { Icon } from '@iconify/react';\nimport PlayArrowIcon from '@mui/icons-material/PlayArrow';\nimport { VolumeUp } from '@mui/icons-material';\nimport Button from '@mui/material/Button';\nimport { Swiper } from 'swiper/react';\nimport 'swiper/css';\nimport hero from 'figma:asset/abc.png';\nexport default function App() { return <Button><PlayArrowIcon /><VolumeUp /><Icon icon=\"mdi:heart\" /><img src={hero} /><Swiper /></Button>; }" }]);
  for (const part of ['"mdi:heart":[["path"', '"PlayArrow":[[', '"VolumeUp":[[', 'from "@mui/material"', 'from "swiper/react"', 'swiper-bundle.css', 'data:image/gif']) assert.ok(made.html.includes(part), part);
});

await check('letters, icon fonts and looks that a project takes from its packages become links to ours', async () => {
  const made = await buildGame([
    { name: 'index.html', text: '<!doctype html><html><head><title>T</title></head><body><script type="module" src="/main.js"></script></body></html>' },
    { name: 'main.js', text: "import '@fontsource/press-start-2p';\nimport '@fontsource-variable/inter/wght.css';\nimport 'bootstrap-icons/font/bootstrap-icons.css';\nimport './style.css';\ndocument.body.className = 'bi bi-play';" },
    { name: 'style.css', text: 'body{font-family:"Press Start 2P"}' }
  ]);
  const { sanitizedHtml } = validateCartridgeHtml(made.html);
  for (const part of ['family=Press%20Start%202P', 'family=Inter%20Variable', '/vendor/icons/bi.css', 'body{font-family:"Press Start 2P"}']) assert.ok(sanitizedHtml.includes(part), part);
});

await check('a game made for Telegram, Yandex, Facebook, Kongregate, GameMonetize or Puter gets its answers', async () => {
  const own = (name) => fs.readFileSync(path.join(root, `public/vendor/own/${name}.js`), 'utf8');
  const kept = new Map();
  const win = { navigator: { language: 'de-DE' }, console, setTimeout, Promise, localStorage: { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k), key: (i) => [...kept.keys()][i], get length() { return kept.size; } }, document: { documentElement: {} } };
  const scores = [];
  const heard = [];
  Object.assign(win, { window: win, NexoraCartridge: { reportScore: (n) => scores.push(n) }, SDK_OPTIONS: { onEvent: (e) => heard.push(e.name) } });
  const context = vm.createContext(win);
  for (const name of ['telegram', 'yandex-games', 'fb-instant', 'kongregate', 'gamemonetize', 'puter']) vm.runInContext(own(name), context);
  win.Telegram.WebApp.MainButton.setText('Go').show();
  await new Promise((done) => win.Telegram.WebApp.CloudStorage.setItem('level', '4', done));
  assert.equal(await new Promise((done) => win.Telegram.WebApp.CloudStorage.getItem('level', (err, v) => done(v))), '4');
  const ya = await win.YaGames.init();
  const steps = [];
  await new Promise((done) => ya.adv.showRewardedVideo({ callbacks: { onOpen: () => steps.push('open'), onRewarded: () => steps.push('paid'), onClose: done } }));
  const player = await ya.getPlayer();
  await player.setData({ coins: 7 });
  await (await ya.getLeaderboards()).setLeaderboardScore('main', 120);
  await win.FBInstant.initializeAsync().then(() => win.FBInstant.startGameAsync());
  await win.FBInstant.player.setDataAsync({ best: 9 });
  await (await win.FBInstant.getLeaderboardAsync('main')).setScoreAsync(130.4);
  await new Promise((done) => win.kongregateAPI.loadAPI(done));
  win.kongregateAPI.getAPI().stats.submit('HighScore', 140);
  await win.puter.kv.set('name', 'Mia');
  await win.puter.kv.incr('runs');
  win.sdk.showBanner();
  await new Promise((done) => setTimeout(done, 5));
  assert.deepEqual([steps.join(), JSON.stringify(await player.getData()), JSON.stringify(await win.FBInstant.player.getDataAsync(['best'])), await win.puter.kv.get('name'), (await win.puter.kv.list()).join()], ['open,paid', '{"coins":7}', '{"best":9}', 'Mia', 'name,runs']);
  assert.deepEqual(scores, [120, 130, 140]);
  assert.deepEqual([...heard].sort(), ['SDK_GAME_PAUSE', 'SDK_GAME_START', 'SDK_READY']);
  await assert.rejects(win.puter.ai.chat('hi'), /no AI service/);
});

await check('a game for crisp-game-lib, pasted as nothing but its script', async () => {
  const code = fs.readFileSync(path.join(root, 'tests/fixtures/games/pearl-diver.js'), 'utf8');
  const { html, title } = await prepareGame({ text: code });
  assert.equal(title, 'PEARL DIVER');
  assert.deepEqual([...html.matchAll(/classic\/([\w.-]+)\.js"/g)].map((m) => m[1]), ['pixi7.min', 'pixi-filters5.min', 'sounds-some-sounds', 'crisp-game-lib']);
  assert.match(html, /onLoad\(\);/);
  const simple = (await prepareGame({ text: code.replace('theme: "pixel"', 'theme: "dark"') })).html;
  assert.doesNotMatch(simple, /pixi/);
});

await check('packages by web address, in every spelling the AI tools use', async () => {
  const left = async (script, head = '') => {
    const { html } = await prepareGame({ text: `<!DOCTYPE html><html><head><title>Tap</title>${head}</head><body><div id="root"></div><script type="module">${script}</script></body></html>` });
    const checked = validateCartridgeHtml(html, {});
    assert.ok(checked.valid, checked.error);
    assert.doesNotMatch(checked.sanitizedHtml, /https:\/\/[^"']*(?:esm\.|jspm|jsdelivr|skypack)/);
    return [...checked.sanitizedHtml.matchAll(/\bfrom\s*["']([^"']+)["']/g)].map((m) => m[1]).join(' ');
  };
  assert.equal(await left("import a from 'https://esm.sh/*canvas-confetti'; import { createRoot } from 'https://cdn.jsdelivr.net/npm/react-dom@18/client/+esm'; import { trait } from 'https://jspm.dev/koota'; a(createRoot, trait);"), 'canvas-confetti react-dom/client koota');
  // What the builder writes into the game itself has no address left at all
  assert.equal(await left("import { nanoid } from 'https://esm.sh/nanoid@5'; import { v4 } from 'https://cdn.jsdelivr.net/npm/uuid@9/+esm'; document.title = nanoid() + v4();"), '');
  assert.equal(await left("import { Heart } from 'lucide-react'; import React from 'react'; console.log(React.createElement(Heart));", '<script type="importmap">{"imports":{"react":"https://esm.sh/react@18","lucide-react":"https://esm.sh/lucide-react@0.263.1"}}</script>'), 'react');
});

await check('a story written in ink: its engine by address and by name, and the story is told', async () => {
  const page = (head, script) => `<!DOCTYPE html><html><head><title>Cave</title>${head}</head><body><div id="story"></div>${script}</body></html>`;
  const { html } = await prepareGame({ text: page('<script src="https://unpkg.com/inkjs/dist/ink.js"></script>', '<script>const story = new inkjs.Story(told); story.Continue();</script>') });
  assert.match(validateCartridgeHtml(html, {}).sanitizedHtml, /src="\/vendor\/classic\/ink-full\.min\.js"/);
  const box = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(root, 'public/vendor/classic/ink-full.min.js'), 'utf8'), box);
  const ink = await import(pathToFileURL(path.join(root, 'public/vendor/esm/inkjs-full.mjs')));
  const words = 'You wake in a cave.\n* Light the lamp\n  It burns.\n-> END';
  for (const { Compiler, Story } of [box.inkjs, ink, ink.default]) {
    const story = new Story(new Compiler(words).Compile().ToJson());
    assert.equal(story.Continue().trim(), 'You wake in a cave.');
    story.ChooseChoiceIndex(0);
    assert.match(story.ContinueMaximally(), /It burns/);
  }
});

await check('the code for the phone is still the one a reader read right', () => {
  // Every length from 1 to 213 bytes was read back with an outside reader; these stand for that drawing
  const print = (text) => createHash('sha256').update(qrMatrix(text).map((row) => row.join('')).join()).digest('hex').slice(0, 16);
  assert.equal(print('https://nexoraplay.pages.dev/g/PDvo-AHJU2'), '0b6b9865bb24a31d');
  assert.equal(print('https://nexoraplay.pages.dev/pt-br/game/grand-slam-tennis'), '13b750daa37ad9b9');
  assert.equal(print('x'.repeat(130)), 'f1c92c28d46483e2');
  assert.equal(print('é'.repeat(100)), '1902d22d34b3253b');
  assert.equal(qrMatrix('x'.repeat(214)), null);
});

console.log(`\n${passed} made-game checks passed.`);
