/**
 * Games of several pages: a menu in index.html that goes on in game.html. A game here is one file and
 * its frame can go nowhere, so the other pages travel inside the first one, and going to one of them is
 * told to the page around the game, which starts the frame anew with it (NEXORA_CARTRIDGE_GO in
 * portal/pages/CartridgePlay.js). What the game keeps in localStorage and sessionStorage goes along.
 */
const TAG = /\n?<script type="application\/json" id="nexora-more-pages">data:application\/json;base64,([A-Za-z0-9+/=]+)<\/script>/;
const RUN = /;base64,[A-Za-z0-9+/=]{400,}/g;

const toBase64 = (text) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const fromBase64 = (text) => new TextDecoder().decode(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)));

/** Puts the other pages, `{ name: html }`, into the first. A picture several of them use is kept once. */
export function joinPages(first, firstName, others) {
  const inFirst = first.match(RUN) || [];
  const shared = [];
  const pages = Object.fromEntries(Object.entries(others).map(([name, html]) => [name, html.replace(RUN, (run) => {
    const at = inFirst.indexOf(run);
    if (at >= 0) return `@@f${at}@@`;
    let i = shared.indexOf(run);
    if (i < 0) i = shared.push(run) - 1;
    return `@@s${i}@@`;
  })]));
  const tag = `\n<script type="application/json" id="nexora-more-pages">data:application/json;base64,${toBase64(JSON.stringify({ first: firstName, pages, shared }))}</script>`;
  return /<\/body\s*>/i.test(first) ? first.replace(/<\/body\s*>(?![\s\S]*<\/body\s*>)/i, (end) => `${tag}\n${end}`) : first + tag;
}

let last = { html: '', pages: null };
/** The pages of a game by name, the first one first, or null for a game of one page. */
export function pagesOf(html) {
  if (typeof html !== 'string' || !html.includes('id="nexora-more-pages"')) return null;
  if (last.html === html) return last.pages;
  let pages = null;
  try {
    const { first, pages: others, shared } = JSON.parse(fromBase64(TAG.exec(html)[1]));
    const plain = html.replace(TAG, '');
    const inFirst = plain.match(RUN) || [];
    pages = { [first]: plain };
    for (const [name, page] of Object.entries(others)) pages[name] = page.replace(/@@([fs])(\d+)@@/g, (all, where, i) => (where === 'f' ? inFirst : shared)[i] ?? all);
  } catch (_) { /* damaged on the way: the first page still plays */ }
  last = { html, pages };
  return pages;
}

/** All of a game's code, for those who look for keys and the like in it. */
export const wholeCode = (html) => Object.values(pagesOf(html) || { html }).join('\n');

/** The code of the page a game stands on: `at` is where it went, see tidyPlace(). */
export const pageCode = (html, at) => { const pages = pagesOf(html); return pages ? pages[at?.page] || Object.values(pages)[0] : html; };

