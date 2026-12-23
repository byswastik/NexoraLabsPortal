/**
 * Copy for the `/made-with/:tool` landing pages, shared by the edge Function (which prerenders it
 * for search engines and link previews) and the SPA view, so both show the same words.
 */

export const TOOL_PAGES = Object.freeze({
  claude: {
    name: 'Claude',
    intro: 'Browser games people built by chatting with Claude, Anthropic\'s AI. Each one is a single page that runs right here, with no download and no account.'
  },
  chatgpt: {
    name: 'ChatGPT',
    intro: 'Games people made by describing them to ChatGPT. Pick one and play it in your browser in a second, on a phone or a computer.'
  },
  gemini: {
    name: 'Gemini',
    intro: 'Games made with Google Gemini, from quick arcade ideas to full puzzle runs. All free to play in your browser.'
  },
  cursor: {
    name: 'Cursor',
    intro: 'Games built in the Cursor code editor with its AI. Play them free in your browser, no install.'
  },
  antigravity: {
    name: 'Antigravity',
    intro: 'Games built with Google Antigravity\'s coding agents. Every one runs in your browser, free.'
  },
  grok: {
    name: 'Grok',
    intro: 'Games people made with Grok. Free to play in your browser, with no download.'
  },
  copilot: {
    name: 'Copilot',
    intro: 'Games built with GitHub Copilot or Microsoft Copilot. Play them free, right in your browser.'
  },
  lovable: {
    name: 'Lovable',
    intro: 'Games people made with Lovable, 3D ones included. Play them free in your browser, no install.'
  },
  bolt: {
    name: 'Bolt',
    intro: 'Games built with Bolt, from the first prompt to the last level. Free to play in your browser.'
  },
  v0: {
    name: 'v0',
    intro: 'Games made with Vercel\'s v0. Each one runs right here in your browser, free, with no account.'
  },
  replit: {
    name: 'Replit',
    intro: 'Games people built with Replit\'s agent. They run right here in your browser, free, with nothing to install.'
  },
  other: {
    name: 'other AI tools',
    intro: 'Games made with AI tools beyond the big names. Each one runs in your browser, free, with no account.'
  }
});

export function toolPage(id) {
  return Object.prototype.hasOwnProperty.call(TOOL_PAGES, id) ? TOOL_PAGES[id] : null;
}

export function toolPageTitle(id) {
  const page = toolPage(id);
  if (!page) return '';
  return id === 'other'
    ? 'Games made with other AI tools: play free | NexoraPlay'
    : `Games made with ${page.name}: play free in your browser | NexoraPlay`;
}

export function toolPageHeading(id) {
  const page = toolPage(id);
  return page ? `Games made with ${page.name}` : '';
}
