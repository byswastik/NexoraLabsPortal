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
| three-addons/… | three.js add-ons, names in shared/three-addons.js | 0.187.0 | MIT, Three.js Authors |
| esm/cannon-es.mjs | cannon-es | 0.20.0 | MIT, Copyright 2015 cannon.js Authors |
| esm/canvas-confetti.mjs, classic/confetti.min.js | canvas-confetti | 1.9.4 | ISC, Copyright Kiril Vatev |
| esm/simplex-noise.mjs | simplex-noise | 4.0.3 | MIT, Copyright Jonas Wagner |
| esm/kaplay.mjs, classic/kaplay.min.js | KAPLAY | 3001.0.19 | MIT, Copyright KAPLAY contributors |
| esm/kaboom.mjs, classic/kaboom.min.js | kaboom.js | 3000.1.17 | MIT, Copyright Replit |
| classic/three-r128.min.js, classic/three-r128/… | three.js and its classic add-ons | 0.128.0 | MIT, Copyright 2010-2021 Three.js Authors |
| classic/three-r159.min.js | three.js | 0.159.0 | MIT, Copyright 2010-2023 Three.js Authors |
| classic/react.min.js, classic/react-jsx-runtime.min.js | React, with NexoraPlay's own additions behind it (scripts/vendor-src/react-newer.js) | 18.3.1 | MIT, Copyright Facebook, Inc. and its affiliates |
| classic/react-dom.min.js | React DOM | 18.3.1 | MIT, Copyright Facebook, Inc. and its affiliates |
| classic/framer-motion.min.js | Motion (framer-motion) | 11.18.2 | MIT, Copyright Framer B.V. |
| classic/tone.min.js | Tone.js | 14.8.49 | MIT, Copyright 2014-2020 Yotam Mann |
| classic/pixi7.min.js | PixiJS | 7.4.2 | MIT, Copyright Mat Groves and PixiJS contributors |
| classic/pixi8.min.js | PixiJS | 8.24.0 | MIT, Copyright Mat Groves and PixiJS contributors |
| classic/cannon.min.js | cannon.js | 0.6.2 | MIT, Copyright 2015 cannon.js Authors |
| classic/jquery.min.js | jQuery | 3.7.1 | MIT, Copyright OpenJS Foundation and contributors |
| classic/simplex-noise.js | simplex-noise | 2.4.0 | MIT, Copyright Jonas Wagner |
| classic/lucide.min.js | lucide | 1.96.0 | ISC license, Copyright 2026 Lucide Icons and Contributors |
| classic/feather.min.js | feather-icons | 4.29.2 | MIT license, Copyright 2013-2023 Cole Bemis |
| classic/qrcodejs.min.js | qrcodejs2 | 0.0.2 | MIT license, Copyright 2012 davidshimjs |
| classic/qrcode-generator.js | qrcode-generator | 2.0.4 | MIT license, Copyright Kazuhiko Arase |
| classic/qrcode.min.js | qrcode | 1.4.4 | MIT license, Copyright 2012 Ryan Day |
| classic/party.min.js | party-js | 2.2.0 | MIT license, Copyright 2021 Ian Hornik |
| classic/js-confetti.min.js | js-confetti | 0.13.1 | MIT license, Copyright 2021 Vladimir Nikitin |
| classic/fireworks.min.js | fireworks-js | 2.10.8 | MIT license, Copyright 2021-2023 Vitalij Ryndin |
| classic/touch-punch.min.js | jquery-ui-touch-punch | 0.2.3 | MIT (or GPL v2), Copyright 2011-2014 Dave Furfero |
| classic/prop-types.min.js | prop-types | 15.8.1 | MIT, Copyright Facebook, Inc. |
| classic/mustache.min.js | mustache | 4.2.0 | MIT, Copyright Chris Wanstrath, Jan Lehnardt and mustache.js contributors |
| classic/handlebars.min.js | handlebars | 4.7.10 | MIT, Copyright Yehuda Katz |
| classic/mithril.min.js | mithril | 2.3.8 | MIT, Copyright Leo Horie |
| classic/zepto.min.js | zepto | 1.2.0 | MIT, Copyright Thomas Fuchs |
| classic/toastr.min.js, sheets/toastr.css | toastr | 2.1.4 | MIT, Copyright 2012-2015 Hans Fjällemark, John Papa and Tim Ferrell |
| classic/keymaster.js | keymaster | 1.6.2 | MIT, Copyright 2011-2013 Thomas Fuchs |
| classic/highlight.min.js, sheets/highlight.css | highlight.js | 11.13.0 | BSD-3-Clause, Copyright 2006 Ivan Sagalaev |
| classic/leaflet.min.js, sheets/leaflet.css | Leaflet | 1.9.4 | BSD-2-Clause, Copyright 2010-2023 Volodymyr Agafonkin, 2010-2011 CloudMade |
| classic/swiper.min.js, sheets/swiper.css | swiper | 14.5.0 | MIT license, Copyright 2019 Vladimir Kharlampidi |
| classic/aos.min.js, sheets/aos.css | aos | 2.3.4 | MIT license, Copyright 2015 Michał Sajnóg |
| classic/math.min.js | mathjs | 15.3.0 | Apache-2.0 license, Copyright Jos de Jong |
| classic/sweetalert.min.js | sweetalert | 2.1.2 | MIT license, Copyright 2014-present Tristan Edwards |
| classic/toastify.min.js, sheets/toastify.css | toastify-js | 1.12.0 | MIT license, Copyright 2018 apvarun |
| classic/notyf.min.js, sheets/notyf.css | notyf | 3.10.0 | MIT license, Copyright 2016-2020 Carlos Roso |
| classic/underscore.min.js | underscore | 1.13.9 | MIT license, Copyright 2009-2022 Jeremy Ashkenas, Julian Gonggrijp, and DocumentCloud and Investigative |
| classic/velocity.min.js | velocity-animate | 1.5.2 | MIT license, Copyright 2014 Julian Shapiro |
| classic/mo.min.js | @mojs/core | 1.7.1 | MIT license, Copyright 2023 Oleg Solomka, Xavier Foucrier, Jonas Sandstedt |
| classic/snap.svg.min.js | snapsvg | 0.5.1 | Apache-2.0 license, Copyright 2013 Adobe Systems Incorporated |
| classic/svg.min.js | @svgdotjs/svg.js | 3.2.12 | MIT license, Copyright 2012-2018 Wout Fierens |
| classic/raphael.min.js | raphael | 2.3.0 | MIT license, Copyright 2008-2010 Dmitry Baranovskiy |
| classic/pizzicato.min.js | pizzicato | 0.6.4 | MIT license, Copyright 2016 Alejandro Mantecon Guillen |
| classic/crafty.min.js | craftyjs | 0.9.0 | MIT license, Copyright 2010 Louis Stowasser |
| classic/phaser2.min.js | phaser-ce | 2.23.0 | MIT license, Copyright 2017 Richard Davey, Photon Storm Ltd. |
| classic/oimo.min.js | oimo | 1.0.9 | MIT license, Copyright 2010-2017 three.js authors |
| classic/axios.min.js | axios | 1.23.0 | MIT license, Copyright 2014-present Matt Zabriskie & Collaborators |
| classic/popmotion.min.js | popmotion | 11.0.5 | MIT license, Copyright 2019 Framer BV |
| classic/proton.min.js | proton-engine | 5.4.3 | MIT license, Copyright its authors |
| classic/cash.min.js | cash-dom | 8.1.5 | MIT license, Copyright 2014-2020 Ken Wheeler, 2020-present Fabio Spampinato |
| classic/matter-attractors.min.js | matter-attractors | 0.1.6 | MIT license, Copyright 2017 Liam Brummitt |
| classic/pts.min.js | pts | 1.0.3 | Apache-2.0 license, Copyright William Ngan |
| classic/abcjs.min.js | abcjs | 6.7.3 | MIT license, Copyright 2009-2026 Paul Rosen and Gregory Dyke |
| classic/pixi-sound.min.js | @pixi/sound | 5.2.3 | MIT license, Copyright 2017 Matt Karl, LLC |
| classic/tsparticles.min.js | tsparticles | 2.12.0 | MIT license, Copyright 2020 Matteo Bruni |
| classic/chessboard.min.js, sheets/chessboard.css | @chrisoakman/chessboardjs | 1.0.0 | MIT license, Copyright 2019 Chris Oakman |
| classic/rex/*.min.js | phaser3-rex-plugins | 1.80.20 | MIT license, Copyright 2018 Rex |
| classic/vanta/*.min.js | vanta | 0.5.24 | MIT license, Copyright 2020 Teng Bao |
| icons/bi.* | Bootstrap Icons | 1.13.2 | MIT license, Copyright 2019-2024 The Bootstrap Authors |
| icons/ri.* | Remix Icon | 4.2.0 | Apache-2.0 license, Copyright its authors |
| icons/bx.* | Boxicons | 2.1.4 | (CC-BY-4.0 OR OFL-1.1 OR MIT) license, Copyright 2015-2021 Aniket Suvarna |
| icons/ph*.* | Phosphor Icons | 2.1.2 | MIT license, Copyright 2020-2021 Phosphor Icons |
| icons/mdi.* | Material Design Icons (Pictogrammers) | 7.4.47 | Apache-2.0 license, Copyright Austin Andrews |
| icons/material*.woff2 | Material Icons by Google | 1.13.14 | Apache-2.0 license, Copyright its authors |
| icons/ion.json | Ionicons | 8.1.1 | MIT license, Copyright 2015-present Ionic |
| icons/chess.json | Chess men | - | NexoraPlay's own drawings, scripts/vendor-src/chess-pieces.mjs |
| fonts/*.woff2 (Orbitron, Press Start 2P and 120 more, names in shared/game-fonts.js) | Google Fonts families, from the @fontsource packages | 5.3 | SIL Open Font License 1.1; Luckiest Guy, Permanent Marker, Chewy, Special Elite and Ultra Apache 2.0; Copyright their authors |
| fonts/fa-*.woff2, fonts/fa-icons.json | Font Awesome Free | 7.3.1 | Icons CC BY 4.0, fonts SIL OFL 1.1, code MIT, Copyright Fonticons, Inc. |
| maker/babel.min.js | Babel (standalone) | 8.1.9 | MIT, Copyright Sebastian McKenzie and contributors |
| maker/tailwind/animate.css | tw-animate-css | 1.5.0 | MIT license, Copyright 2025 Wombosvideo |
| maker/tailwind/… | Tailwind CSS | 4.3.5 | MIT, Copyright Tailwind Labs, Inc. |
| maker/lucide-icons.json | Lucide icons (drawings only) | 1.96.0 | ISC, Copyright Lucide Contributors; some from Feather, MIT, Copyright Cole Bemis |
| esm/react-three-fiber.mjs, esm/react-three-drei.mjs, esm/react-three-rapier.mjs, esm/react-three-postprocessing.mjs | React Three Fiber, parts of Drei (packed by scripts/vendor-bundles.js; its text, skies and clouds are NexoraPlay's own), React Three Rapier, React Three Postprocessing | 8.18.0, 9.122.0, 1.5.0, 2.19.1 | MIT, Copyright Poimandres and contributors |
| esm/postprocessing.mjs | Postprocessing | 6.39.6 | Zlib, Copyright 2015 Raoul van Rüschen |
| esm/zustand.mjs | Zustand | 5.1.1 | MIT, Copyright Paul Henschel |
| esm/react-router-dom.mjs | React Router | 6.30.6 | MIT, Copyright React Training LLC and Remix Software Inc. |
| esm/react-query.mjs | TanStack Query | 5.108.9 | MIT, Copyright Tanner Linsley |
| esm/radix-ui.mjs | Radix Primitives | 1.9.1 | MIT, Copyright WorkOS |
| esm/zod.mjs | zod | 3.25.76 | MIT, Copyright Colin McDonnell |
| esm/date-fns.mjs | date-fns | 3.6.0 | MIT, Copyright its authors |
| esm/react-hook-form.mjs | react-hook-form | 7.94.0 | MIT, Copyright Beier |
| esm/immer.mjs | immer | 10.2.0 | MIT, Copyright Michel Weststrate |
| esm/jotai.mjs | jotai | 2.20.3 | MIT, Copyright Daishi Kato |
| esm/valtio.mjs | valtio | 1.13.2 | MIT, Copyright Daishi Kato |
| esm/emotion-react.mjs | @emotion/react | 11.14.0 | MIT, Copyright Emotion Contributors |
| esm/emotion-styled.mjs | @emotion/styled | 11.14.1 | MIT, Copyright its authors |
| esm/styled-components.mjs | styled-components | 6.7.0 | MIT, Copyright Glen Maddern |
| esm/react-spring-web.mjs | @react-spring/web | 9.7.5 | MIT, Copyright Paul Henschel |
| esm/react-spring-three.mjs | @react-spring/three | 9.7.5 | MIT, Copyright Paul Henschel |
| esm/use-gesture-react.mjs | @use-gesture/react | 10.3.1 | MIT, Copyright Paul Henschel |
| esm/react-dnd.mjs | react-dnd | 16.0.1 | MIT, Copyright its authors |
| esm/react-dnd-html5-backend.mjs | react-dnd-html5-backend | 16.0.1 | MIT, Copyright its authors |
| esm/react-dnd-touch-backend.mjs | react-dnd-touch-backend | 16.0.1 | MIT, Copyright Long Ho |
| esm/dnd-kit-core.mjs | @dnd-kit/core | 6.3.1 | MIT, Copyright Claudéric Demers |
| esm/dnd-kit-sortable.mjs | @dnd-kit/sortable | 8.0.0 | MIT, Copyright Claudéric Demers |
| esm/dnd-kit-utilities.mjs | @dnd-kit/utilities | 3.2.2 | MIT, Copyright Claudéric Demers |
| esm/dnd-kit-modifiers.mjs | @dnd-kit/modifiers | 7.0.0 | MIT, Copyright Claudéric Demers |
| esm/react-hot-toast.mjs | react-hot-toast | 2.6.1 | MIT, Copyright Timo Lins |
| esm/react-toastify.mjs | react-toastify | 10.0.6 | MIT, Copyright Fadi Khadra |
| esm/use-sound.mjs | use-sound | 4.0.4 | MIT, Copyright Josh Comeau |
| esm/react-confetti.mjs | react-confetti | 6.4.0 | MIT, Copyright Aaron Lampros |
| esm/react-use.mjs | react-use | 17.6.1 | Unlicense, Copyright @streamich |
| esm/cmdk.mjs | cmdk | 1.1.1 | MIT, Copyright Paco |
| esm/vaul.mjs | vaul | 1.1.2 | MIT, Copyright Emil Kowalski |
| esm/embla-carousel-react.mjs | embla-carousel-react | 8.6.0 | MIT, Copyright David Jerleke |
| esm/input-otp.mjs | input-otp | 1.5.0 | MIT, Copyright Guilherme Rodz |
| esm/react-resizable-panels.mjs | react-resizable-panels | 2.1.9 | MIT, Copyright Brian Vaughn |
| esm/react-konva.mjs | react-konva | 18.2.16 | MIT, Copyright its authors |
| esm/mitt.mjs | mitt | 3.0.1 | MIT, Copyright its authors |
| esm/eventemitter3.mjs | eventemitter3 | 5.0.4 | MIT, Copyright Arnout Kazemier |
| esm/bezier-easing.mjs | bezier-easing | 2.1.0 | MIT, Copyright Gaëtan Renaudeau |
| esm/chroma-js.mjs | chroma-js | 3.3.0 | BSD-3-Clause AND Apache-2.0, Copyright Gregor Aisch |
| esm/tinycolor2.mjs | tinycolor2 | 1.6.0 | MIT, Copyright Brian Grinstead |
| esm/xstate.mjs | xstate | 5.33.5 | MIT, Copyright David Khourshid |
| esm/xstate-react.mjs | @xstate/react | 4.1.3 | MIT, Copyright David Khourshid |
| esm/axios.mjs | axios | 1.23.0 | MIT, Copyright Matt Zabriskie |
| esm/react-day-picker.mjs | react-day-picker | 8.10.2 | MIT, Copyright Giampaolo Bellavite |
| esm/maath-random.mjs, esm/maath-easing.mjs, esm/maath-misc.mjs | maath | 0.10.8 | MIT, Copyright its authors |
| esm/hookform-resolvers-zod.mjs | @hookform/resolvers | 3.10.0 | MIT, Copyright bluebill1049 |
| esm/wouter.mjs | wouter | 3.13.0 | Unlicense, Copyright Alexey Taktarov |
| three-fonts/*.typeface.json | Helvetiker, Optimer and Gentilis from the three.js examples (made from the MgOpen fonts) | r128 | MgOpen license (free to use, change and pass on), Copyright Magenta Ltd. |
| esm/pinia.mjs, esm/vue-router.mjs, esm/vueuse-core.mjs | Pinia, Vue Router, VueUse | 3, 4, 13 | MIT, Copyright Eduardo San Martin Morote; Copyright Anthony Fu |
| esm/svelte.mjs, maker/svelte-compiler.mjs | Svelte | 5.63.0 | MIT, Copyright Svelte contributors |
| maker/vue-compiler.mjs | Vue's compiler for single files | 3.5.48 | MIT, Copyright Yuxi (Evan) You |
| esm/recharts.mjs | Recharts | 2.15.4 | MIT, Copyright Recharts Group |
| esm/sonner.mjs, esm/next-themes.mjs | Sonner, next-themes | 2.0.8, 0.4.6 | MIT, Copyright Emil Kowalski; Copyright Paco Coursey |
| classic/babylon.min.js | Babylon.js | 6.49.0 | Apache-2.0, Copyright Babylon.js contributors |
| classic/tween.min.js | tween.js | 25.0.0 | MIT, Copyright Tween.js authors |
| classic/stats.min.js | stats.js | 0.17.0 | MIT, Copyright stats.js authors |
| classic/dat.gui.min.js | dat.GUI | 0.7.9 | Apache-2.0, Copyright Data Arts Team, Google Creative Lab |
| classic/lil-gui.min.js | lil-gui | 0.21.0 | MIT, Copyright George Michael Brower |
| classic/vue.min.js | Vue | 3.5.48 | MIT, Copyright Yuxi (Evan) You and Vue contributors |
| classic/lodash.min.js | Lodash | 4.18.1 | MIT, Copyright OpenJS Foundation and contributors |
| classic/gsap.min.js | GSAP | 3.15.1 | GreenSock standard license (gsap.com/standard-license): free for use on any website; its notice stays in the file |
| classic/anime.min.js | anime.js | 3.2.2 | MIT, Copyright Julian Garnier |
| classic/seedrandom.min.js | seedrandom | 3.0.5 | MIT, Copyright David Bau |
| classic/p5.sound.min.js | p5.sound | 1.11.13 | MIT, Copyright Processing Foundation and p5.sound contributors |
| classic/gsap/*.min.js | GSAP plugins | 3.15.1 | GreenSock standard license, as GSAP itself |
| classic/nipplejs.min.js | nipplejs | 0.10.2 | MIT, Copyright Yoann Moinet |
| classic/zzfx.min.js, esm/zzfx.mjs | ZzFX | 1.4.0 | MIT, Copyright Frank Force |
| classic/jsfxr.min.js | jsfxr | 1.4.1 | Unlicense (public domain), Eric Fredricksen and Chris McCormick |
| classic/planck.min.js | planck.js | 1.5.1 | MIT, Copyright Ali Shakiba and Erin Catto |
| classic/box2d.min.js | Box2DWeb | 2.1.0-b | Zlib, Copyright Erin Catto and Uli Hecht |
| classic/chess.min.js, esm/chess.mjs | chess.js | 0.10.3, 1.4.0 | BSD-2-Clause, Copyright Jeff Hlywa |
| classic/sweetalert2.min.js | SweetAlert2 | 11.22.0 | MIT, Copyright Tristan Edwards and Limon Monte |
| classic/sortable.min.js | SortableJS | 1.15.7 | MIT, Copyright All contributors to Sortable |
| classic/interact.min.js | interact.js | 1.10.29 | MIT, Copyright Taye Adeyemi |
| classic/lz-string.min.js | lz-string | 1.5.0 | MIT, Copyright pieroxy |
| classic/dayjs.min.js | Day.js | 1.11.23 | MIT, Copyright iamkun |
| classic/localforage.min.js | localForage | 1.10.0 | Apache-2.0, Copyright Mozilla |
| classic/dexie.min.js | Dexie.js | 4.4.7 | Apache-2.0, Copyright David Fahlander |
| classic/idb.min.js, esm/idb.mjs | idb | 8.0.4 | ISC, Copyright Jake Archibald |
| classic/idb-keyval.min.js, esm/idb-keyval.mjs | idb-keyval | 6.3.0 | Apache-2.0, Copyright Jake Archibald |
| classic/moment.min.js | Moment.js | 2.31.0 | MIT, Copyright JS Foundation and other contributors |
| classic/two.min.js, esm/two.mjs | Two.js | 0.8.26 | MIT, Copyright Jono Brandel |
| classic/zdog.min.js | Zdog | 1.1.3 | MIT, Copyright Metafizzy |
| classic/kontra.min.js, esm/kontra.mjs | Kontra | 10.0.2 | MIT, Copyright Steven Lambert |
| classic/bootstrap.min.js, sheets/bootstrap.css | Bootstrap | 5.3.9 | MIT, Copyright The Bootstrap Authors |
| sheets/animate.css | Animate.css | 4.1.1 | MIT, Copyright Animate.css |
| sheets/nes.css | NES.css | 2.3.0 | MIT, Copyright B.C.Rikko |
| esm/yuka.mjs | Yuka | 0.7.8 | MIT, Copyright Yuka authors |
| esm/three-mesh-bvh.mjs | three-mesh-bvh | 0.10.1 | MIT, Copyright Garrett Johnson |
| classic/aframe.min.js | A-Frame | 1.7.1 | MIT, Copyright A-Frame authors |
| classic/createjs.min.js | CreateJS | 1.0.0 | MIT, Copyright gskinner.com, inc. |
| classic/konva.min.js | Konva | 9.3.22 | MIT, Copyright Anton Lavrenov and Eric Rowell |
| classic/fabric.min.js | Fabric.js | 5.3.0 | MIT, Copyright Printio |
| classic/pathfinding.min.js | PathFinding.js | 0.4.18 | MIT, Copyright Xueqiao Xu |
| classic/easystar.min.js | EasyStar.js | 0.4.4 | MIT, Copyright Bryce Neal |
| classic/rot.min.js | rot.js | 2.2.0 | BSD-3-Clause, Copyright Ondrej Zara |
| classic/littlejs.min.js | LittleJS | 1.31.5 | MIT, Copyright Frank Force |
| classic/hammer.min.js | Hammer.js | 2.0.10 | MIT, Copyright Jorik Tangelder |
| classic/typed.min.js | Typed.js | 2.1.0 | MIT, Copyright Matt Boldt |
| classic/d3.min.js | D3 | 7.9.0 | ISC, Copyright Mike Bostock |
| classic/chart.min.js | Chart.js | 4.4.9 | MIT, Copyright Chart.js contributors |
| classic/alpine.min.js | Alpine.js | 3.14.9 | MIT, Copyright Caleb Porzio and contributors |
| classic/preact.min.js, classic/preact-hooks.min.js | Preact | 10.26.5 | MIT, Copyright Jason Miller |
| classic/htm.min.js | htm | 3.1.1 | Apache-2.0, Copyright Google Inc. |
| classic/babylon-loaders.min.js, classic/babylon-gui.min.js | Babylon.js loaders and GUI | 6.49.0 | Apache-2.0, Copyright Babylon.js contributors |
| classic/particles.min.js | particles.js | 2.0.0 | MIT, Copyright Vincent Garreau |
| own/*.js, own/*.mjs (firebase-app, firebase-firestore, firebase-database, firebase-compat.js, supabase.js, online-play.js, web-fonts.js, telegram.js, yandex-games.js, fb-instant.js, gamemonetize.js, kongregate.js, puter.js, nothing.js, ai-kit, htm-preact) | NexoraPlay's own stand-ins for online services a game cannot reach: the same calls, no code of theirs |  | NexoraPlay |
| esm/redux.mjs | redux | 5.0.1 | MIT, Copyright redux contributors |
| esm/react-redux.mjs | react-redux | 9.3.2 | MIT, Copyright Dan Abramov |
| esm/reduxjs-toolkit.mjs | @reduxjs/toolkit | 2.17.0 | MIT, Copyright Mark Erikson |
| esm/mobx.mjs | mobx | 6.16.1 | MIT, Copyright Michel Weststrate |
| esm/mobx-react-lite.mjs | mobx-react-lite | 4.1.1 | MIT, Copyright Daniel K. |
| esm/nanostores.mjs | nanostores | 1.5.5 | MIT, Copyright Andrey Sitnik |
| esm/nanostores-react.mjs | @nanostores/react | 2.0.1 | MIT, Copyright Andrey Sitnik |
| esm/preact-signals-core.mjs | @preact/signals-core | 1.15.0 | MIT, Copyright @preact/signals-core contributors |
| esm/preact-signals.mjs | @preact/signals | 2.12.0 | MIT, Copyright @preact/signals contributors |
| esm/preact-signals-react.mjs | @preact/signals-react | 2.3.0 | MIT, Copyright @preact/signals-react contributors |
| esm/swr.mjs | swr | 2.5.1 | MIT, Copyright swr contributors |
| esm/use-immer.mjs | use-immer | 0.11.0 | MIT, Copyright Michel Weststrate |
| esm/react-use-measure.mjs | react-use-measure | 2.1.7 | MIT, Copyright Paul Henschel |
| esm/react-hotkeys-hook.mjs | react-hotkeys-hook | 4.6.2 | MIT, Copyright Johannes Klauss |
| esm/react-draggable.mjs | react-draggable | 5.0.0 | MIT, Copyright Matt Zabriskie |
| esm/react-rnd.mjs | react-rnd | 10.5.6 | MIT, Copyright bokuweb |
| esm/leva.mjs | leva | 0.9.36 | MIT, Copyright leva contributors |
| esm/formkit-auto-animate.mjs, esm/formkit-auto-animate-react.mjs | @formkit/auto-animate | 0.11.0 | MIT, Copyright Justin Schroeder |
| esm/react-three-cannon.mjs | @react-three/cannon | 6.6.0 | MIT, Copyright Paul Henschel |
| esm/react-chessboard.mjs | react-chessboard | 4.7.3 | MIT, Copyright Ryan Gregory |
| esm/react-markdown.mjs | react-markdown | 9.1.0 | MIT, Copyright Espen Hovlandsdal |
| esm/miniplex.mjs | miniplex | 2.0.0 | MIT, Copyright Hendrik Mans |
| esm/miniplex-react.mjs | miniplex-react | 2.0.1 | MIT, Copyright Hendrik Mans |
| esm/gl-matrix.mjs, classic/gl-matrix.min.js | gl-matrix | 3.4.4 | MIT, Copyright gl-matrix contributors |
| esm/poly-decomp.mjs, classic/decomp.min.js | poly-decomp | 0.3.0 | MIT, Copyright Stefan Hedman |
| esm/earcut.mjs | earcut | 3.3.0 | ISC, Copyright Volodymyr Agafonkin |
| esm/rbush.mjs | rbush | 4.0.1 | MIT, Copyright Volodymyr Agafonkin |
| esm/kdbush.mjs | kdbush | 4.1.0 | ISC, Copyright Vladimir Agafonkin |
| esm/quickselect.mjs | quickselect | 3.0.0 | ISC, Copyright Vladimir Agafonkin |
| esm/delaunator.mjs | delaunator | 5.1.0 | ISC, Copyright Vladimir Agafonkin |
| esm/fastnoise-lite.mjs | fastnoise-lite | 1.1.1 | MIT, Copyright fastnoise-lite contributors |
| esm/open-simplex-noise.mjs | open-simplex-noise | 3.0.0 | Unlicense, Josh Forisha |
| esm/bitecs.mjs | bitecs | 0.3.40 | MPL-2.0, Copyright Nathaniel Martin. Served unmodified but packed; source at https://github.com/NateTheGreatt/bitECS |
| esm/javascript-astar.mjs | javascript-astar | 0.4.1 | MIT, Copyright Brian Grinstead |
| esm/p2-es.mjs | p2-es | 1.2.3 | MIT, Copyright Stefan Hedman |
| esm/ecsy.mjs | ecsy | 0.4.3 | MIT, Copyright Mozilla Reality |
| esm/tonal.mjs | tonal | 6.20.1 | MIT, Copyright danigb@gmail.com |
| esm/pako.mjs | pako | 3.0.3 | (MIT AND Zlib), Copyright pako contributors |
| esm/marked.mjs, classic/marked.min.js | marked | 18.4.4 | MIT, Copyright Christopher Jeffrey |
| esm/decimal.js.mjs | decimal.js | 10.6.0 | MIT, Copyright Michael Mclaughlin |
| esm/big.js.mjs | big.js | 7.0.1 | MIT, Copyright Michael Mclaughlin |
| esm/bignumber.js.mjs | bignumber.js | 11.1.5 | MIT, Copyright Michael Mclaughlin |
| esm/file-saver.mjs, classic/filesaver.min.js | file-saver | 2.0.5 | MIT, Copyright Eli Grey |
| esm/jszip.mjs, classic/jszip.min.js | jszip | 3.10.2 | MIT (also offered under GPL-3.0), Copyright Stuart Knightley |
| esm/qrcode.mjs | qrcode | 1.5.4 | MIT, Copyright Ryan Day |
| esm/html2canvas.mjs, classic/html2canvas.min.js | html2canvas | 1.4.1 | MIT, Copyright Niklas von Hertzen |
| esm/jsfxr.mjs | jsfxr | 1.4.1 | MIT, Copyright jsfxr contributors |
| esm/hotkeys-js.mjs, classic/hotkeys.min.js | hotkeys-js | 4.1.5 | MIT, Copyright kenny wong |
| esm/mousetrap.mjs, classic/mousetrap.min.js | mousetrap | 1.6.5 | Apache-2.0 WITH LLVM-exception, Copyright Craig Campbell |
| esm/keyboardjs.mjs | keyboardjs | 2.8.1 | MIT, Copyright Robert Hurst |
| esm/screenfull.mjs | screenfull | 6.0.2 | MIT, Copyright Sindre Sorhus |
| esm/camera-controls.mjs | camera-controls | 3.1.2 | MIT, Copyright Yomotsu |
| esm/meshline.mjs | meshline | 3.3.1 | MIT, Copyright Jaume Sanchez |
| esm/three-spritetext.mjs | three-spritetext | 1.10.0 | MIT, Copyright Vasco Asturiano |
| esm/three-stdlib.mjs | three-stdlib | 2.36.1 | MIT, Copyright Paul Henschel |
| esm/three-bvh-csg.mjs | three-bvh-csg | 0.0.19 | MIT, Copyright Garrett Johnson |
| esm/lit.mjs | lit | 3.3.3 | BSD-3-Clause, Copyright Google LLC |
| esm/ogl.mjs | ogl | 1.0.11 | Unlicense, Nathan Gordon |
| esm/littlejsengine.mjs | littlejsengine | 1.31.5 | MIT, Copyright Frank Force |
| esm/excalibur.mjs | excalibur | 1.0.1 | BSD-2-Clause, Copyright excalibur contributors |
| esm/melonjs.mjs | melonjs | 20.24.0 | MIT, Copyright Olivier Biot |
| esm/twgl.js.mjs | twgl.js | 7.0.6 | MIT, Copyright Greggman |
| esm/regl.mjs, classic/regl.min.js | regl | 2.1.1 | MIT, Copyright Mikola Lysenko |
| esm/rxjs.mjs, esm/rxjs-operators.mjs | rxjs | 7.8.2 | Apache-2.0, Copyright Ben Lesh |
| esm/underscore.mjs | underscore | 1.13.9 | MIT, Copyright Jeremy Ashkenas |
| esm/ramda.mjs | ramda | 0.33.0 | MIT, Copyright Scott Sauyet |
| esm/roughjs.mjs, classic/rough.min.js | roughjs | 4.6.6 | MIT, Copyright Preet Shihn |
| classic/phaser4.min.js | Phaser | 4.3.0 | MIT, Copyright Phaser Studio Inc. |
| classic/p5v2.min.js | p5.js | 2.4.0 | LGPL-2.1, Processing Foundation and p5.js contributors. Served unmodified; source at https://github.com/processing/p5.js |
| classic/anime4.min.js | anime.js | 4.5.0 | MIT, Copyright Julian Garnier |
| classic/playcanvas1.min.js | PlayCanvas | 1.77.0 | MIT, Copyright PlayCanvas |
| classic/excalibur.min.js | Excalibur | 0.30.3 | BSD-2-Clause, Copyright 2013 Erik Onarheim |
| classic/playcanvas.min.js | PlayCanvas | 2.25.0 | MIT, Copyright PlayCanvas |
| classic/paper.min.js | Paper.js | 0.17.0 | MIT, Copyright Juerg Lehni and Jonathan Puckey |
| classic/p2.min.js | p2.js | 0.7.1 | MIT, Copyright Stefan Hedman |
| esm/three-webgpu.mjs, esm/three-tsl.mjs | three.js for WebGPU and its shading language | 0.187.0 | MIT, Copyright 2010-2026 Three.js Authors |
| esm/preact-compat.mjs | Preact, its React look-alike | 10.29.8 | MIT, Copyright Jason Miller |
| esm/ecctrl.mjs | ecctrl | 1.0.92 | MIT, Copyright Erdong Chen |
| esm/pixi-filters.mjs | pixi-filters | 6.1.5 | MIT, Copyright PixiJS Team |
| esm/pixi-sound.mjs | @pixi/sound | 6.2.0 | MIT, Copyright Matt Karl @bigtimebuddy |
| esm/pixi-tilemap.mjs | @pixi/tilemap | 5.0.2 | MIT, Copyright Ivan Popelyshev |
| esm/tweakpane.mjs | tweakpane | 4.0.5 | MIT, Copyright cocopon |
| esm/stats-gl.mjs | stats-gl | 4.2.3 | MIT, Copyright Renaud ROHLINGER |
| esm/alea.mjs | alea | 1.0.1 | MIT, Copyright Richard Hoffman |
| esm/headlessui-react.mjs | @headlessui/react | 2.2.10 | MIT, Copyright @headlessui/react contributors |
| esm/hello-pangea-dnd.mjs | @hello-pangea/dnd | 18.0.1 | Apache-2.0, Copyright Alex Reardon |
| esm/react-countup.mjs | react-countup | 6.5.3 | MIT, Copyright Glenn Reyes |
| esm/react-type-animation.mjs | react-type-animation | 3.2.0 | MIT, Copyright max37 |
| esm/react-simple-typewriter.mjs | react-simple-typewriter | 5.0.1 | MIT, Copyright awran5 |
| esm/react-parallax-tilt.mjs | react-parallax-tilt | 1.7.366 | MIT, Copyright Marko Kosir |
| esm/react-modal.mjs | react-modal | 3.16.3 | MIT, Copyright react-modal contributors |
| esm/react-select.mjs | react-select | 5.10.2 | MIT, Copyright Jed Watson |
| esm/react-slick.mjs | react-slick | 0.31.0 | MIT, Copyright Kiran Abburi |
| esm/re-resizable.mjs | re-resizable | 6.11.3 | MIT, Copyright bokuweb |
| esm/react-responsive-masonry.mjs | react-responsive-masonry | 2.9.1 | MIT, Copyright Cédric Delpoux |
| esm/react-swipeable.mjs | react-swipeable | 7.0.2 | MIT, Copyright react-swipeable contributors |
| esm/react-transition-group.mjs | react-transition-group | 4.4.5 | BSD-3-Clause, Copyright react-transition-group contributors |
| esm/react-error-boundary.mjs | react-error-boundary | 6.1.7 | MIT, Copyright Brian Vaughn |
| esm/react-intersection-observer.mjs | react-intersection-observer | 11.0.1 | MIT, Copyright Daniel Schmidt |
| esm/react-chartjs-2.mjs | react-chartjs-2 | 6.0.2 | MIT, Copyright Jeremy Ayerst |
| esm/qrcode.react.mjs | qrcode.react | 4.2.0 | ISC, Copyright Paul O’Shannessy |
| esm/react-qr-code.mjs | react-qr-code | 2.2.0 | MIT, Copyright Ross Khanas |
| esm/react-confetti-explosion.mjs | react-confetti-explosion | 3.0.3 | MIT, Copyright Ethan Herr |
| esm/lottie-web.mjs | lottie-web | 5.13.0 | MIT, Copyright lottie-web contributors |
| esm/lottie-react.mjs | lottie-react | 3.1.2 | MIT, Copyright David Gamote |
| esm/react-joystick-component.mjs | react-joystick-component | 6.2.1 | MIT, Copyright elmarti elmarti.tech@gmail.com |
| esm/suspend-react.mjs | suspend-react | 0.1.3 | MIT, Copyright Paul Henschel |
| esm/its-fine.mjs | its-fine | 2.1.1 | MIT, Copyright Cody Bennett |
| esm/react-three-csg.mjs | @react-three/csg | 3.3.0 | MIT, Copyright Paul Henschel |
| esm/swiper.mjs, esm/swiper-react.mjs, esm/swiper-modules.mjs | swiper | 14.5.0 | MIT, Copyright Vladimir Kharlampidi |
| esm/keen-slider.mjs, esm/keen-slider-react.mjs | keen-slider | 6.8.6 | MIT, Copyright Eric Beyer |
| esm/i18next.mjs | i18next | 27.2.16 | MIT, Copyright Jan Mühlemann |
| esm/react-i18next.mjs | react-i18next | 18.0.4 | MIT, Copyright Jan Mühlemann |
| esm/js-cookie.mjs | js-cookie | 3.0.8 | MIT, Copyright Klaus Hartl |
| esm/dompurify.mjs | dompurify | 3.5.2 | Apache-2.0 (also offered under MPL-2.0), Copyright Dr.-Ing. Mario Heiderich, Cure53 |
| esm/papaparse.mjs | papaparse | 5.7.2 | MIT, Copyright Matthew Holt |
| esm/crypto-js.mjs | crypto-js | 4.2.0 | MIT, Copyright Evan Vosberg |
| esm/md5.mjs | md5 | 2.3.0 | BSD-3-Clause, Copyright Paul Vorbach |
| esm/events.mjs | events | 3.3.0 | MIT, Copyright Irakli Gozalishvili |
| esm/buffer.mjs | buffer | 6.0.3 | MIT, Copyright Feross Aboukhadijeh |
| esm/tiny-emitter.mjs | tiny-emitter | 2.1.0 | MIT, Copyright Scott Corgan |
| esm/ts-pattern.mjs | ts-pattern | 5.9.2 | MIT, Copyright Gabriel Vergnaud |
| esm/tslib.mjs | tslib | 2.9.1 | 0BSD, Copyright Microsoft Corp. |
| esm/random-seed.mjs | random-seed | 0.3.0 | MIT, Copyright skratchdot |
| esm/prando.mjs | prando | 6.0.1 | MIT, Copyright Zeh Fernando |
| esm/randomcolor.mjs | randomcolor | 0.6.2 | CC0, Copyright David Merfield |
| esm/polished.mjs | polished | 4.3.1 | MIT, Copyright Brian Hough |
| esm/color.mjs | color | 5.0.3 | MIT, Copyright color contributors |
| esm/fraction.js.mjs | fraction.js | 5.3.4 | MIT, Copyright Robert Eisele |
| esm/mathjs.mjs | mathjs | 15.3.0 | Apache-2.0, Copyright Jos de Jong |
| esm/katex.mjs | katex | 0.19.1 | MIT, Copyright katex contributors |
| esm/short-uuid.mjs | short-uuid | 7.0.1 | MIT, Copyright Samuel Rouse |
| esm/recoil.mjs | recoil | 0.7.7 | MIT, Copyright recoil contributors |
| esm/yup.mjs | yup | 1.7.1 | MIT, Copyright @monasticpanic Jason Quense |
| esm/luxon.mjs | luxon | 3.7.2 | MIT, Copyright Isaac Cambron |
| esm/wavesurfer.js.mjs | wavesurfer.js | 8.1.6 | BSD-3-Clause, Copyright katspaugh |
| esm/ngraph.path.mjs | ngraph.path | 1.6.1 | MIT, Copyright Andrei Kashcha |
| esm/ngraph.graph.mjs | ngraph.graph | 20.1.2 | BSD-3-Clause, Copyright Andrei Kashcha |
| esm/behaviortree.mjs | behaviortree | 3.0.0-beta.1 | MIT, Copyright Georg Tavonius |
| esm/sudoku-gen.mjs | sudoku-gen | 1.0.3 | MIT, Copyright Pete Williams |
| esm/random-words.mjs | random-words | 2.0.1 | MIT, Copyright Apostrophe Technologies |
| esm/notistack.mjs | notistack | 3.0.2 | MIT, Copyright Hossein Dehnokhalaji |
| esm/mui-material.mjs | @mui/material | 9.6.0 | MIT, Copyright MUI Team |
| esm/chart.js.mjs | chart.js | 4.6.3 | MIT, Copyright chart.js contributors |
| esm/react-native-web.mjs | react-native-web | 0.22.0 | MIT, Copyright Nicolas Gallagher and Meta Platforms, Inc. |
| own/rapier2d-ready.mjs, own/rapier3d-ready.mjs | NexoraPlay | | our own two lines around Rapier |
| esm/popmotion.mjs | popmotion | 11.0.5 | MIT, Copyright Matt Perry |
| esm/oimo.mjs | oimo | 1.0.9 | MIT, Copyright lo-th |
| esm/pizzicato.mjs | pizzicato | 0.6.4 | MIT, Copyright Alejandro Mantecon Guillen |
| esm/velocity-animate.mjs | velocity-animate | 1.5.2 | MIT, Copyright velocity-animate contributors |
| esm/mojs-core.mjs | @mojs/core | 1.3.0 | MIT, Copyright Oleg Solomka |
| esm/ky.mjs | ky | 2.3.0 | MIT, Copyright Sindre Sorhus |
| esm/path-browserify.mjs | path-browserify | 1.0.1 | MIT, Copyright James Halliday |
| esm/tailwind-variants.mjs | tailwind-variants | 4.2.0 | MIT, Copyright Junior Garcia |
| esm/react-bootstrap.mjs | react-bootstrap | 2.10.10 | MIT, Copyright Stephen J. Collings |
| esm/react-tsparticles.mjs | react-tsparticles | 2.12.2 | MIT, Copyright Matteo Bruni |
| esm/tsparticles-slim.mjs | tsparticles-slim | 2.12.0 | MIT, Copyright Matteo Bruni |
| esm/tsparticles-react.mjs | @tsparticles/react | 3.0.0 | MIT, Matteo Bruni |
| esm/tsparticles-slim.mjs | @tsparticles/slim | 3.9.1 | MIT, Copyright Matteo Bruni |
| esm/tsparticles-engine.mjs | @tsparticles/engine | 3.9.1 | MIT, Copyright Matteo Bruni |
| esm/html-to-image.mjs | html-to-image | 2.3.3 | MIT, Copyright bubkooo |
| esm/dom-to-image.mjs | dom-to-image | 2.6.0 | MIT, Copyright Anatolii Saienko |
| esm/tonejs-midi.mjs | @tonejs/midi | 2.0.28 | MIT, Copyright Yotam Mann |
| esm/noisejs.mjs | noisejs | 2.1.0 | ISC, Joseph Gentle; the noise itself is in the public domain (Stefan Gustavson) |
| esm/perlin-noise.mjs | perlin-noise | 0.0.1 | BSD, Copyright Andrew Kelley |
| esm/maath.mjs | maath | 0.10.8 | MIT, Copyright maath contributors |
| icons/lucide.woff2, icons/lucide.json | lucide-static | 0.516.0 | ISC, Copyright Lucide Contributors; parts of Feather, MIT, Copyright Cole Bemis |
| classic/vue2.min.js | vue | 2.7.16 | MIT, Copyright Evan You |
| classic/jquery-ui.min.js, sheets/jqueryui.css | jquery-ui-dist | 1.13.3 | MIT, Copyright OpenJS Foundation and other contributors |
| classic/materialize.min.js, sheets/materialize.css | materialize-css | 1.0.0 | MIT, Copyright Alvin Wang, Alan Chang |
| sheets/bulma.css | bulma | 1.0.4 | MIT, Copyright Jeremy Thomas |
| sheets/pico.css | @picocss/pico | 2.1.1 | MIT, Copyright Lucas Larroche |
| sheets/water.css | water.css | 2.1.1 | MIT, Copyright Kognise |
| sheets/win98.css | 98.css | 0.1.21 | MIT, Copyright Jordan Scales |
| sheets/winxp.css | xp.css | 0.2.6 | MIT, Copyright Adam Hammad |
| sheets/win7.css | 7.css | 0.21.1 | MIT, Copyright khang-nd |
| sheets/normalize.css | normalize.css | 8.0.1 | MIT, Copyright normalize.css contributors |
| sheets/reset.css | reset-css | 5.0.2 | Unlicense, Copyright Eric Meyer |
| sheets/paper.css | papercss | 1.9.2 | ISC, Copyright Rhyne Vlaservich |
| sheets/mvp.css | mvp.css | 1.18.0 | MIT, Copyright Andy Brewer |
| sheets/simple.css | simpledotcss | 2.3.8 | MIT, Copyright kevquirk |
| sheets/sakura.css | sakura.css | 1.5.1 | MIT, Copyright Mitesh Shah |
| sheets/milligram.css | milligram | 1.4.1 | MIT, Copyright CJ Patoilo |
| sheets/skeleton.css | skeleton-css | 2.0.4 | MIT, Copyright Patrick Grimard |
| sheets/spectre.css | spectre.css | 0.5.9 | MIT, Copyright Yan Zhu |
| sheets/terminal.css | terminal.css | 0.7.5 | MIT, Copyright Jonas Duri |
| sheets/props.css | open-props | 1.7.23 | MIT, Copyright Adam Argyle |
| classic/havok.min.js | Havok Physics for the web (@babylonjs/havok) | 1.3.14 | MIT, Copyright 2023 Babylon.js |
| classic/ammo.min.js | ammo.js (from ammojs-typed) | 1.1.0 | zlib, Copyright ammo.js contributors; Bullet Physics, zlib, Copyright Erwin Coumans |
| maker/tailwind/daisyui.json | daisyui | 5.8.3 | MIT, Copyright Pouya Saadeghi |
| esm/pixi-react.mjs | @pixi/react | 8.0.5 | MIT, Copyright 2018 Patrick Brouwer |
| esm/pixi-viewport.mjs | pixi-viewport | 7.1.0 | MIT, Copyright 2017 YOPEY YOPEY LLC |
| esm/pixi-ui.mjs | @pixi/ui | 2.4.1 | MIT, Copyright 2022 PixiJS |
| esm/boardgame.io-client.mjs | boardgame.io | 0.50.2 | MIT, Copyright 2017 The boardgame.io Authors |
| esm/boardgame.io-react.mjs | boardgame.io | 0.50.2 | MIT, Copyright 2017 The boardgame.io Authors |
| esm/boardgame.io-core.mjs | boardgame.io | 0.50.2 | MIT, Copyright 2017 The boardgame.io Authors |
| esm/boardgame.io-ai.mjs | boardgame.io | 0.50.2 | MIT, Copyright 2017 The boardgame.io Authors |
| esm/boardgame.io-multiplayer.mjs | boardgame.io | 0.50.2 | MIT, Copyright 2017 The boardgame.io Authors |
| esm/honeycomb-grid.mjs | honeycomb-grid | 4.1.5 | MIT, Copyright 2017 Abbe Keultjes |
| esm/detect-collisions.mjs | detect-collisions | 10.10.2025 | MIT, Copyright Jacek Pietal |
| esm/flatbush.mjs | flatbush | 4.10.0 | ISC, Copyright 2022, Vladimir Agafonkin |
| esm/heap-js.mjs | heap-js | 4.0.2 | BSD-3-Clause, Copyright 2017, Ignacio Lago |
| esm/tinyqueue.mjs | tinyqueue | 3.0.0 | ISC, Copyright 2017, Vladimir Agafonkin |
| esm/priorityqueuejs.mjs | priorityqueuejs | 2.0.0 | MIT, Copyright Jano González |
| esm/poisson-disk-sampling.mjs | poisson-disk-sampling | 2.3.1 | MIT, Copyright 2015 Kevin Chapelier |
| esm/timohausmann-quadtree-js.mjs | @timohausmann/quadtree-js | 1.2.6 | MIT, Copyright 2012-2022 Timo Hausmann |
| esm/break_infinity.js.mjs | break_infinity.js | 2.2.0 | MIT, Copyright 2019 Timothy Stiles |
| esm/break_eternity.js.mjs | break_eternity.js | 2.2.2 | MIT, Copyright 2019 Timothy Stiles |
| esm/three.quarks.mjs | three.quarks | 0.18.0 | MIT, Copyright 2019 Forrest Sun |
| esm/three-csg-ts.mjs | three-csg-ts | 3.2.0 | MIT, Copyright 2020 Jiro Digital Ltd |
| esm/three-nebula.mjs | three-nebula | 13.3.0 | MIT, Copyright 2018 a-jie & rohan-deshpande |
| esm/usehooks-ts.mjs | usehooks-ts | 3.1.1 | MIT, Copyright 2020 Julien CARON |
| esm/ahooks.mjs | ahooks | 3.11.0 | MIT, Copyright ahooks contributors |
| esm/react-window.mjs | react-window | 1.8.11 | MIT, Copyright 2018 Brian Vaughn |
| esm/react-typed.mjs | react-typed | 2.0.12 | MIT, Copyright 2017 Mike |
| esm/typewriter-effect.mjs | typewriter-effect | 3.3.0 | MIT, Copyright 2016-2017 Tameem Safi |
| esm/lenis.mjs | lenis | 1.3.32 | MIT, Copyright 2024 darkroom.engineering |
| esm/lenis-react.mjs | lenis | 1.3.32 | MIT, Copyright 2024 darkroom.engineering |
| esm/an-array-of-english-words.mjs | an-array-of-english-words | 2.0.0 | MIT, Copyright 2014 Zeke Sikelianos |
| esm/unique-names-generator.mjs | unique-names-generator | 4.7.1 | MIT, Copyright 2018-2022 AndreaSonny |
| esm/react-countdown.mjs | react-countdown | 2.3.6 | MIT, Copyright 2019 Martin Veith |
| esm/react-intl.mjs | react-intl | 13.0.0 | BSD-3-Clause, Copyright 2019 Oath Inc |
| esm/use-local-storage-state.mjs | use-local-storage-state | 20.0.0 | MIT, Copyright Antonio Stoilkov |
| esm/redux-persist.mjs | redux-persist | 6.0.0 | MIT, Copyright 2017 Zack Story |
| esm/redux-persist-integration-react.mjs | redux-persist | 6.0.0 | MIT, Copyright 2017 Zack Story |
| esm/redux-persist-lib-storage.mjs | redux-persist | 6.0.0 | MIT, Copyright 2017 Zack Story |
| esm/kbar.mjs | kbar | 1.1.0 | MIT, Copyright 2021 Tim |
| esm/prismjs.mjs | prismjs | 1.30.0 | MIT, Copyright 2012 Lea Verou |
| esm/perfect-freehand.mjs | perfect-freehand | 1.2.3 | MIT, Copyright 2021 Stephen Ruiz Ltd |
| esm/signature_pad.mjs | signature_pad | 5.1.10 | MIT, Copyright 2018 Szymon Nowak |
| esm/react-sketch-canvas.mjs | react-sketch-canvas | 8.0.0 | MIT, Copyright 2018 Vinoth Pandian |
| esm/react-canvas-draw.mjs | react-canvas-draw | 1.2.1 | MIT, Copyright 2018 Martin Beierling |
| esm/dagre.mjs | dagre | 0.8.5 | MIT, Copyright 2012-2014 Chris Pettitt |
| esm/fflate.mjs | fflate | 0.8.4 | MIT, Copyright 2026 Arjun Barrett |
| esm/tinykeys.mjs | tinykeys | 4.0.1 | MIT, Copyright 2020 Jamie Kyle |
| esm/tunnel-rat.mjs | tunnel-rat | 0.1.2 | MIT, Copyright 2022 Poimandres |
| esm/wgpu-matrix.mjs | wgpu-matrix | 3.4.3 | MIT, Copyright 2022 Gregg Tavares |
| esm/flatqueue.mjs | flatqueue | 3.1.0 | ISC, Copyright 2025 Volodymyr Agafonkin |
| esm/chance.mjs | Chance | 1.1.13 | MIT, Copyright 2015 Victor Quinn |
| esm/party-js.mjs | party-js | 2.2.0 | MIT, Copyright 2021 Ian Hornik |
| esm/three-pathfinding.mjs | three-pathfinding | 1.3.0 | MIT, Copyright 2017 Don McCurdy |
| esm/navmesh.mjs | navmesh | 2.3.1 | MIT, Copyright 2017 Michael Hadley |
| esm/react-use-gesture.mjs | react-use-gesture | 9.1.3 | MIT, Copyright 2018-present Paul Henschel |
| esm/mobx-react.mjs | mobx-react | 9.2.2 | MIT, Copyright 2015 Michel Weststrate |
| esm/koota.mjs | koota | 0.6.6 | ISC, Poimandres |
| esm/koota-react.mjs | koota/react | 0.6.6 | ISC, Poimandres |
| esm/effector.mjs | effector | 23.5.2 | MIT, Copyright 2019 Zero Bias |
| esm/effector-react.mjs | effector-react | 23.3.0 | MIT, Copyright 2019 Zero Bias |
| esm/phaser-matter-collision-plugin.mjs | phaser-matter-collision-plugin | 1.0.0 | MIT, Michael Hadley |
| esm/phaser-navmesh.mjs | phaser-navmesh | 2.3.1 | MIT, Copyright 2017 Michael Hadley |
| esm/react-colorful.mjs | react-colorful | 5.9.0 | MIT, Copyright 2020-present Vlad Shilov |
| esm/culori.mjs | culori | 4.0.2 | MIT, Copyright 2018 Dan Burzo |
| esm/react-device-detect.mjs | react-device-detect, with ua-parser-js 1.0.42 | 2.2.3 | MIT, Copyright 2017 duskload; MIT, Copyright Faisal Salman |
| esm/nosleep.js.mjs | NoSleep.js | 0.12.0 | MIT, Copyright Rich Tibbett |
| esm/js-sha256.mjs | js-sha256 | 1.1.0 | MIT, Copyright 2014-2026 Chen, Yi-Cyuan |
| esm/react-virtuoso.mjs | react-virtuoso | 4.18.27 | MIT, Copyright 2020 Petyo Ivanov |
| esm/react-simple-keyboard.mjs | react-simple-keyboard | 3.8.304 | MIT, Copyright 2019 Francisco Hodge and project contributors |
| esm/uidotdev-usehooks.mjs | @uidotdev/usehooks | 2.4.1 | MIT, Copyright 2023 ui.dev |
| esm/n8ao.mjs | n8ao | 2.1.2 | CC0-1.0 |
| esm/three-custom-shader-material.mjs | three-custom-shader-material | 6.4.0 | MIT, Copyright 2024 Faraz Shaikh |
| esm/three-custom-shader-material-vanilla.mjs | three-custom-shader-material/vanilla | 6.4.0 | MIT, Copyright 2024 Faraz Shaikh |
| esm/gifuct-js.mjs | gifuct-js, with js-binary-schema-parser 2.0.3 | 2.1.2 | MIT, Copyright 2015 Matt Way |
| esm/react-tooltip.mjs | react-tooltip | 5.30.1 | MIT, Copyright 2022 ReactTooltip Team |
| esm/floating-ui-react.mjs | @floating-ui/react, with tabbable 6.5.3 | 0.27.20 | MIT, Copyright 2021-present Floating UI contributors; MIT, Copyright 2015 David Clark |
| esm/expr-eval.mjs | expr-eval | 2.0.2 | MIT, Copyright 2015 Matthew Crumley |
| esm/atropos.mjs | Atropos | 2.0.2 | MIT, Copyright 2021 Vladimir Kharlampidi |
| esm/atropos-react.mjs | atropos/react | 2.0.2 | MIT, Copyright 2021 Vladimir Kharlampidi |
| esm/react-flip-toolkit.mjs | react-flip-toolkit | 7.2.4 | MIT, Alex Holachek |
| esm/react-flip-move.mjs | react-flip-move | 3.0.5 | MIT, Copyright 2016-present Joshua Comeau |
| esm/compromise.mjs | compromise | 14.22.0 | MIT, Copyright 2026 Spencer Kelly |
| esm/inkjs-full.mjs | inkjs | 2.4.1 | MIT, Copyright Yannick Lohse and contributors |
| classic/phaser-raycaster.min.js | phaser-raycaster | 0.11.1 | ISC, Copyright 2026 Marcin Walczak |
| classic/crisp-game-lib.js | crisp-game-lib | 1.5.0 | MIT, Copyright 2022 ABA Games |
| classic/ink-full.min.js | inkjs | 2.4.1 | MIT, Copyright Yannick Lohse and contributors |
| classic/sounds-some-sounds.js | sounds-some-sounds | 3.1.1 | MIT, Copyright 2016 ABA Games |
| classic/gif-capture-canvas.js | gif-capture-canvas | 1.1.0 | MIT, ABA Games |
| classic/clone-deep.js | lodash.clonedeep | 4.5.0 | MIT, Copyright jQuery Foundation and other contributors |
| classic/pixi-filters5.min.js, classic/pixi-filters6.min.js | pixi-filters | 5.3.0, 6.1.5 | MIT, Copyright 2013-2017 Mathew Groves, Chad Engler |
| esm/nanoevents.mjs | nanoevents | 10.0.0 | MIT, Copyright 2016 Andrey Sitnik |
| esm/invariant.mjs | invariant | 2.2.4 | MIT, Copyright 2013-present, Facebook, Inc |
| esm/tiny-invariant.mjs | tiny-invariant | 1.3.3 | MIT, Copyright 2019 Alexander Reardon |
| esm/fast-deep-equal.mjs | fast-deep-equal | 3.1.3 | MIT, Copyright 2017 Evgeny Poberezkin |
| esm/remeda.mjs | remeda | 2.62.4 | MIT, Copyright Łukasz Sentkiewicz |
| esm/ml-matrix.mjs | ml-matrix | 6.15.1 | MIT, Copyright 2014 Michaël Zasso |
| esm/stitches-react.mjs | @stitches/react | 1.2.8 | MIT, Copyright @stitches/react contributors |
| esm/comlink.mjs | comlink | 4.4.2 | Apache-2.0, Copyright Google LLC |
| esm/mantine-hooks.mjs | @mantine/hooks | 7.17.8 | MIT, Copyright Vitaly Rtishchev |
| esm/antd.mjs | antd | 5.29.3 | MIT, Copyright 2015-present Ant UED |
| esm/vanilla-tilt.mjs | vanilla-tilt | 1.8.1 | MIT, Copyright 2017 Șandor Sergiu |
| esm/split-type.mjs | split-type | 0.3.4 | ISC, Copyright Luke Peavey |
| esm/js-chess-engine.mjs | js-chess-engine | 1.0.2 | MIT, Copyright 2020 Josef Jadrny |
| esm/pokersolver.mjs | pokersolver | 2.1.4 | MIT, Copyright 2016 James Simpson and GoldFire Studios, Inc |
| esm/sat.mjs | sat | 0.9.0 | MIT, Copyright 2012 - 2015 by Jim Riecken |
| esm/datastructures-js-priority-queue.mjs | @datastructures-js/priority-queue | 6.4.0 | MIT, Copyright 2020 Eyas Ranjous |
| esm/datastructures-js-queue.mjs | @datastructures-js/queue | 4.3.0 | MIT, Copyright 2020 Eyas Ranjous |
| esm/datastructures-js-heap.mjs | @datastructures-js/heap | 4.3.7 | MIT, Copyright 2020 Eyas Ranjous |
| esm/datastructures-js-graph.mjs | @datastructures-js/graph | 5.3.1 | MIT, Copyright 2020 Eyas Ranjous |
| esm/fast-simplex-noise.mjs | fast-simplex-noise | 4.0.0 | Unlicense |
| esm/js-quadtree.mjs | js-quadtree | 3.3.6 | MIT, Copyright 2018 Corentin THOMASSET |
| esm/react-timer-hook.mjs | react-timer-hook | 4.0.9 | ISC, Copyright 2018 Amr Labib |
| esm/react-katex.mjs | react-katex | 3.1.0 | MIT, Copyright Talysson |
| esm/prop-types.mjs | prop-types | 15.8.1 | MIT, Copyright 2013-present, Facebook, Inc |
| esm/mantine-core.mjs | @mantine/core | 7.17.8 | MIT, Copyright Vitaly Rtishchev |
| esm/mantine-notifications.mjs | @mantine/notifications | 7.17.8 | MIT, Copyright Vitaly Rtishchev |
| esm/xyflow-react.mjs | @xyflow/react | 13.1.0 | MIT, Copyright 2019-2025 webkid GmbH |
| esm/reactflow.mjs | reactflow | 11.11.4 | MIT, Copyright 2019-2023 webkid GmbH |
| esm/chakra-ui-react.mjs | @chakra-ui/react | 3.38.0 | MIT, Copyright 2019 Chakra Systems Inc |
| esm/chakra-ui-react-2.mjs | @chakra-ui/react | 2.10.10 | MIT, Copyright 2019 Segun Adebayo |
| esm/faker-js-faker.mjs | @faker-js/faker | 10.6.0 | MIT, Copyright 2022-2025 Faker |
| esm/highlight.js.mjs | highlight.js | 11.13.0 | BSD-3-Clause, Copyright 2006, Ivan Sagalaev |
| esm/react-p5.mjs | NexoraPlay's own, the calls of react-p5 around p5.js | | |
| esm/p5-wrapper-react.mjs | @p5-wrapper/react | 5.0.2 | MIT, Copyright 2016 P5 wrapper |
| classic/phaser.min.js | Phaser | 3.90.0 | MIT, Copyright Phaser Studio Inc. |
| classic/p5.min.js | p5.js | 1.11.13 | LGPL-2.1, Processing Foundation and p5.js contributors. Served unmodified; source at https://github.com/processing/p5.js |
| classic/matter.min.js | Matter.js | 0.20.0 | MIT, Copyright Liam Brummitt and contributors |
| classic/howler.min.js | howler.js | 2.2.4 | MIT, Copyright James Simpson of GoldFire Studios |

Fonts in /fonts/ are open licensed too: Alegreya (SIL OFL 1.1, The Alegreya Project Authors, license in /fonts/ALEGREYA-OFL.txt).
Cipher Blocks checks words against the public-domain ENABLE word list.
