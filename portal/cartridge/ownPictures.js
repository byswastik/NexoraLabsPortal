/**
 * Pictures a game links on other sites. Nothing from outside loads in a game's frame, so such a game was
 * full of holes, or never got past its loading screen. Its links mostly say what is on a picture (ship.png,
 * and `load.image('enemy', …)` around it), so a drawing of that kind stands in: a ship, a coin, a sky.
 * The page tells the maker, see NEXORA_CARTRIDGE_PICTURES in portal/pages/CartridgePlay.js.
 */
import { apartFromData } from '../../shared/apart.js';

const HOSTS = 'picsum\\.photos|placehold\\.(?:co|it)|(?:via\\.)?placeholder\\.com|dummyimage\\.com|(?:images|source)\\.unsplash\\.com|loremflickr\\.com|placekitten\\.com|placebear\\.com|api\\.dicebear\\.com|robohash\\.org|ui-avatars\\.com|i\\.pravatar\\.cc|lh3\\.googleusercontent\\.com|storage\\.googleapis\\.com\\/[^?#]*\\/images?\\/';
const ADDRESS = `^(?:https?:)?\\/\\/(?:[^?#]+\\.(?:png|jpe?g|gif|webp|avif|bmp|svg)(?=[?#]|$)|(?:${HOSTS}))`;

/**
 * Draws one picture. It runs inside the game's frame too, handed over as text, so it uses nothing from
 * outside itself. `sheet` is `[width, height, count]` of the frames when the game asks for a row of them.
 */
