# Third-party libraries served from /vendor/

User games run in a sandbox that blocks outside hosts, so NexoraPlay serves these unmodified
library files itself. Games that link to them on jsDelivr, unpkg, cdnjs or esm.sh are pointed here
(see `shared/cdn-libraries.js`). Each file keeps its own license header.

| File | Library | Version | License |
| --- | --- | --- | --- |
| three.module.min.js | three.js | r187 | MIT, Copyright 2010-2026 Three.js Authors |
| GLTFLoader.js | three.js GLTFLoader add-on | r187 | MIT, Three.js Authors |
| OrbitControls.js | three.js OrbitControls add-on | 0.187.0 | MIT, Three.js Authors |
| pixi.min.mjs | PixiJS | 8.x | MIT, Copyright Mat Groves and PixiJS contributors |
| rapier2d-compat.mjs, rapier3d-compat.mjs | Rapier physics | see file | Apache-2.0, Dimforge |
| classic/phaser.min.js | Phaser | 3.90.0 | MIT, Copyright Phaser Studio Inc. |
| classic/p5.min.js | p5.js | 1.11.13 | LGPL-2.1, Processing Foundation and p5.js contributors. Served unmodified; source at https://github.com/processing/p5.js |
| classic/matter.min.js | Matter.js | 0.20.0 | MIT, Copyright Liam Brummitt and contributors |
| classic/howler.min.js | howler.js | 2.2.4 | MIT, Copyright James Simpson of GoldFire Studios |

Fonts in /fonts/ are open licensed too: Alegreya (SIL OFL 1.1, The Alegreya Project Authors, license in /fonts/ALEGREYA-OFL.txt).
Cipher Blocks checks words against the public-domain ENABLE word list.
