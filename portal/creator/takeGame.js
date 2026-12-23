/**
 * The one way a game comes in: pasted text, one file, several files, a folder or a .zip.
 * Loaded when somebody brings a game, not with the page.
 */
import { validateCartridgeHtml } from '../cartridge/cartridgeValidator.js';
import { friendlyError } from '../utils/friendlyErrors.js';
import { i18n } from '../utils/i18n.js';
import { foreignMedia, foreignScripts } from '../../shared/page-links.js';
import { GameProblem, prepareGame, readFiles } from './prepareGame.js';

const NO_NAME = /^(?:index|game|app|main|script|page|component|untitled|download|code|src|project|new ?folder|artifact)(?:[ _-]?\(?\d+\)?)?$/i;

/** `space-dodger (2).zip` is called "space dodger"; `index.html` says nothing. */
export function nameFromFile(name) {
  const plain = String(name || '').split('/').pop().replace(/\.[a-z0-9]{1,6}$/i, '').replace(/\s*\(\d+\)$/, '');
  return NO_NAME.test(plain) ? '' : plain.replace(/[-_]+/g, ' ').trim();
}

function sentence(err) {
  if (err instanceof GameProblem) return i18n.t(`creator.${err.code}`, err.params);
  return i18n.t('creator.not_playable');
}

/**
 * @param {{ text?: string, files?: File[] }} input
 * @returns {Promise<{ ok: true, html: string, title: string, note: string } | { ok: false, message: string }>}
 */
export async function takeGame({ text, files }, fallbackTitle) {
  try {
    const list = files ? await readFiles(files) : null;
    const made = await prepareGame(list ? { files: list } : { text });
    const named = files?.length === 1 ? nameFromFile(files[0].name) : nameFromFile(/^([^/]+)\//.exec(files?.[0]?.path || files?.[0]?.webkitRelativePath || '')?.[1]);
    const check = validateCartridgeHtml(made.html, { fallbackTitle: made.title || named || fallbackTitle });
    if (!check.valid) return { ok: false, message: check.error ? friendlyError(check.error) : i18n.t('creator.not_playable') };
    const foreign = foreignScripts(check.sanitizedHtml)[0];
    if (foreign) throw new GameProblem('needs_library', { name: foreign.replace(/[?#].*$/, '').split('/').pop().replace(/(?:\.min)?\.js$/, '') || foreign.split('/')[2] });
    const site = foreignMedia(check.sanitizedHtml);
    return { ok: true, html: check.sanitizedHtml, title: check.title, note: site ? i18n.t('creator.foreign_media', { site }) : '' };
  } catch (err) {
    return { ok: false, message: sentence(err) };
  }
}
