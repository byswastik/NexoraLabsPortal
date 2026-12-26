/**
 * Reads every page as a person with weaker eyes, a screen reader or a thumb would: is each word
 * light or dark enough against what really lies behind it, does each control have a name, is it big
 * enough to touch, does the page have one main heading. Used by playthrough-audit.js.
 *
 * Words over a picture or a gradient are left out: no single colour stands behind them.
 */

/** Runs inside the page. */
export function lookAtPage({ touch, game }) {
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const seenColour = new Map();
  const rgba = (css) => {
    if (seenColour.has(css)) return seenColour.get(css);
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = '#000';
    pen.fillStyle = css;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    const out = [r, g, b, a / 255];
    seenColour.set(css, out);
    return out;
  };
  const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const light = (c) => {
    const [r, g, b] = c.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const name = (el) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`;
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2) return null;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
    return r;
  };

  const found = new Map();
  const say = (kind, key, text) => { const k = `${kind} ${key}`; if (!found.has(k)) found.set(k, `${kind}: ${text}`); };

  // 1. Words against what is behind them
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const words = walker.currentNode.textContent.trim();
    const el = walker.currentNode.parentElement;
    if (!words || !el || el.closest('[disabled], [aria-disabled="true"], [aria-hidden="true"], script, style, noscript, option, svg')) continue;
    if (!shown(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    const r = range.getClientRects()[0];
    if (!r || r.width < 2) continue;
    const x = r.left + Math.min(r.width / 2, 40);
    const y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const stack = document.elementsFromPoint(x, y);
    const at = stack.indexOf(el);
    if (at < 0) continue; // something else is on top, or the words let clicks through
    if (stack.slice(0, at).some((n) => !el.contains(n))) continue;
    let back = [0, 0, 0, 0];
    let known = true;
    for (const n of stack.slice(at)) {
      const st = getComputedStyle(n);
      const root = n === document.body || n === document.documentElement;
      if (/^(IMG|CANVAS|VIDEO|IFRAME)$/.test(n.tagName) || (!root && st.backgroundImage !== 'none') || Number(st.opacity) < 0.98) { known = false; break; }
      const c = rgba(st.backgroundColor);
      if (c[3] > 0) back = back[3] ? over(back, c[3] === 1 ? c : [...c.slice(0, 3), 1]).slice(0, 3).concat(c[3] === 1 ? 1 : 0.5) : c;
      if (c[3] === 1) { back = [...back.slice(0, 3), 1]; break; }
    }
    if (!known || back[3] !== 1) continue;
    const st = getComputedStyle(el);
    if (st.backgroundClip === 'text' || st.webkitTextFillColor !== st.color) continue;
    const size = parseFloat(st.fontSize);
    const need = size >= 24 || (size >= 18.66 && Number(st.fontWeight) >= 700) ? 3 : 4.5;
    const have = ratio(over(rgba(st.color), back), back);
    if (have < need - 0.05) say('faint', name(el), `${name(el)} "${words.slice(0, 32)}" ${have.toFixed(1)} of ${need} (${st.color} on ${back.slice(0, 3).map(Math.round)}, read as ${rgba(st.color)})`);
  }

  // 2. Controls: a name, and room for a thumb
  for (const el of document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"]')) {
    const r = shown(el);
    // Behind an open window the page is inert: nobody can reach it, and Safari then reads no words from it
    if (!r || el.closest('[aria-hidden="true"], [inert]')) continue;
    const label = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder') || el.innerText || el.value
      || (el.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join('')
      || [...el.querySelectorAll('img[alt]')].map((i) => i.alt).join('') || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent) || el.closest('label')?.textContent
      // For a moment after a window closes Safari still reads nothing from the page behind it
      || [...el.querySelectorAll('span')].filter((n) => getComputedStyle(n).display !== 'none').map((n) => n.textContent).join('') || '';
    if (!String(label).trim()) say('no name', name(el), `${name(el)}#${el.id || ''}`);
    const typed = el.matches('textarea, select, input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"], [type="button"], [type="submit"])');
    if (touch && typed && parseFloat(getComputedStyle(el).fontSize) < 16) say('zooms', name(el), `${name(el)} letters of ${getComputedStyle(el).fontSize}: an iPhone zooms in when it is tapped`);
    if (!touch || (r.width >= 24 && r.height >= 24)) continue;
    if (/^(checkbox|radio|file)$/.test(el.type || '')) continue;
    const inText = getComputedStyle(el).display === 'inline' && el.parentElement && el.parentElement.textContent.trim().length > el.textContent.trim().length + 3;
    if (!inText) say('small', name(el), `${name(el)} "${String(label).trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }

  // 3. Pictures and headings
  for (const img of document.querySelectorAll('img:not([alt])')) if (shown(img)) say('no alt', name(img), img.src.slice(-50));
  const mains = [...document.querySelectorAll('h1')].filter(shown).length;
  if (!game && mains !== 1) say('headings', 'h1', `${mains} main headings`);
  const ids = [...document.querySelectorAll('[id]')].map((n) => n.id);
  const twice = ids.filter((id, i) => id && ids.indexOf(id) !== i);
  if (twice.length) say('same id', twice[0], [...new Set(twice)].slice(0, 4).join(', '));
  // 4. A control inside a control, a label that points nowhere, a code name in place of words
  for (const el of document.querySelectorAll(':is(a[href], button) :is(a[href], button, input, select)')) if (shown(el)) say('inside another', name(el), `${name(el)} in ${name(el.parentElement.closest('a[href], button'))}`);
  for (const attr of ['aria-labelledby', 'aria-describedby', 'aria-controls']) {
    for (const el of document.querySelectorAll(`[${attr}]`)) {
      const gone = el.getAttribute(attr).split(/\s+/).filter((id) => id && !document.getElementById(id));
      if (gone.length && shown(el) && (attr !== 'aria-controls' || el.getAttribute('aria-expanded') === 'true')) say('points nowhere', name(el), `${attr} of ${name(el)}: ${gone.join(' ')}`);
    }
  }
  for (const el of document.querySelectorAll('body *:not(script, style, code, pre)')) {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ');
    const said = [own, el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('placeholder')].find((t) => /^[a-z]+(?:_[a-z]+)*(?:\.[a-z_]+)+$|\{[a-z_]+\}|\bundefined\b|\bNaN\b/.test(t || ''));
    if (said && !/\.(?:com|io|dev|app|nl|org|net|ai|html?|js|jsx|tsx|zip|txt|css)$/.test(said) && shown(el) && !el.closest('pre, code')) say('code', name(el), `${name(el)} "${said.slice(0, 40)}"`);
  }
  return [...found.values()];
}

export async function readableCheck(browser, origin, pages, log = () => {}) {
  const all = [];
  for (const theme of ['oled', 'sunlit']) {
    for (const [device, width, tall] of [['phone', 390, 844], ['desktop', 1280, 900]]) {
      const ctx = await browser.newContext({ viewport: { width, height: tall }, hasTouch: device === 'phone', isMobile: device === 'phone', reducedMotion: 'reduce' });
      await ctx.addInitScript((t) => {
        try {
          localStorage.setItem('nexora_theme', t);
          localStorage.setItem('nexora_consent_v1', JSON.stringify({ analytics: false, advertising: false, ts: Date.now() }));
        } catch (_) { /* a frame without storage */ }
      }, theme);
      const p = await ctx.newPage();
      for (const [url, open, game] of pages) {
        if (game && theme === 'sunlit') continue; // a game looks the same in both
        try {
          await p.setViewportSize({ width, height: tall });
          await p.goto(`${origin}${url}`, { waitUntil: 'load' });
          await p.waitForTimeout(900);
          if (open || game) {
            if (open) await p.evaluate(open);
            await p.waitForTimeout(game ? 2200 : 600);
          } else {
            const h = await p.evaluate(() => document.documentElement.scrollHeight);
            await p.setViewportSize({ width, height: Math.min(7000, Math.max(tall, h)) });
            await p.waitForTimeout(500);
          }
          const read = () => p.evaluate(lookAtPage, { touch: device === 'phone', game: Boolean(game) });
          let lines = await read();
          // A window still sliding in on a slow machine is not a fault: what is wrong stays wrong
          if (lines.length) { await p.waitForTimeout(1500); lines = await read(); }
          for (const line of lines) all.push({ line, where: `${theme} ${device} ${url}${open ? ' + window' : ''}` });
        } catch (err) {
          log(`  (could not read ${theme} ${device} ${url}: ${String(err.message).split('\n')[0]})`);
        }
      }
      await ctx.close().catch(() => {});
    }
  }
  // One line per finding, with the places it shows
  const by = new Map();
  for (const { line, where } of all) {
    const key = line.replace(/"[^"]*"/, '""').replace(/\d+x\d+/, '');
    if (!by.has(key)) by.set(key, { line, places: [] });
    by.get(key).places.push(where);
  }
  return [...by.values()].map(({ line, places }) => `${line}  [${places.slice(0, 3).join('; ')}${places.length > 3 ? ` and ${places.length - 3} more` : ''}]`);
}