/** Runs in every page of such a game, handed over as text, so it uses nothing from outside itself. */
function wayfinder(names, here) {
  const at = window.__nexoraAt || {};
  const search = at.search || '';
  const go = (to, back) => {
    const m = /^((?:https?:)?\/\/[^/?#]*)?([^?#]*)(\?[^#]*)?(#[\s\S]*)?$/.exec(String(to));
    if (!m || (m[1] && !/^(?:https?:)?\/\/game\.invalid$/.test(m[1]) && m[1] !== location.origin)) return false;
    if (!m[2] && !m[3]) { if (m[4]) location.hash = m[4]; return Boolean(m[4]); }
    const file = m[2].split('/').pop();
    const name = m[2] ? (file ? names.find((n) => n === file || n === `${file}.html`) : names[0]) : here;
    if (!name) return false;
    if (window.__nexoraKeep) window.__nexoraKeep();
    const trail = at.trail || [];
    const session = {};
    try { for (const k of Object.keys(sessionStorage)) session[k] = String(sessionStorage.getItem(k)); } catch (_) { /* a page without it */ }
    parent.postMessage({ type: 'NEXORA_CARTRIDGE_GO', payload: { page: name, search: m[3] || '', hash: m[4] || '', session, trail: back ? trail.slice(0, -1) : [...trail, here + search].slice(-20) } }, '*');
    return true;
  };
  const place = {
    get href() { return `https://game.invalid/${here}${search}${location.hash}`; }, set href(to) { go(to); },
    get search() { return search; }, set search(to) { go(here + (/^\?/.test(to) ? to : `?${to}`)); },
    get hash() { return location.hash; }, set hash(to) { location.hash = to; },
    pathname: `/${here}`, origin: 'https://game.invalid', host: 'game.invalid', hostname: 'game.invalid', protocol: 'https:', port: '',
    assign: (to) => { go(to); }, replace: (to) => { go(to); }, reload: () => location.reload(), toString() { return this.href; }
  };
  Object.defineProperty(window, '__nexoraPlace', { value: place });
  Object.defineProperty(window, '__nexoraGo', { value: go });
  const back = () => { const from = (at.trail || []).slice(-1)[0]; if (from) go(from, true); };
  try {
    history.back = back;
    history.go = (n) => (n < 0 ? back() : n ? undefined : location.reload());
    Object.defineProperty(document, 'referrer', { configurable: true, value: at.trail && at.trail.length ? `https://game.invalid/${at.trail[at.trail.length - 1]}` : '' });
  } catch (_) { /* a browser that guards them */ }
  const open = window.open;
  window.open = function (to, ...rest) { return to && go(to) ? window : open.call(window, to, ...rest); };
  window.addEventListener('click', (e) => {
    const link = e.target && e.target.closest && e.target.closest('a[href], area[href]');
    const to = link && link.getAttribute('href');
    if (!to || /^(?:#|javascript:|mailto:)/i.test(to)) return;
    if (!e.defaultPrevented && go(to)) { e.preventDefault(); e.stopImmediatePropagation(); }
  });
  window.addEventListener('submit', (e) => {
    const form = e.target;
    const to = e.submitter && e.submitter.getAttribute('formaction') || form.getAttribute('action');
    if (e.defaultPrevented || !to) return;
    const query = new URLSearchParams(new FormData(form)).toString();
    if (go(to.replace(/[?#].*$/, '') + (query ? `?${query}` : ''))) e.preventDefault();
  });
  const meta = () => {
    const m = /^\s*(\d*)\s*[;,]\s*url\s*=\s*['"]?([^'"]+)/i.exec(document.querySelector('meta[data-nexora-go]')?.getAttribute('data-nexora-go') || '');
    if (m) setTimeout(() => go(m[2]), Number(m[1] || 0) * 1000);
  };
  document.addEventListener('DOMContentLoaded', meta);
}

const PLACE = /(^|[^\w$.-])((?:(?:window|document|self|top|parent|globalThis)\s*\.\s*)+)?location\b(\s*\.\s*(?:href|assign|replace|search|pathname|reload|hash|toString|origin)\b|\s*=(?!=)\s*(?=(["'`])?)|(?=\s*[),;]))/g;

/** One page made ready to stand among others: it asks our wayfinder where it is and where to go. */
export function amongPages(html, names, here) {
  const own = /\b(?:let|const|var|function|class)\s+location\b|[(,]\s*location\s*(?:[,)=]|=>)/.test(html);
  const code = html
    .replace(PLACE, (all, before, of, what, quote) => {
      if (!of && (own || !what || (/^\s*=/.test(what) && !quote))) return all;
      if (/^\s*=/.test(what)) return `${before}__nexoraPlace.href${what}`;
      return `${before}__nexoraPlace${what}`;
    })
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh[^>]*>/gi, (tag) => { const to = /content\s*=\s*(["'])(.*?)\1/i.exec(tag)?.[2]; return to ? `<meta data-nexora-go="${to.replace(/"/g, '&quot;')}">` : ''; });
  const script = `<script>(${String(wayfinder).replace(/<\/(script)/gi, '<\\/$1')})(${JSON.stringify(names)},${JSON.stringify(here)});</script>`;
  if (/<head\b[^>]*>/i.test(code)) return code.replace(/<head\b[^>]*>/i, (all) => `${all}\n${script}`);
  return code.replace(/^(\s*(?:<!doctype[^>]*>)?\s*(?:<html\b[^>]*>)?)/i, (all) => `${all}\n${script}\n`);
}

/** Where the game was told to go, tidied up, or null when it has no such page. */
export function tidyPlace(html, to) {
  const pages = pagesOf(html);
  if (!pages || !to || !Object.prototype.hasOwnProperty.call(pages, to.page)) return null;
  const session = {};
  let room = 200_000;
  for (const [k, v] of Object.entries(to.session || {})) { room -= k.length + String(v).length; if (room > 0) session[k] = String(v); }
  return { page: to.page, search: String(to.search || '').slice(0, 2000), hash: String(to.hash || '').slice(0, 2000), session, trail: (Array.isArray(to.trail) ? to.trail : []).map((t) => String(t).slice(0, 300)).slice(-20) };
}

/** Told to the page before anything else runs in it. */
export const placeScript = (at) => (at ? `<script>window.__nexoraAt=${JSON.stringify(at).replace(/</g, '\\u003c')}</script>` : '');

/** Several finished pages as one file to keep: a frame shows one after another. */
export function pagesAsFile(title, pages) {
  const data = JSON.stringify(pages).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.replace(/[<>&]/g, '')}</title>
<style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block;overflow:hidden}</style>
</head>
<body>
<script>
const pages = ${data};
function show(at) {
  const old = document.querySelector('iframe'), frame = document.createElement('iframe');
  frame.allow = 'fullscreen; autoplay; gamepad; accelerometer; gyroscope';
  const script = '<script>window.__nexoraAt=' + JSON.stringify(at).replace(/</g, '\\\\u003c') + '<\\/script>';
  frame.srcdoc = pages[at.page].replace(/<head\\b[^>]*>/i, (head) => head + script);
  if (old) old.replaceWith(frame); else document.body.append(frame);
  frame.focus();
}
addEventListener('message', (e) => { if (e.data && e.data.type === 'NEXORA_CARTRIDGE_GO' && pages[e.data.payload.page]) show(e.data.payload); });
show({ page: Object.keys(pages)[0] });
</script>
</body>
</html>
`;
}
