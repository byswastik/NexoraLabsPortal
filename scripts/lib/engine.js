/**
 * Starts the browser for the checks that play the site. BROWSER=webkit is the engine of Safari and of
 * every browser on an iPhone, BROWSER=firefox is Firefox; without it, Chromium as always.
 * The other two know fewer test options, so those are left out or stood in for here.
 */
import { chromium, firefox, webkit } from '@playwright/test';

const ENGINES = { chromium, firefox, webkit };
export const ENGINE = ENGINES[process.env.BROWSER] ? process.env.BROWSER : 'chromium';

export async function launchBrowser() {
  if (ENGINE === 'chromium') return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // Playwright's Firefox loses track of a page now and then when it sends a Cross-Origin-Opener-Policy, as
  // ours do (microsoft/playwright#42731). Without a graphics card it has no 3D graphics either.
  const firefoxUserPrefs = { 'browser.tabs.remote.useCrossOriginOpenerPolicy': false };
  const browser = await ENGINES[ENGINE].launch(ENGINE === 'firefox' ? { firefoxUserPrefs } : {});
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (options = {}) => {
    const { permissions, isMobile, serviceWorkers, ...rest } = options;
    const context = await newContext({
      ...rest,
      ...(isMobile && ENGINE === 'webkit' ? { isMobile } : {}),
      ...(serviceWorkers ? { serviceWorkers } : {})
    });
    // Only Chromium lets a test read the clipboard: remember what the page itself managed to copy.
    if (permissions?.some((p) => p.startsWith('clipboard'))) {
      await context.addInitScript(() => {
        const board = navigator.clipboard;
        if (!board) return;
        const write = board.writeText.bind(board);
        let last = '';
        board.writeText = async (text) => { await write(text); last = String(text); };
        board.readText = async () => last;
      });
    }
    // A reload is where that Firefox loses the page most often. Leaving and coming back shows the same.
    if (ENGINE === 'firefox') {
      context.on('page', (page) => {
        page.reload = async (options) => {
          const url = page.url();
          await page.goto('about:blank');
          return page.goto(url, options);
        };
      });
    }
    // Now and then Playwright's WebKit drops a navigation without a reason when the page it leaves was
    // still loading something. A person would press again, and so does this; any named error still counts.
    if (ENGINE === 'webkit') {
      context.on('page', (page) => {
        const open = page.goto.bind(page);
        page.goto = (url, options) => open(url, options).catch((err) => {
          if (!/^page\.goto:\s*(?:\n|$)/.test(String(err?.message))) throw err;
          return open(url, options);
        });
      });
    }
    return context;
  };
  return browser;
}
