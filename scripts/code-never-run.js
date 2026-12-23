/**
 * Which of the portal's code did a whole browser check never run? Code nobody ran is where a forgotten
 * import or a dead button hides. Chromium counts it; the check hands its browser over with `watchCode(browser)`
 * and prints the rest with `report(log)`. Switched on with NEXORA_UNUSED=1, because counting costs time.
 */
const SKIP = /\/(?:locale-|metadata\.)/;

export function watchCode(browser) {
  const seen = new Map(); // address -> { source, ran }
  const take = async (page) => {
    if (!page.__counting) return;
    page.__counting = false;
    const entries = await Promise.race([page.coverage.stopJSCoverage(), new Promise((r) => setTimeout(() => r([]), 5000))]).catch(() => []);
    for (const { url, source, functions } of entries) {
      if (!/\/assets\/[^/]+\.js$/.test(url) || SKIP.test(url) || !source) continue;
      const here = new Uint8Array(source.length);
      for (const fn of functions) for (const r of fn.ranges) here.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
      const known = seen.get(url) || { source, ran: new Uint8Array(source.length) };
      for (let i = 0; i < here.length; i += 1) if (here[i]) known.ran[i] = 1;
      seen.set(url, known);
    }
  };
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...options) => {
    const context = await newContext(...options);
    const pages = [];
    const newPage = context.newPage.bind(context);
    context.newPage = async () => {
      const page = await newPage();
      if (context.uncounted) return page;
      const start = () => page.coverage.startJSCoverage({ resetOnNavigation: false }).then(() => { page.__counting = true; }).catch(() => {});
      await start();
      // A new document can come in a new process, which knows nothing of the count so far
      for (const move of ['goto', 'reload']) {
        const go = page[move].bind(page);
        page[move] = async (...a) => { await take(page); await start(); return go(...a); };
      }
      pages.push(page);
      const close = page.close.bind(page);
      page.close = async (...a) => { await take(page); return close(...a); };
      return page;
    };
    const close = context.close.bind(context);
    context.close = async (...a) => { for (const page of pages) await take(page); return close(...a); };
    context.__take = async () => { for (const page of pages) await take(page); };
    return context;
  };
  return {
    async report(log, { atLeast = 80 } = {}) {
      for (const context of browser.contexts()) await context.__take?.();
      for (const [url, { source, ran }] of seen) {
        const gaps = [];
        for (let i = 0; i < ran.length; i += 1) {
          if (ran[i]) continue;
          const from = i;
          while (i < ran.length && !ran[i]) i += 1;
          if (i - from >= atLeast) gaps.push([from, i - from]);
        }
        const total = ran.reduce((n, r) => n + r, 0);
        log(`UNUSED ${url.split('/').pop()}: ${Math.round((total / ran.length) * 100)}% of ${ran.length} ran, ${gaps.length} gaps`);
        for (const [from, size] of gaps) log(`UNUSED   +${from} ${size}: ${source.slice(Math.max(0, from - 30), from).replace(/\s+/g, ' ')}⟦${source.slice(from, from + 170).replace(/\s+/g, ' ')}`);
      }
    }
  };
}
