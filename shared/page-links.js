/**
 * Links a made game's page has to other sites. Nothing outside loads in a game's frame, and the
 * server refuses a page that still asks for it, so before anything else looks at a game, fonts and
 * Font Awesome icons point at NexoraPlay's own copies. In the maker's browser (`drop`) the rest is
 * taken out as well; the server leaves it in place and says no.
 */
export const FONT_SHEET = '/vendor/fonts/fonts.css';
export const ICON_SHEET = '/vendor/fonts/icons.css';

/** Looks for a whole page that games are built on, kept in public/vendor/sheets/. */
const KEPT_SHEETS = [
  ['Bootstrap', 'bootstrap', /\/bootstrap(?:@[^/]+)?\/(?:[\w.-]+\/)*bootstrap(?:\.rtl)?(?:\.min)?\.css|bootswatch/i],
  ['Animate.css', 'animate', /\/animate(?:\.css)?(?:@[^/]+)?\/(?:[\w.-]+\/)*animate(?:\.compat)?(?:\.min)?\.css|\/animate\.css(?:@[^/]+)?$/i],
  ['Swiper', 'swiper', /\/swiper(?:@[^/]+|\/[\d.]+)?\/(?:[\w-]+\/)*swiper(?:-bundle)?(?:\.min)?\.css/i],
  ['AOS', 'aos', /\/aos(?:@[^/]+)?\/(?:[\w.-]+\/)*aos(?:\.min)?\.css/i],
  ['Toastify', 'toastify', /\/toastify(?:\.min)?\.css/i],
  ['toastr', 'toastr', /\/toastr(?:\.min)?\.css/i],
  ['Leaflet', 'leaflet', /\/leaflet(?:\.min)?\.css/i],
  ['highlight.js', 'highlight', /\/highlight\.js\/|@highlightjs\/cdn-assets/i],
  ['Notyf', 'notyf', /\/notyf(?:\.min)?\.css/i],
  ['chessboard.js', 'chessboard', /\/chessboard[\w.-]*\.css/i],
  ['Bulma', 'bulma', /\/bulma(?:@[^/]+|\/[\d.]+)?\/(?:[\w.-]+\/)*bulma[\w.-]*\.css/i],
  ['Pico', 'pico', /\/pico(?:css)?(?:@[^/]+)?\/(?:[\w.-]+\/)*pico[\w.-]*\.css|@picocss\/pico(?:@[^/]+)?$/i],
  ['Water.css', 'water', /\/water\.css(?:@[^/]+)?(?:\/|$)/i],
  ['98.css', 'win98', /\/98\.css(?:@[^/]+)?(?:\/|$)/i],
  ['XP.css', 'winxp', /\/xp\.css(?:@[^/]+)?(?:\/|$)/i],
  ['7.css', 'win7', /\/7\.css(?:@[^/]+)?(?:\/|$)/i],
  ['normalize.css', 'normalize', /\/(?:modern-|sanitize\.css\/)?normalize(?:\.css)?(?:@[^/]+|\/[\d.]+)?(?:\/(?:modern-)?normalize(?:\.min)?\.css)?$/i],
  ['Reset CSS', 'reset', /\/reset-css(?:@[^/]+)?(?:\/|$)|\/meyer-reset\/|\/reset(?:\.min)?\.css$/i],
  ['PaperCSS', 'paper', /\/papercss(?:@[^/]+)?(?:\/|$)|\/paper(?:\.min)?\.css$/i],
  ['MVP.css', 'mvp', /\/mvp\.css(?:@[^/]+)?(?:\/|$)/i],
  ['Simple.css', 'simple', /simplecss\.org\/simple|\/simpledotcss/i],
  ['Materialize', 'materialize', /\/materialize(?:-css)?(?:@[^/]+|\/[\d.]+)?\/(?:[\w.-]+\/)*materialize(?:\.min)?\.css/i],
  ['Sakura', 'sakura', /\/sakura\.css(?:@[^/]+)?(?:\/|$)/i],
  ['Milligram', 'milligram', /\/milligram(?:\.min)?\.css/i],
  ['Skeleton', 'skeleton', /\/skeleton(?:\.min)?\.css/i],
  ['Spectre', 'spectre', /\/spectre(?:\.min)?\.css$/i],
  ['Terminal CSS', 'terminal', /\/terminal\.css(?:@[^/]+)?(?:\/|$)|\/terminal(?:\.min)?\.css$/i],
  ['Open Props', 'props', /\/open-props(?:@[^/]+)?(?:\/open-props(?:\.min)?\.css|\/style(?:\.min)?(?:\.css)?|$)/i],
  ['jQuery UI', 'jqueryui', /jquery-?ui[^"\']*\.css|\/ui\/[\d.]+\/themes\//i],
  ['NES.css', 'nes', /\/nes\.css(?:@[^/]+)?(?:\/|$)|\/nes(?:\.min)?\.css/i]
];
const keptSheet = (href) => KEPT_SHEETS.find(([, , re]) => re.test(href.replace(/[?#].*$/, '')));

/** Icon fonts, kept in public/vendor/icons/; the page gets only the drawings it names. */
const ICON_SETS = [
  ['Bootstrap Icons', 'bi', /bootstrap-icons/i],
  ['Remix Icon', 'ri', /remixicon/i],
  ['Boxicons', 'bx', /boxicons/i],
  ['Phosphor', 'ph', /phosphor-icons/i],
  ['Material Design Icons', 'mdi', /@mdi\/font|materialdesignicons|MaterialDesign-Webfont/i],
  ['Lucide', 'lucide', /lucide-static[^"']*\.css|lucide-font|font\/lucide(?:\.min)?\.css/i],
  ['Material Icons', 'material', /material-design-icons|material-(?:icons|symbols)/i],
  ['Ionicons', 'ion', /ionicons/i]
];
const iconSet = (url) => ICON_SETS.find(([, , re]) => re.test(url));

const GOOGLE_FONTS = /^(?:https?:)?\/\/fonts\.(?:googleapis|bunny)\.(?:com|net)\/(?:css2?|icon)\?([^"'\s)]+)/i;
const AWESOME = /font-?awesome|\/all(?:\.min)?\.css/i;
/** Visitor counters and ad scripts: a game loses nothing without them. */
const WATCHERS = /googletagmanager|trickle\.so\/bridge|google-analytics|googlesyndication|doubleclick|hotjar|clarity\.ms|plausible|posthog|sentry|cloudflareinsights|\/analytics|fundingchoices|connect\.facebook\.net\/(?!\w+\/fbinstant)|gpteng|gptengineer|replit\.com\/public|vercel-(?:scripts|insights)|va\.vercel/i;

const FIREBASE_PARTS = /\/firebasejs\/[0-9.]+\/firebase-(?!app\b)[a-z-]+\.js/i;

/** `family=Orbitron:wght@400;900&family=VT323&display=swap` as `Orbitron|VT323`. */
function families(query) {
  const names = [];
  for (const m of query.replace(/&amp;/g, '&').matchAll(/(?:^|&)family=([^&]+)/g)) {
    for (const one of decodeURIComponent(m[1].replace(/\+/g, ' ')).split('|')) {
      const name = one.split(':')[0].replace(/[^\w -]/g, '').trim();
      if (name && !names.includes(name)) names.push(name);
    }
  }
  return names;
}
const fontSheet = (names) => `${FONT_SHEET}?family=${names.map((n) => encodeURIComponent(n)).join('|')}`;

const attr = (tag, name) => new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(1).find((v) => v !== undefined) || '';

export function localizeLinks(html, { drop = false } = {}) {
  const swapped = new Set();
  let icons = false;
  const sets = new Set();
  const setLink = (set) => {
    swapped.add(set[0]);
    if (sets.has(set[1])) return '';
    sets.add(set[1]);
    return `<link rel="stylesheet" href="/vendor/icons/${set[1]}.css">`;
  };
  let out = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = attr(tag, 'href').trim();
    if (!/^(?:https?:)?\/\//i.test(href)) return tag;
    const google = GOOGLE_FONTS.exec(href);
    if (google) {
      if (/\b(?:preload|preconnect|dns-prefetch)\b/i.test(attr(tag, 'rel'))) return '';
      const names = families(google[1]);
      swapped.add('Google Fonts');
      return names.length ? `<link rel="stylesheet" href="${fontSheet(names)}">` : '';
    }
    // CDN Fonts names its families by address: /css/press-start-2p
    const other = /\/\/fonts\.cdnfonts\.com\/css2?\/([\w-]+)/i.exec(href);
    if (other) {
      swapped.add('Fonts');
      return `<link rel="stylesheet" href="${fontSheet([other[1].replace(/-/g, ' ')])}">`;
    }
    const set = /\b(?:stylesheet|preload)\b/i.test(attr(tag, 'rel') || 'stylesheet') && iconSet(href);
    if (set) return setLink(set);
    if (AWESOME.test(href) && /stylesheet/i.test(attr(tag, 'rel') || 'stylesheet')) {
      swapped.add('Font Awesome');
      if (icons) return '';
      icons = true;
      return `<link rel="stylesheet" href="${ICON_SHEET}">`;
    }
    const kept = keptSheet(href);
    if (kept && /stylesheet/i.test(attr(tag, 'rel') || 'stylesheet')) {
      swapped.add(kept[0]);
      return `<link rel="stylesheet" href="/vendor/sheets/${kept[1]}.css">`;
    }
    return drop ? '' : tag;
  });
  out = out.replace(/@import\s+(?:url\(\s*)?["']?((?:https?:)?\/\/[^"'\s;)]+(?:;[\d.;]+)*[^"'\s;)]*)["']?\s*\)?[^;<]*;?/gi, (all, url) => {
    const google = GOOGLE_FONTS.exec(url);
    const set = !google && iconSet(url);
    if (set) {
      swapped.add(set[0]);
      return `@import url("/vendor/icons/${set[1]}.css");`;
    }
    const kept = !google && !AWESOME.test(url) && keptSheet(url);
    if (kept) swapped.add(kept[0]);
    if (!google) return kept ? `@import url("/vendor/sheets/${kept[1]}.css");` : AWESOME.test(url) ? `@import url("${ICON_SHEET}");` : drop ? '' : all;
    const names = families(google[1]);
    swapped.add('Google Fonts');
    return names.length ? `@import url("${fontSheet(names)}");` : '';
  });
  // Yandex serves its kit beside the game
  if (/\bYaGames\b/.test(out)) out = out.replace(/(<script\b[^>]*\bsrc\s*=\s*["'])\/sdk\.js(?=["'])/gi, '$1/vendor/own/yandex-games.js');
  // Fonts asked for from the game's code: the page gets them written in, the code hears when they are there
  if (/\bWebFont/.test(out)) {
    const names = [];
    for (const m of out.matchAll(/\bfamilies\s*:\s*\[([^\]]*)\]/g)) for (const n of m[1].matchAll(/["'`]([\w +-]+)/g)) if (!names.includes(n[1].replace(/\+/g, ' '))) names.push(n[1].replace(/\+/g, ' '));
    if (names.length) out = out.replace(/<script\b/i, (tag) => `<link rel="stylesheet" href="${fontSheet(names)}">${tag}`);
  }
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["']((?:https?:)?\/\/[^"']+)["'][^>]*>\s*<\/script>/gi, (tag, src) => {
    const set = !/lucide|feather/i.test(src) && iconSet(src);
    if (set) return setLink(set);
    if (/font-?awesome/i.test(src)) {
      swapped.add('Font Awesome');
      if (icons) return '';
      icons = true;
      return `<link rel="stylesheet" href="${ICON_SHEET}">`;
    }
    // The older Firebase comes in many scripts; ours is one, and its first script already brings it
    if (FIREBASE_PARTS.test(src)) return '';
    return drop && WATCHERS.test(src) ? '' : tag;
  });
  return { html: out, swapped: [...swapped] };
}

/** Scripts from other sites that are still in the page: the game cannot run without what they bring. */
export function foreignScripts(html) {
  return [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi)].map((m) => m[1]);
}
