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
  // ours do (microsoft/playwright#42731), and has no 3D graphics on a machine without a graphics card.
  const firefoxUserPrefs = { 'browser.tabs.remote.useCrossOriginOpenerPolicy': false, 'webgl.force-enabled': true };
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
    return context;
  };
  return browser;
}
