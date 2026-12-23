/**
 * Keyboards are not all laid out like an American one. On a French keyboard the four keys under the left
 * hand read Z Q S D, digits need Shift, and M sits elsewhere; an Arabic or Russian one gives no Latin
 * letters at all. Games ask for "w" or "KeyW" and heard nothing, or the wrong key. steadyKeys() tells
 * them what they are listening for; the rest finds the player's layout, so the caps on screen match the
 * keys in front of them.
 */
/**
 * Written into every made game (browserStandIns.js), and kept word for word in games/shared/nexora-lang.js
 * for ours; tests/test-key-layout.js holds the two together. Plain old JavaScript on purpose.
 * Where a player steers (W A S D) the place of the key counts; elsewhere the letter printed on it does.
 * @param {boolean} typed the game takes words from the keyboard, so a French A stays an A
 */
export function steadyKeys(win, typed) {
  var PLACE = { KeyW: 'z', KeyZ: 'w', KeyQ: 'a', KeyA: 'q' };              // French: what the place gives
  var PRINT = { 'Semicolon,m': 'M', 'KeyY,z': 'Z', 'KeyZ,y': 'Y' };        // French M, German Z and Y
  function hear(e) {
    var code = e.code, key = e.key, t = e.target;
    if (!code || !key || key === 'Dead' || key === 'Unidentified' || key === 'Process') return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
    var command = e.ctrlKey || e.metaKey || e.altKey;
    var at = /^Key([A-Z])$/.exec(code), number = /^Digit(\d)$/.exec(code), print = PRINT[code + ',' + key.toLowerCase()];
    var now = '', then = code;
    if (at && /[^ -\u024f]/.test(key)) now = at[1];                   // another script: the Latin letter of that key
    else if (at && !typed && !command && PLACE[code] === key.toLowerCase()) now = at[1];
    else if (print) { now = print; then = 'Key' + print; }
    else if (number && !e.shiftKey && !command && !/^\d$/.test(key)) now = number[1];
    if (!now) return;
    var big = e.shiftKey !== Boolean(e.getModifierState && e.getModifierState('CapsLock'));
    var said = number ? now : big ? now : now.toLowerCase();
    var n = e.type === 'keypress' ? said.charCodeAt(0) : now.charCodeAt(0);
    var tell = function (name, value) { try { Object.defineProperty(e, name, { configurable: true, value: value }); } catch (_) {} };
    tell('key', said); tell('code', then); tell('keyCode', n); tell('which', n);
    if (e.type === 'keypress') tell('charCode', n);
  }
  ['keydown', 'keypress', 'keyup'].forEach(function (type) { win.addEventListener(type, hear, true); });
}

/** A typing game, a word game or a quiz hears every letter; a steering game names its few. */
export function takesTyping(html) {
  const code = String(html || '');
  if (!/abcdefghij|qwertyuiop|\[a-z[^\]\n]{0,12}\]|key\.length\s*={2,3}\s*1|fromCharCode\(\s*(?:e|ev|event)\.(?:keyCode|which)/i.test(code)) return false;
  const letters = new Set([...code.matchAll(/(['"`])([a-z])\1/gi)].map((m) => m[2].toLowerCase()));
  return !([...'wasd'].every((l) => letters.has(l)) && letters.size < 15);
}

const SLOT = 'nexora_key_layout';
const FRENCH = { W: 'Z', Z: 'W', A: 'Q', Q: 'A' };
let known = null;

function remember(layout) {
  if (known === layout) return;
  known = layout;
  try { localStorage.setItem(SLOT, layout); } catch (_) {}
}

/** 'azerty', or '' for every layout whose steering keys read W A S D. */
export function keyLayout() {
  if (known === null) {
    try { known = localStorage.getItem(SLOT); } catch (_) {}
    if (known !== 'azerty' && known !== '') {
      // Nothing seen yet: France and Belgium write on it, Canada and Switzerland do not
      return typeof navigator !== 'undefined' && /^fr(?:-(?:FR|BE))?$/i.test(navigator.language || '') ? 'azerty' : '';
    }
  }
  return known;
}

/** Asks the browser where it can say so, and otherwise learns from the first telling key pressed on the site. */
export function learnKeyLayout() {
  if (typeof navigator === 'undefined' || typeof document === 'undefined') return;
  try {
    navigator.keyboard?.getLayoutMap?.().then((map) => { if (map.get('KeyW')) remember(map.get('KeyW') === 'z' ? 'azerty' : ''); }).catch(() => {});
  } catch (_) {}
  document.addEventListener('keydown', (e) => {
    const key = String(e.key || '').toLowerCase();
    if (e.isTrusted && /^Key[WAQZ]$/.test(e.code) && /^[a-z]$/.test(key)) remember({ KeyW: 'z', KeyA: 'q', KeyQ: 'a', KeyZ: 'w' }[e.code] === key ? 'azerty' : '');
  }, true);
}

/** The cap in front of the player for a key the site calls by its American letter. */
export function capFor(letter, layout = keyLayout()) {
  return layout === 'azerty' ? FRENCH[letter] || letter : letter;
}

/** The same inside a sentence about keys: "WASD", or a capital letter standing alone. */
export function withCaps(text, layout = keyLayout()) {
  if (layout !== 'azerty') return text;
  return String(text).replace(/\bWASD\b/g, 'ZQSD').replace(/(^|[^\p{L}])([WAQZ])(?![\p{L}])/gu, (all, before, letter) => before + FRENCH[letter]);
}