export function drawPicture(url, hint, sheet) {
  const words = (t) => ` ${String(t).replace(/%20|[^A-Za-z0-9]+/g, ' ').replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase()} `;
  const path = String(url).replace(/^(?:https?:)?\/\//, '').replace(/[?#].*$/, '');
  const file = path.split('/').pop().replace(/\.\w+$/, '');
  const from = [words(hint || ''), words(file), words(path.replace(/^[^/]*/, ''))];
  const caption = /[?&]text=([^&#]+)/.exec(url)?.[1]; // placehold.co/64x64?text=Player
  if (caption) from[0] += words(caption.replace(/\+/g, ' '));
  if (/kitten/.test(path)) from[0] = ' cat ';
  if (/dicebear|robohash|avatar/.test(path)) from[0] += ' face ';
  let seed = 7;
  for (const c of file || path) seed = (seed * 31 + c.charCodeAt(0)) % 99991;
  const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const hue = seed % 360;

  // What is on it, by the first word that fits: [kind, width, height, words, emoji, turn]
  const KINDS = [
    ['normal', 256, 256, /normals?|bump|rough(?:ness)?|displacement|heightmap| ao|metalness/],
    ['pipe', 52, 320, /pipe|tube/],
    ['pattern', 256, 256, /texture|pattern|material|crate|hardwood|marble|lava|uv grid|carbon/],
    ['button', 200, 60, /button|btn/],
    ['shot', 14, 28, /bullet|laser|shot|missile|projectile|beam|torpedo|arrow| ammo/],
    ['glow', 64, 64, /particle|spark|flare|glow|smoke|dust| light|blur| orb |halo|shadow|snowflake/],
    ['boom', 64, 64, /explo|boom|blast/, '💥'],
    ['space', 800, 600, /space (?:\d|bg|back)|starfield|stars|galaxy|nebula|cosmos|universe|milky|deep space| space $/],
    ['night', 800, 600, /night|dark (?:bg|back|sky)|dungeon|cave/],
    ['sea', 800, 600, /underwater|ocean|sea (?:bg|back)|undersea/],
    ['sky', 800, 600, / (?:sky|skies|back|background|bg|backdrop|scene|landscape|forest|mountains?|hills?|clouds bg|city|desert|wallpaper|parallax|level|map|field|stage) /],
    ['ground', 400, 32, /ground|platform|floor|ledge|terrain/],
    ['tile', 64, 64, /tiles?|block|brick|wall|stone|dirt|grass|road|sand|wood|water|ice/],
    ['bar', 104, 24, /paddle|bat | bar |racket/],
    ['coin', 48, 48, /coin|gold|money|token|ring/],
    ['one', 64, 64, / (?:ufo|aliens?|invaders?)/, '👾'], ['one', 64, 64, /ship|rocket|spacecraft|fighter|starship|shuttle/, '🚀', -45],
    ['one', 48, 48, / star(?!t)/, '⭐'], ['one', 48, 48, /gem|diamond|jewel|crystal|ruby|emerald/, '💎'], ['one', 48, 48, /heart|life|lives|health/, '❤️'], ['one', 40, 40, /bomb|mine |tnt|grenade/, '💣'],
    ['one', 48, 48, /fire|flame/, '🔥'], ['one', 48, 48, / key/, '🔑'], ['one', 56, 56, /chest|treasure/, '🎁'], ['one', 48, 48, /potion|flask|bottle/, '🧪'], ['one', 56, 56, /shield/, '🛡️'], ['one', 56, 56, /sword|blade|dagger|weapon/, '🗡️'],
    ['one', 48, 48, /apple/, '🍎'], ['one', 48, 48, /banana/, '🍌'], ['one', 48, 48, /melon/, '🍉'], ['one', 48, 48, /orange/, '🍊'], ['one', 48, 48, /strawberr/, '🍓'], ['one', 48, 48, /cherr/, '🍒'], ['one', 48, 48, /grape/, '🍇'], ['one', 48, 48, /food|fruit/, '🍎'],
    ['one', 48, 48, /mushroom/, '🍄'], ['one', 48, 48, /carrot/, '🥕'], ['one', 48, 48, /pizza/, '🍕'], ['one', 48, 48, /burger/, '🍔'], ['one', 48, 48, /cake|cupcake/, '🧁'], ['one', 48, 48, /candy|sweet/, '🍬'], ['one', 48, 48, /egg/, '🥚'], ['one', 48, 48, /cheese/, '🧀'],
    ['one', 48, 40, /bird|flappy|chick|parrot/, '🐤'], ['one', 72, 64, /plane|jet |aircraft|chopper|helicopter/, '✈️', -45], ['one', 72, 56, /car |cars|vehicle|taxi|truck|kart/, '🚗'], ['one', 64, 64, /tank/, '🚜'], ['one', 72, 56, /boat|sail/, '⛵'],
    ['one', 64, 64, / cat |cats|kitty/, '🐱'], ['one', 64, 64, /dog|puppy/, '🐶'], ['one', 64, 64, /dino|rex /, '🦖'], ['one', 64, 64, /dragon/, '🐉'], ['one', 56, 48, /fish|shark/, '🐟'], ['one', 56, 56, /frog/, '🐸'], ['one', 48, 48, /bee |wasp/, '🐝'],
    ['one', 48, 48, /spider/, '🕷️'], ['one', 48, 48, /crab/, '🦀'], ['one', 56, 56, /snake/, '🐍'], ['one', 56, 56, /rabbit|bunny/, '🐰'], ['one', 56, 56, /bear|panda/, '🐼'], ['one', 56, 56, /penguin/, '🐧'], ['one', 48, 48, /mouse|rat /, '🐭'], ['one', 64, 64, /horse|unicorn/, '🦄'],
    ['one', 64, 64, /ghost/, '👻'], ['one', 64, 64, /zombie/, '🧟'], ['one', 64, 64, /skull|skeleton|bones/, '💀'], ['one', 64, 64, /robot| bot |mech/, '🤖'], ['one', 64, 64, /pumpkin/, '🎃'], ['one', 72, 72, /boss|dragon/, '👹'], ['one', 64, 64, /snowman/, '⛄'],
    ['foe', 56, 56, /enem|monster|slime|villain|baddie|goomba|creature|opponent|virus/],
    ['one', 96, 96, /tree|pine/, '🌳'], ['one', 64, 64, /cactus/, '🌵'], ['one', 56, 56, /flower|plant/, '🌻'], ['one', 128, 72, /cloud/, '☁️'], ['one', 96, 96, /sun /, '☀️'], ['one', 128, 128, /moon/, '🌕'], ['one', 128, 128, /earth|globe|world|planet|mars|jupiter/, '🌍'],
    ['one', 64, 64, /asteroid|meteor|comet|rock/, '☄️'], ['one', 64, 64, /box|package/, '📦'], ['one', 56, 56, /basketball/, '🏀'], ['one', 56, 56, /soccer|football/, '⚽'], ['one', 40, 40, /tennis/, '🎾'], ['one', 56, 56, /bowling/, '🎳'], ['one', 56, 56, /pin /, '📍'],
    ['ball', 40, 40, /ball|marble|sphere|circle|puck|bubble/], ['one', 48, 48, /flag|goal/, '🚩'], ['one', 48, 48, /trophy|cup|win/, '🏆'], ['one', 48, 48, /clock|timer/, '⏰'], ['one', 48, 48, /bolt|lightning|power|energy/, '⚡'], ['one', 48, 48, /balloon/, '🎈'], ['one', 48, 48, /present|gift/, '🎁'],
    ['logo', 320, 120, /logo|title|banner/], ['one', 80, 112, /card/, '🎴'],
    ['hero', 64, 72, /player|hero|dude|character|char |guy|man |men |boy|girl|woman|person|people|knight|ninja|mario|runner|sprite|avatar|face|profile|user|npc|warrior|wizard|soldier|pirate|princess|king|queen/]
  ];
  let found = null;
  for (const said of from) {
    const fits = KINDS.find((k) => k[3].test(said));
    // "player" and "enemy" say who, a file called ship.png says what
    if (fits && (!found || (/hero|foe/.test(found[0]) && fits[0] === 'one' && said !== from[2]))) found = fits;
  }
  const photo = /picsum|unsplash|loremflickr|placehold|placeholder|dummyimage/.test(path);
  const small = /placehold|placeholder|dummyimage/.test(path) && Number(/\/(\d+)/.exec(path)?.[1] || 0) < 200;
  let [kind, w, h, , emoji, turn] = found || (photo && !small ? ['sky', 800, 600] : ['thing', 64, 64]);
  // What is wrapped around something in a 3D scene is a surface, not a thing
  const planet = /earth|moon|mars|jupiter|venus|mercury|saturn|neptune|uranus|sun /.exec(from.join(''))?.[0];
  if ((/\/textures?\//.test(path) && /tile|ground|glow|sky/.test(kind) && !/sprite|sky|particle|spark|flare/.test(from.join(''))) || (planet && /\.jpe?g$/.test(path))) [kind, w, h] = ['pattern', planet ? 512 : 256, 256];
  if (emoji === '🚀' && /enem|alien|foe/.test(from[0])) turn += 180;

  // One square of a map: streets run on from one to the next, what lies between them differs
  const map = /(?:\/|^)\d{1,2}\/(\d+)\/(\d+)(?:@2x)?\.(?:png|jpe?g|webp)$/.exec(path);
  if (map) {
    seed = (Number(map[1]) * 7919 + Number(map[2]) * 104729) % 233280;
    const lots = [[0, 0, 56, 148], [72, 0, 108, 70], [72, 82, 108, 66], [192, 0, 64, 148], [0, 172, 56, 84], [72, 172, 108, 84], [192, 172, 64, 84]];
    const colors = ['#e9e4d8', '#e9e4d8', '#ded8ca', '#c5e3b4', '#e4ddd0', '#a9d3ea'];
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fff"/><path d="M64 0V256M186 0V256M0 160H256" stroke="#fbd98a" stroke-width="7"/>${lots.map(([x, y, a, b]) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="${colors[Math.floor(r() * colors.length)]}"/>`).join('')}</svg>`)}`;
  }

  // The size, where the address or the game says it
  const asked = sheet || /[?&]w(?:idth)?=(\d+)(?:.*?[?&]h(?:eight)?=(\d+))?/.exec(url) || /\/(\d{2,4})(?:[x/](\d{2,4}))?(?=[/.?#]|$)/.exec(photo || /kitten|bear|pravatar/.test(path) ? `/${path.replace(/^[^/]*\//, '')}` : '');
  if (sheet) [w, h] = sheet;
  else if (asked) { const n = Number(asked[1]); const m = Number(asked[2] || 0); h = Math.min(2048, m || (photo && !/placehold|dummy/.test(path) && /unsplash/.test(path) ? Math.round(n * 0.66) : n)); w = Math.min(2048, n); }
  if (/labs\.phaser\.io|phaser/.test(path) && !sheet) { if (kind === 'one' || kind === 'coin' || kind === 'foe') { w = Math.min(w, 32); h = Math.min(h, 32); } if (kind === 'hero') { w = 32; h = 48; } }

  const flat = (a, b, id = 'a') => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const box = (fill, more = '') => `<rect width="${w}" height="${h}" fill="${fill}" ${more}/>`;
  const dots = (n, max) => Array.from({ length: n }, () => `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h * max).toFixed(1)}" r="${(0.5 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`).join('');
  const hills = (y, color) => { const p = [0, 1, 2, 3, 4].map((i) => [(i * w) / 4, h * (y + (r() - 0.5) * 0.16)]); let d = `M0 ${h}L0 ${p[0][1].toFixed(1)}`; for (let i = 1; i < 5; i += 1) d += `Q${((p[i - 1][0] + p[i][0]) / 2).toFixed(1)} ${(Math.min(p[i - 1][1], p[i][1]) - h * 0.07).toFixed(1)} ${p[i][0]} ${p[i][1].toFixed(1)}`; return `<path d="${d}L${w} ${h}Z" fill="${color}"/>`; };
  const cloud = (x, y, s) => `<g fill="#fff" opacity=".85" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})"><ellipse cx="0" cy="0" rx="46" ry="16"/><circle cx="-16" cy="-10" r="17"/><circle cx="12" cy="-15" r="21"/></g>`;

  // One drawing, `step` being its place in a row of frames: a small hop, so that a walk is seen to move
  const one = (step) => {
    const hop = step % 2 ? -h * 0.04 : 0;
    if (kind === 'one' || kind === 'boom') {
      const size = Math.min(w, h) * 0.8 * (kind === 'boom' && sheet ? 0.4 + (0.6 * (step % 8)) / 7 : 1);
      return `<text x="${w / 2}" y="${(h / 2 + size * 0.35 + hop).toFixed(1)}" font-size="${size.toFixed(1)}" text-anchor="middle" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif" ${turn ? `transform="rotate(${turn} ${w / 2} ${h / 2})"` : ''}>${emoji}</text>`;
    }
    if (kind === 'hero' || kind === 'foe') {
      const skin = kind === 'foe' ? '#e5484d' : `hsl(${from[0].length > 2 ? 212 : hue} 80% 55%)`;
      const leg = (x, up) => `<rect x="${x}" y="${76 + (up ? -5 : 0)}" width="16" height="22" rx="7" fill="#1f2937"/>`;
      const eyes = '<circle cx="46" cy="40" r="9" fill="#fff"/><circle cx="70" cy="40" r="9" fill="#fff"/><circle cx="49" cy="41" r="4.5" fill="#111"/><circle cx="73" cy="41" r="4.5" fill="#111"/>';
      const extra = kind === 'foe' ? '<path d="M24 20L30 2L42 14ZM76 14L82 0L92 20Z" fill="#8f1d22"/><path d="M36 28L54 34M82 28L64 34" stroke="#5a0f13" stroke-width="5" stroke-linecap="round"/><path d="M42 64Q58 52 74 64" stroke="#5a0f13" stroke-width="5" fill="none" stroke-linecap="round"/>'
        : '<path d="M46 58Q58 68 70 58" stroke="#10203a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M14 26Q54 -4 98 22L98 30L14 32Z" fill="#facc15"/>';
      return `<svg x="0" y="${hop.toFixed(1)}" width="${w}" height="${h}" viewBox="0 0 112 100" preserveAspectRatio="xMidYMax meet">${leg(34, step % 4 === 1)}${leg(62, step % 4 === 3)}<rect x="14" y="10" width="84" height="76" rx="30" fill="${skin}" stroke="#0b1220" stroke-opacity=".35" stroke-width="3"/>${eyes}${extra}</svg>`;
    }
    const mid = Math.min(w, h) / 2;
    if (kind === 'coin') return `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${(mid * 0.9 * (sheet ? Math.abs(Math.cos((step * Math.PI) / 6)) * 0.85 + 0.15 : 1)).toFixed(1)}" ry="${mid * 0.9}" fill="#fbbf24" stroke="#b45309" stroke-width="${mid * 0.12}"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${mid * 0.28}" ry="${mid * 0.5}" fill="#fde68a"/>`;
    if (kind === 'ball') return `<radialGradient id="b" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="hsl(${hue} 85% 62%)"/><stop offset="1" stop-color="hsl(${hue} 85% 34%)"/></radialGradient><circle cx="${w / 2}" cy="${h / 2}" r="${mid * 0.96}" fill="url(#b)"/>`;
    if (kind === 'glow') return `<radialGradient id="b"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="${w / 2}" cy="${h / 2}" r="${mid}" fill="url(#b)"/>`;
    if (kind === 'shot') { const thin = Math.min(w, h) * 0.5; return `<rect x="${(w - (w > h ? w * 0.92 : thin)) / 2}" y="${(h - (w > h ? thin : h * 0.92)) / 2}" width="${w > h ? w * 0.92 : thin}" height="${w > h ? thin : h * 0.92}" rx="${thin / 2}" fill="#fde047" stroke="#f97316" stroke-width="${thin * 0.22}"/>`; }
    if (kind === 'tile') {
      const look = /grass/.test(from.join('')) ? ['#7ccf55', '#8a5a34'] : /water/.test(from.join('')) ? ['#7dd3fc', '#2563eb'] : /ice/.test(from.join('')) ? ['#f0fbff', '#9bd8f2'] : /sand/.test(from.join('')) ? ['#fde9a9', '#dcb765'] : /road/.test(from.join('')) ? ['#4b5563', '#374151'] : /brick|wall/.test(from.join('')) ? ['#c2603f', '#a44a2f'] : /stone/.test(from.join('')) ? ['#b8bec9', '#8b93a3'] : /dirt|wood/.test(from.join('')) ? ['#b07a4b', '#8a5a34'] : [`hsl(${hue} 65% 62%)`, `hsl(${hue} 60% 46%)`];
      return `<rect width="${w}" height="${h}" fill="${look[1]}"/><rect width="${w}" height="${h * 0.24}" fill="${look[0]}"/>${/brick|wall/.test(from.join('')) ? `<path d="M0 ${h / 2}H${w}M${w / 2} 0V${h / 2}M${w / 4} ${h / 2}V${h}M${w * 0.75} ${h / 2}V${h}" stroke="#7a2f1c" stroke-width="${h * 0.05}"/>` : ''}<rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2"/>`;
    }
    return `<rect x="${w * 0.08}" y="${h * 0.08}" width="${w * 0.84}" height="${h * 0.84}" rx="${mid * 0.36}" fill="hsl(${hue} 75% 58%)" stroke="hsl(${hue} 70% 34%)" stroke-width="${mid * 0.1}"/><circle cx="${w * 0.36}" cy="${h * 0.34}" r="${mid * 0.16}" fill="#fff" opacity=".7"/>`;
  };

  let body;
  let wide = w;
  if (sheet) {
    const n = sheet[2];
    body = Array.from({ length: n }, (_, i) => `<svg x="${i * w}" width="${w}" height="${h}" overflow="hidden">${one(i)}</svg>`).join('');
    wide = w * n;
  } else if (kind === 'space' || kind === 'night') body = `<defs>${flat(kind === 'space' ? '#070b1f' : '#0c1430', kind === 'space' ? '#1d1240' : '#2a2452')}</defs>${box('url(#a)')}${dots(90, 1)}${kind === 'night' ? hills(0.78, '#0a0f24') : `<circle cx="${w * 0.78}" cy="${h * 0.24}" r="${Math.min(w, h) * 0.09}" fill="#c9a7ff" opacity=".7"/>`}`;
  else if (kind === 'sea') body = `<defs>${flat('#38bdf8', '#0b3b6f')}</defs>${box('url(#a)')}${dots(30, 1)}${hills(0.86, '#0a2c50')}`;
  else if (kind === 'sky') body = `<defs>${flat('#6ec6ff', '#e6f7ff')}</defs>${box('url(#a)')}${cloud(w * 0.2, h * 0.2, w / 700)}${cloud(w * 0.68, h * 0.3, w / 560)}${hills(0.72, '#a9d99a')}${hills(0.84, '#77c06a')}`;
  else if (kind === 'normal') body = box(/normal/.test(from.join('')) ? '#8080ff' : '#808080');
  else if (kind === 'pattern') {
    const all = from.join('');
    const [a, b, f] = planet ? { earth: ['#1c5fae', '#5aa653', '.012 .02'], moon: ['#6f737c', '#c3c6cd', '.02 .03'], mars: ['#8e3b1f', '#d9824f', '.015 .03'], 'sun ': ['#f97316', '#fde047', '.02 .03'] }[planet] || ['#a9825a', '#e6cfa5', '.004 .05'] : /water|sea/.test(all) ? ['#1d6fb8', '#7cc7ef', '.02 .06'] : /grass|terrain/.test(all) ? ['#3f7d32', '#7fb857', '.09'] : /wood|crate|floor/.test(all) ? ['#7b4a25', '#b98250', '.01 .12'] : /lava/.test(all) ? ['#4a0d05', '#ff7a1a', '.03'] : /sand/.test(all) ? ['#d3ad66', '#f0d9a0', '.3'] : /brick/.test(all) ? ['#9a4630', '#c96f50', '.05 .1'] : ['#7c8493', '#b9c0cc', '.05'];
    body = `<defs><filter id="n" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="3" seed="${seed % 50}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 0 0 0 -.4"/><feComposite operator="in" in="SourceGraphic"/></filter></defs>${box(a)}${box(b, 'filter="url(#n)"')}${/crate/.test(all) ? `<path d="M6 6H${w - 6}V${h - 6}H6ZM6 6L${w - 6} ${h - 6}M${w - 6} 6L6 ${h - 6}" fill="none" stroke="#5b3517" stroke-width="${w * 0.08}"/>` : ''}`;
  } else if (kind === 'ground') body = `<defs>${flat('#7ccf55', '#4f9a35')}</defs><rect width="${w}" height="${h}" rx="${Math.min(8, h / 4)}" fill="#8a5a34"/><rect width="${w}" height="${h * 0.42}" rx="${Math.min(8, h / 4)}" fill="url(#a)"/>`;
  else if (kind === 'pipe') body = `<defs><linearGradient id="a"><stop offset="0" stop-color="#3f9b3a"/><stop offset=".35" stop-color="#9be36b"/><stop offset="1" stop-color="#2f7a2c"/></linearGradient></defs><rect x="${w * 0.06}" width="${w * 0.88}" height="${h}" fill="url(#a)" stroke="#1d4f1b" stroke-width="2"/><rect x="1" y="1" width="${w - 2}" height="${Math.min(26, h * 0.2)}" rx="3" fill="url(#a)" stroke="#1d4f1b" stroke-width="2"/>`;
  else if (kind === 'bar') body = `<defs>${flat(`hsl(${hue} 85% 68%)`, `hsl(${hue} 80% 44%)`)}</defs><rect width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="url(#a)"/>`;
  else if (kind === 'button') body = `<defs>${flat('#7c6cff', '#4f3fe0')}</defs><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${h * 0.3}" fill="url(#a)" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`;
  else if (kind === 'logo') body = `<defs>${flat('#ffd166', '#ff7a59')}</defs><rect width="${w}" height="${h}" rx="${h * 0.24}" fill="#1b1f3b"/>${[0.3, 0.5, 0.7].map((x) => `<circle cx="${w * x}" cy="${h / 2}" r="${h * 0.16}" fill="url(#a)"/>`).join('')}`;
  else body = one(0);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${h}" viewBox="0 0 ${wide} ${h}">${body}</svg>`)}`;
}

const SCRIPT = `(function(){
var WHERE=/${ADDRESS}/i,HINTS=__HINTS__,draw=__DRAW__,made={},seen=[],timer=0;
function ours(url){var u=String(url);if(!WHERE.test(u))return null;
if(seen.indexOf(u)<0&&seen.length<8)seen.push(u.slice(0,200));clearTimeout(timer);timer=setTimeout(function(){try{parent.postMessage({type:'NEXORA_CARTRIDGE_PICTURES',payload:{urls:seen}},'*');}catch(e){}},700);
if(made[u])return made[u];var h=HINTS[u];if(!h)for(var k in HINTS)if(k.length>4&&u.slice(-k.length)===k){h=HINTS[k];break;}
try{return made[u]=draw(u,h&&h[0],h&&h[1]);}catch(e){return null;}}
window.__nexoraPicture=ours;
[window.HTMLImageElement,window.HTMLSourceElement].forEach(function(C){var d=C&&Object.getOwnPropertyDescriptor(C.prototype,'src');if(d&&d.set)Object.defineProperty(C.prototype,'src',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,ours(v)||v);}});});
var attr=Element.prototype.setAttribute,attrNS=Element.prototype.setAttributeNS;
Element.prototype.setAttribute=function(k,v){return attr.call(this,k,/^(?:src|href|xlink:href)$/i.test(k)&&/^(?:img|image|source)$/i.test(this.localName)?ours(v)||v:/^style$/i.test(k)?css(v):v);};
Element.prototype.setAttributeNS=function(n,k,v){return attrNS.call(this,n,k,/(?:^|:)href$/i.test(k)&&this.localName==='image'?ours(v)||v:v);};
function css(t){t=String(t);return t.indexOf('//')<0?t:t.replace(/url\\((["']?)((?:https?:)?\\/\\/[^"')]+)\\1\\)/gi,function(all,q,u){var o=ours(u);return o?'url("'+o+'")':all;});}
if(window.CSSStyleDeclaration){['background','backgroundImage','maskImage','borderImage'].forEach(function(k){var p=CSSStyleDeclaration.prototype,d=Object.getOwnPropertyDescriptor(p,k);if(d&&d.set)Object.defineProperty(p,k,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,typeof v==='string'?css(v):v);}});});
var prop=CSSStyleDeclaration.prototype.setProperty;CSSStyleDeclaration.prototype.setProperty=function(k,v,i){return prop.call(this,k,typeof v==='string'?css(v):v,i||'');};}
var get=window.fetch;if(get)window.fetch=function(what,how){var u=typeof what==='string'||what instanceof URL?String(what):what&&what.url||'';var o=ours(u);return o?get.call(window,o):get.call(window,what,how);};
var open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var a=[].slice.call(arguments);a[1]=ours(a[1])||a[1];return open.apply(this,a);};
// Browsers make no bitmap straight out of a drawing: it is shown once first
var bitmap=window.createImageBitmap;if(bitmap)window.createImageBitmap=function(what){var a=[].slice.call(arguments);if(!(what instanceof Blob)||!/svg/.test(what.type))return bitmap.apply(window,a);
return new Promise(function(done,no){var i=document.createElement('img'),at=URL.createObjectURL(what);i.onload=function(){a[0]=i;bitmap.apply(window,a).then(done,no);URL.revokeObjectURL(at);};i.onerror=no;i.src=at;});};
var html=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');if(html&&html.set)Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,enumerable:html.enumerable,get:html.get,set:function(v){html.set.call(this,typeof v==='string'&&v.indexOf('//')>=0?__STAND__(v,ours):v);}});
})();`;

/** Writes the drawings into a piece of page: tags with an address, and url(…) in styles. */
function standIn(html, ours) {
  return html
    .replace(/(<(?:img|image|source|input)\b[^>]*?\s(?:src|href|xlink:href)\s*=\s*)(["'])((?:https?:)?\/\/[^"']+)\2/gi, (all, before, q, url) => { const o = ours(url.replace(/&amp;/g, '&')); return o ? `${before}"${o}"` : all; })
    .replace(/url\((["']?|&quot;)((?:https?:)?\/\/[^"')&]+)\1\)/gi, (all, q, url) => { const o = ours(url); return o ? `url(${q}${o.replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}${q})` : all; });
}

/** What the code around each address calls the picture, and the frames where it is a row of them. */
function hintsOf(html) {
  const hints = {};
  const last = Math.max(8, ...[...html.matchAll(/\bend\s*:\s*(\d{1,2})\b/g)].map((m) => Number(m[1])));
  for (const m of html.matchAll(/([^\n]{0,80})["'`]((?:https?:)?\/\/[^"'`\s<>]{4,300}|[\w./ -]+\.(?:png|jpe?g|gif|webp|svg))["'`](?=([\s\S]{0,160}))/gi)) {
    if (hints[m[2]]) continue;
    const key = /\b(?:load\w*|add|image|spritesheet)\s*\(\s*["'`]([\w -]+)["'`]\s*,\s*$/i.exec(m[1])?.[1];
    const frames = /spritesheet/i.test(m[1]) && /frameWidth\s*:\s*(\d+)(?:\s*,\s*frameHeight\s*:\s*(\d+))?|^\s*,\s*(\d+)\s*,\s*(\d+)/.exec(m[3]);
    const said = key || m[1].split(/[;,{}<>()]/).pop().replace(/https?|\b(?:const|let|var|src|url|new|this|image|img|texture)\b/gi, ' ').replace(/[^\w -]+/g, ' ').trim();
    const w = frames && Number(frames[1] || frames[3]);
    hints[m[2]] = [said.slice(0, 40), ...(w ? [[w, Number(frames[2] || frames[4] || w), Math.min(64, last + 1)]] : [])];
  }
  return hints;
}

/** The page with drawings of ours for the pictures it names, and the script that draws those its code asks for. */
export function ownPictures(page) {
  const { thin, whole } = apartFromData(page);
  if (!new RegExp(`["'\`(=](?:https?:)?\\/\\/[^"'\`\\s<>]+\\.(?:png|jpe?g|gif|webp|avif|bmp|svg)\\b|\\/\\/(?:${HOSTS})|setBaseURL|setPath`, 'i').test(thin)) return { html: page, script: '' };
  const where = new RegExp(ADDRESS, 'i');
  const hints = hintsOf(thin);
  const urls = [];
  const html = thin.replace(/(<script\b[^>]*>[\s\S]*?<\/script>)|((?:(?!<script\b)[\s\S])+)/gi, (all, code, text) => code || standIn(text, (url) => {
    if (!where.test(url)) return null;
    urls.push(url);
    return drawPicture(url, hints[url]?.[0], hints[url]?.[1]);
  }));
  const script = SCRIPT.replace('__HINTS__', () => JSON.stringify(hints)).replace('__DRAW__', () => String(drawPicture)).replace('__STAND__', () => `(${standIn})`);
  const say = urls.length ? `\nsetTimeout(function(){${JSON.stringify(urls.slice(0, 3))}.forEach(window.__nexoraPicture)},0);` : '';
  return { html: whole(html), script: `<script>\n${(script + say).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}\n</script>` };
}
