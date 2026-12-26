/**
 * The one way a game comes in: pasted text, one file, several files, a folder or a .zip.
 * Loaded when somebody brings a game, not with the page.
 */
import { validateCartridgeHtml } from '../cartridge/cartridgeValidator.js';
import { friendlyError } from '../utils/friendlyErrors.js';
import { i18n } from '../utils/i18n.js';
import { foreignScripts } from '../../shared/page-links.js';
import { GameProblem, leftOut, prepareGame, readFiles } from './prepareGame.js';

const NO_NAME = /^(?:index|game|app|main|script|page|component|untitled|download|code|src|project|new ?folder|artifact)(?:[ _-]?\(?\d+\)?)?$/i;

/** `space-dodger (2).zip` is called "space dodger"; `index.html` says nothing. */
export function nameFromFile(name) {
  const plain = String(name || '').split('/').pop().replace(/\.[a-z0-9]{1,6}$/i, '').replace(/\s*\(\d+\)$/, '');
  return NO_NAME.test(plain) ? '' : plain.replace(/[-_]+/g, ' ').trim();
}

const AI_SERVICE = /window\.claude\.complete|\bspark\.llm\(|websim\.chat\.|window\.Poe\.send|generativelanguage\.googleapis|api\.(?:openai|anthropic|groq|mistral|elevenlabs|replicate|x)\.(?:com|ai|io)|openrouter\.ai\/api|["']@google\/gen(?:ai|erative-ai)|This game has no AI service here/;
const ONLINE_SAVES = /window\.storage\.set\([^)]*,\s*true|WebsimSocket|base44:|supabase:|instant:rows|own\/supabase\.js|["']firebase\/(?:firestore|database)|own\/firebase-compat\.js/;
const GAME_SERVER = /own\/online-play\.js|This game has no game server here|["'](?:socket\.io-client|peerjs)["']|\bnew WebSocket\(|["'`]\/api\/\w/;
const SECRET_KEY = /(["'`])(?:AIza[\w-]{35}|sk-(?:proj|ant|or|svcacct|admin)-[\w-]{20,}|sk-[A-Za-z0-9]{40,}|gsk_[A-Za-z0-9]{40,}|xai-[A-Za-z0-9]{60,}|hf_[A-Za-z0-9]{30,}|gh[pousr]_[A-Za-z0-9]{36,}|sk_live_[A-Za-z0-9]{20,})\1/g;

/** What a tool leaves in the code it writes. Only signs that no other tool leaves. */
const SIGNS = [
  ['lovable', /lovable-uploads\/|lovable\.dev|cdn\.gpteng\.co|lovable-tagger/],
  ['v0', /generator["']?\s*[:=]\s*["']v0\.(?:dev|app)|\bv0\.(?:dev|app)\/|vusercontent\.net/],
  ['replit', /@replit\/|replit-dev-banner|replit\.com\/public/],
  ['base44', /@base44\/|base44\.(?:app|com)/],
  ['rork', /\brork\.(?:com|app)|@rork(?:-ai)?\//],
  ['websim', /\bWebsimSocket\b|\bwebsim\s*\.\s*\w|esm\.websim\.(?:com|ai)/],
  ['manus', /vite-plugin-manus|manuscdn\.com|\bmanus\.(?:im|space)\b/],
  ['bolt', /\bbolt\.new\b/],
  ['gemini', /\b__firebase_config\b|aistudiocdn\.com|ai\.studio\/apps/],
  ['claude', /\bwindow\.(?:claude|storage)\./]
];

/** The AI tool the code itself names, or '' when it does not say. */
export function toolOf(code) {
  return SIGNS.find(([, sign]) => sign.test(code))?.[0] || '';
}

function sentence(err) {
  if (err instanceof GameProblem) return i18n.t(`creator.${err.code}`, err.params);
  return i18n.t('creator.not_playable');
}

/**
 * @param {{ text?: string, files?: File[] }} input
 * @returns {Promise<{ ok: true, html: string, title: string, tool: string, note: string } | { ok: false, message: string }>}
 */
export async function takeGame({ text, files }, fallbackTitle) {
  try {
    const list = files ? await readFiles(files) : null;
    const made = await prepareGame(list ? { files: list } : { text });
    const code = list ? list.filter((f) => typeof f.text === 'string').map((f) => f.text).join('\n') : String(text || '');
    const tool = toolOf(code);
    const gap = leftOut(code);
    // A key left in the code would go out to every player, and can do nothing here anyway
    let hadKey = false;
    const bare = made.html.replace(SECRET_KEY, (all, quote, at) => {
      // Firebase's is no secret, it stands in every page that uses it: gone too, but no reason to alarm anybody
      if (!/authDomain|projectId/.test(made.html.slice(Math.max(0, at - 250), at + 300))) hadKey = true;
      return quote + quote;
    });
    const named = files?.length === 1 ? nameFromFile(files[0].name) : nameFromFile(/^([^/]+)\//.exec(files?.[0]?.path || files?.[0]?.webkitRelativePath || '')?.[1]);
    const check = validateCartridgeHtml(bare, { fallbackTitle: made.title || named || fallbackTitle });
    if (!check.valid) return { ok: false, message: check.error ? friendlyError(check.error) : i18n.t('creator.not_playable') };
    const foreign = foreignScripts(check.sanitizedHtml)[0];
    if (foreign) throw new GameProblem('needs_library', { name: foreign.replace(/[?#].*$/, '').split('/').pop().replace(/(?:\.min)?\.js$/, '') || foreign.split('/')[2] });
    const notes = [
      gap && i18n.t('creator.left_out', { line: gap }),
      hadKey && i18n.t('creator.key_removed'),
      AI_SERVICE.test(bare) && i18n.t('creator.ai_service'),
      GAME_SERVER.test(check.sanitizedHtml) && i18n.t('creator.own_server'),
      ONLINE_SAVES.test(check.sanitizedHtml) && i18n.t('creator.own_device')
    ].filter(Boolean);
    return { ok: true, html: check.sanitizedHtml, title: check.title, tool, note: notes.slice(0, 2).join(' ') };
  } catch (err) {
    return { ok: false, message: sentence(err) };
  }
}
