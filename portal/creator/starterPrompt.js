/**
 * A prompt anyone can paste into any AI tool (Claude, ChatGPT, Gemini, Cursor, Antigravity…)
 * to get a game that runs well on NexoraPlay. Kept plain: no brand voice, no tool favouritism.
 * The library list must match what the sandbox serves offline (see buildCartridgeImportMap and
 * the classic-script vendor folder).
 */

import { LIVE_PROMPT } from './livePrompt.js';

export const STARTER_PROMPT = `Make me a browser game as ONE self-contained index.html file.

Rules so it runs on NexoraPlay:
- Everything in one file: HTML, CSS and JavaScript inline. Keep it under 500 KB.
- No network: no fetch, no external images, fonts or sounds. No camera and no microphone. Draw with canvas or SVG and make sound with the Web Audio API after the first tap or key press.
- You can keep the best score and progress with localStorage.
- If you need a library, use one of these and nothing else:
  - three.js as an ES module: import * as THREE from 'three'; (add-ons like OrbitControls and GLTFLoader: 'three/addons/controls/OrbitControls.js', 'three/addons/loaders/GLTFLoader.js')
  - PixiJS: import * as PIXI from 'pixi.js';
  - Rapier physics: import RAPIER from '@dimforge/rapier3d-compat'; (or '@dimforge/rapier2d-compat')
  - Phaser 3 or 4, p5.js, Matter.js, Howler.js, Tone.js or KAPLAY from cdn.jsdelivr.net (NexoraPlay swaps these for local copies)
- A React component in one .jsx or .tsx file, with Tailwind classes, lucide-react icons, and @react-three/fiber with @react-three/drei for 3D, is fine too.
- Fill the whole window and handle resizing. Support keyboard (arrows or WASD, space) and touch.
- A turn-based game can be played by two people through a link, without a server: put the whole match behind the address (location.href.split('?')[0] + '?match=' + ..., at most 1500 characters), hand it over with navigator.share or the clipboard, and read it from location.search on start.
${LIVE_PROMPT}
- A phone can be tilted to steer: listen to deviceorientation (gamma is left and right, beta is up and down), and call DeviceOrientationEvent.requestPermission() from the Start button where it exists. Keys and touch must work as well.
- Put the game's name in <title>.
- Show a clear start screen, a score, and a quick restart.
- Whenever the score changes, call: window.NexoraCartridge?.reportScore(score) (a whole number). This powers the daily score board.

The game I want: `;
