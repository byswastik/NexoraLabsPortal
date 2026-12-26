/**
 * Names and titles people type, as one line that can be shown anywhere.
 * Used by the site and by the server, so both cut a name at the same place.
 */

// Takes room but shows nothing: a title of only these would be an empty card, and one between two
// letters hides a word from the name check.
const UNSEEN = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B\u200E\u200F\u2060-\u206F\u3164\uFEFF\uFFA0]|[\u{E0000}-\u{E007F}]/gu;
const BLANK = /\u2800/g;
// Half of a character pair, left over from a cut somewhere else.
const HALF = /\p{Cs}/gu;
// Letters with a tower of marks on them run over the lines above and below.
const TOWER = /(\p{M}{4})\p{M}+/gu;
// The two joiners belong inside emoji and in some scripts, never next to plain letters or alone.
const LOOSE_JOINER = /(^|[\s\x21-\x7E])[\u200C\u200D]+|[\u200C\u200D]+(?=$|[\s\x21-\x7E])/g;

const LAST_EMOJI = /\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*\u200D?$/u;

export function onlySeen(raw) {
  return String(raw || '')
    .replace(HALF, '')
    .replace(UNSEEN, '')
    .replace(BLANK, ' ')
    .replace(TOWER, '$1')
    .replace(LOOSE_JOINER, '$1');
}

/** At most `max` characters, never through the middle of an emoji. */
export function cutLine(text, max) {
  const line = String(text || '');
  if (line.length <= max) return line.trim();
  let cut = line.slice(0, max);
  // Step back over a half character, and over an emoji whose other parts were cut off.
  if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1);
  if (cut.endsWith('\u200D') || /^[\u200D\uFE0F]|^\uD83C[\uDFFB-\uDFFF]/.test(line.slice(cut.length))) cut = cut.replace(LAST_EMOJI, '');
  return cut.trim();
}
