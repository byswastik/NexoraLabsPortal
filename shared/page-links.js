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
  ['NES.css', 'nes', /\/nes\.css(?:@[^/]+)?(?:\/|$)|\/nes(?:\.min)?\.css/i]
];
export const KEPT_SHEET = /\/vendor\/sheets\/(\w+)\.css/;
const keptSheet = (href) => KEPT_SHEETS.find(([, , re]) => re.test(href.replace(/[?#].*$/, '')));

const GOOGLE_FONTS = /^(?:https?:)?\/\/fonts\.(?:googleapis|bunny)\.(?:com|net)\/css2?\?([^"'\s)]+)/i;
const AWESOME = /font-?awesome|\/all(?:\.min)?\.css/i;
/** Visitor counters and ad scripts: a game loses nothing without them. */
const WATCHERS = /googletagmanager|google-analytics|googlesyndication|doubleclick|hotjar|clarity\.ms|plausible|posthog|sentry|cloudflareinsights|\/analytics|fundingchoices|connect\.facebook|gpteng|gptengineer|replit\.com\/public|vercel-(?:scripts|insights)|va\.vercel/i;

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
    const kept = !google && !AWESOME.test(url) && keptSheet(url);
    if (kept) swapped.add(kept[0]);
    if (!google) return kept ? `@import url("/vendor/sheets/${kept[1]}.css");` : AWESOME.test(url) ? `@import url("${ICON_SHEET}");` : drop ? '' : all;
    const names = families(google[1]);
    swapped.add('Google Fonts');
    return names.length ? `@import url("${fontSheet(names)}");` : '';
  });
  out = out.replace(/<script\b[^>]*\bsrc\s*=\s*["']((?:https?:)?\/\/[^"']+)["'][^>]*>\s*<\/script>/gi, (tag, src) => {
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
