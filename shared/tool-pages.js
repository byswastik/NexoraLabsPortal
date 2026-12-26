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
  base44: {
    name: 'Base44',
    intro: 'Games people built with Base44, from the first prompt to a table of best scores. Play them free in your browser.'
  },
  rork: {
    name: 'Rork',
    intro: 'Games made as phone apps with Rork. Here they run right in your browser, free, on a phone or a computer.'
  },
  manus: {
    name: 'Manus',
    intro: 'Games built by Manus, an AI agent that writes the whole project. Free to play in your browser, with no account.'
  },
  deepseek: {
    name: 'DeepSeek',
    intro: 'Games people made by chatting with DeepSeek. Free to play in your browser, with no download.'
  },
  kimi: {
    name: 'Kimi',
    intro: 'Games people made by chatting with Kimi, the AI from Moonshot. Free to play in your browser, with no download.'
  },
  qwen: {
    name: 'Qwen',
    intro: 'Games people made by chatting with Qwen, Alibaba\'s AI. Free to play in your browser, with no account.'
  },
  websim: {
    name: 'Websim',
    intro: 'Games made on Websim, where a sentence becomes a web page. Free to play in your browser, with no download.'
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
