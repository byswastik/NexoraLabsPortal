/**
 * Most games an AI tool writes are made for a keyboard, a mouse and a window of one size. On a
 * phone they then sit there unplayable. Three things help, and all three start from what the game's
 * own code says:
 *  - keysInGame: which keys it listens to, so the buttons on the screen are exactly those;
 *  - fingerFor: whether it knows a mouse only, so a finger can stand in for one;
 *  - fitFor: how far a game wider or taller than its window has to be made smaller to be seen whole.
 */

/** The code of the page: its own scripts, without data blocks. */
function codeOf(html) {
  return [...String(html || '').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script/gi)]
    .filter(([, attrs]) => !/type\s*=\s*["']?(?:application\/(?:ld\+)?json|importmap|x-shader|text\/x-)/i.test(attrs))
    .map((m) => m[2])
    .join('\n') + [...String(html || '').matchAll(/\son(?:key|touch|pointer|mouse)\w*\s*=\s*"[^"]*"/gi)].map((m) => `\n${m[0]}`).join('');
}

const NAMED = {
  arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown',
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  space: 'Space', spacebar: 'Space', ' ': 'Space', enter: 'Enter', return: 'Enter',
  shift: 'ShiftLeft', shiftleft: 'ShiftLeft', shiftright: 'ShiftLeft',
  control: 'ControlLeft', ctrl: 'ControlLeft', controlleft: 'ControlLeft', escape: 'Escape', esc: 'Escape'
};
const NUMBERED = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 32: 'Space', 13: 'Enter', 16: 'ShiftLeft', 17: 'ControlLeft', 27: 'Escape' };

/** 'w', 'KeyW', 'ArrowLeft', 'space' or 65 as one KeyboardEvent.code, or ''. */
function codeFor(word) {
  if (typeof word === 'number') {
    if (word >= 65 && word <= 90) return `Key${String.fromCharCode(word)}`;
    return NUMBERED[word] || '';
  }
  const w = String(word);
  if (/^[a-z]$/i.test(w)) return `Key${w.toUpperCase()}`;
  if (/^[0-9]$/.test(w)) return `Digit${w}`;
  if (/^(?:Key[A-Z]|Digit[0-9])$/.test(w)) return w;
  return NAMED[w.toLowerCase()] || '';
}

/** The text of the block that opens at `from`, up to its closing brace. */
function blockAt(code, from) {
  let depth = 0;
  for (let i = from; i < code.length && i < from + 6000; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}' && --depth === 0) return code.slice(from, i);
  }
  return code.slice(from, from + 1500);
}

const QUOTED = /["'`]([^"'`\n]{1,60})["'`]/g;

function wordsIn(code) {
  const words = [];
  const take = (re, group = 1) => { for (const m of code.matchAll(re)) words.push(m[group]); };
  const takeList = (text) => { for (const m of text.matchAll(QUOTED)) words.push(...(m[1].includes(',') ? m[1].split(',') : [m[1]])); };

  // Names that can mean nothing but a key
  take(/\b(Arrow(?:Left|Right|Up|Down)|Key[A-Z]|Digit[0-9]|Spacebar|ShiftLeft|ShiftRight|ControlLeft)\b/g);
  if (words.length) take(/\b(Space|Enter)\s*:/g);
  take(/\b\w*(?:[kK]eys?|[pP]ressed|[hH]eld|[iI]nput)\w*(?:\.current)?\.(Space|Enter)\b/g);
  // held.has('a'), pressed.current.has(' ')
  take(/\b\w*(?:[kK]eys?|[pP]ressed|[hH]eld|[dD]own|[iI]nput)\w*(?:\.current)?\.(?:has|get|includes|isDown|isPressed)\(\s*["'`]([^"'`\n]{1,10})["'`]/g);
  // e.key === 'w', key.toLowerCase() == ' ', and the other way round
  take(/\b(?:\w*[kK]ey|code|k|keyName|pressed)(?:\.to\w+\(\))?\s*[!=]==?\s*["'`]([^"'`\n]{1,10})["'`]/g);
  take(/["'`]([^"'`\n]{1,10})["'`]\s*[!=]==?\s*(?:\w+\.)?(?:key|code)\b/g);
  // keys['a'], input["Space"], keys.a
  take(/\b\w*(?:[kK]eys?|[pP]ressed|[hH]eld|[iI]nput|[dD]own)\w*\s*(?:\?\.)?\[\s*["'`]([^"'`\n]{1,10})["'`]\s*\]/g);
  take(/\bkeys(?:Down|Pressed)?\.([a-z]|space|left|right|up|down|shift|enter)\b/g);
  // [' ', 'w'].includes(e.key)
  for (const m of code.matchAll(/\[([^\][]{1,200})\]\s*\.\s*(?:includes|indexOf)\(\s*(?:\w+\.)?(?:\w*[kK]ey|code|k)\b/g)) takeList(m[1]);
  // switch (e.key) { case 'w': … }
  for (const m of code.matchAll(/\bswitch\s*\(([^{}]{0,60})\)\s*\{/g)) {
    if (!/key|code|which/i.test(m[1])) continue;
    for (const c of blockAt(code, m.index + m[0].length - 1).matchAll(/\bcase\s+(?:["'`]([^"'`\n]{1,10})["'`]|(\d{2,3}))\s*:/g)) words.push(c[1] ?? Number(c[2]));
  }
  // const KEYS = { w: 'up' } and const keys = ['a', 's', 'd', 'f']
  for (const m of code.matchAll(/\b\w*[kK](?:ey|EY)\w*\s*[=:]\s*\{([^{}]{1,400})\}/g)) {
    for (const c of m[1].matchAll(/(?:^|[,{\s])["'`]?([A-Za-z]|space|left|right|up|down|shift|enter| )["'`]?\s*:/gi)) words.push(c[1]);
    for (const c of m[1].matchAll(/:\s*(\d{2,3})\b/g)) words.push(Number(c[1]));
    takeList(m[1].replace(/["'`][^"'`]*["'`]\s*:/g, ''));
  }
  for (const m of code.matchAll(/\b\w*[kK](?:eys|EYS)\w*\s*[=:]\s*\[([^\][]{1,200})\]/g)) takeList(m[1]);
  // Numbers, where the code reads them
  if (/\bkeyCode\b|\.which\b|\bkeyIsDown\b/.test(code)) {
    for (const m of code.matchAll(/(?:keyCode|which|\bkeys?\w*\[|keyIsDown\(|\bcode)\s*(?:[!=]==?)?\s*(\d{2,3})\b/g)) words.push(Number(m[1]));
  }
  // p5.js, Phaser, Kaboom and their kind
  take(/\b(LEFT|RIGHT|UP|DOWN)_ARROW\b/g);
  take(/\bKeyCodes\.([A-Z]+)\b/g);
  // const K = Phaser.Input.Keyboard.KeyCodes, ex.Keys.Left, pc.KEY_LEFT, me.input.KEY.LEFT
  for (const m of code.matchAll(/\b([A-Za-z_$][\w$]*)\s*=\s*[\w.]*\b(?:KeyCodes|Keys|KEY)\s*[;,\n]/g)) take(new RegExp(`\\b${m[1].replace(/\$/g, '\\$')}\\.([A-Z][A-Za-z]*)\\b`, 'g'));
  take(/\b(?:Keys|KEY)\.(?:Key|Arrow)?([A-Z]|[A-Z][A-Za-z]+)\b/g);
  take(/\bKEY_([A-Z]+)\b/g);
  if (/\bkeyCode\b|\bkeyIsDown\b/.test(code)) take(/(?:keyCode\s*={2,3}|keyIsDown\()\s*(ENTER|ESCAPE|SHIFT|CONTROL)\b/g);
  take(/["'`]key(?:down|up)[-_]([A-Za-z]+)["'`]/g);
  for (const m of code.matchAll(/\b(?:addKeys?|onKey(?:Down|Press|Release|PressRepeat)?|isKeyDown|isKeyPressed|keyDown|keyPressed|kb\.pressing|kb\.presses|keyIsDown|keyWas(?:Pressed|Released)|useHotkeys|hotkeys|[mM]ouse[tT]rap\.bind)\(\s*(\[?[^)]{1,120})/g)) takeList(m[1]);
  // KAPLAY's named buttons: { jump: { keyboard: ['space', 'up'] } }
  for (const m of code.matchAll(/\bkeyboard\s*:\s*(\[[^\]]{1,120}\]|["'`][^"'`\n]{1,12}["'`])/g)) takeList(m[1]);
  // /^Arrow/.test(e.key), e.key.startsWith('Arrow'), e.key.replace('Arrow', ''), and LittleJS's own arrows
  if (/(?:startsWith|includes|indexOf|replace|slice|split)\(\s*["'`]Arrow["'`]|\/\^?\(?Arrow|\bkeyDirection\(/.test(code)) words.push('left', 'right', 'up', 'down');
  if (/createCursorKeys\(/.test(code)) {
    words.push('left', 'right', 'up', 'down');
    if (/\bcursors?\w*\.space\b/.test(code)) words.push(' ');
    if (/\bcursors?\w*\.shift\b/.test(code)) words.push('shift');
  }
  return words;
}

const ARROWS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
const LETTERS = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' };
/** Keys that start, stop or restart: small ones, out of the thumbs' way. */
const ASIDE = ['Enter', 'KeyR', 'KeyP', 'Escape'];
const NEVER = ['KeyM'];
/** What the hand on W, A, S and D reaches: with two at one keyboard these belong to the first player. */
const LEFT_HAND = /^(?:Space|ShiftLeft|ControlLeft|AltLeft|Tab|CapsLock|Key[QERFGZXCVT]|Digit[1-5])$/;

let last = { html: null, keys: null }; // one page asks for the same game several times

/**
 * @returns {{ move: Partial<Record<'left'|'right'|'up'|'down', string>>, act: string[], aside: string[], second?: { move: object, act: string[] } } | null}
 *   KeyboardEvent codes for the buttons a game needs, or null when it reads no keys (or all of them,
 *   as a typing game does). `second` is the other player of two at one keyboard: the arrows' side.
 */
export function keysInGame(html) {
  if (last.html !== html) last = { html, keys: readKeys(html) };
  return last.keys;
}

/** Letters and arrows for two players, not two ways to do the same: `w || ArrowUp` is one player's. */
function twoAtOnce(code) {
  if (!/\b(?:p|player|paddle|tank|snake|car)_?(?:2|two)\b|\bplayer(?:2|Two|B)\w*|\b(?:right|second)(?:Paddle|Player)\b|\bpaddles?\[1\]|\bplayers\[1\]/i.test(code)) return false;
  return !/\bw\b[^;{}]{0,40}(?:\|\||,)[^;{}]{0,60}arrowup|arrowup[^;{}]{0,60}(?:\|\||,)[^;{}]{0,40}(?:\bw\b|keyw)|keyw[^;{}]{0,40}(?:\|\||,)[^;{}]{0,60}arrowup/i.test(code);
}

function readKeys(html) {
  const code = codeOf(html);
  const found = new Set(wordsIn(code).map(codeFor).filter(Boolean));
  if (!found.size) return null;
  const pick = (set) => Object.fromEntries(Object.entries(set).filter(([, c]) => found.has(c)));
  const arrows = pick(ARROWS);
  const letters = pick(LETTERS);
  const both = (m) => (m.left && m.right) || (m.up && m.down);
  const duel = both(arrows) && both(letters) && twoAtOnce(code);
  const move = duel ? letters : both(arrows) ? arrows : both(letters) ? letters : {};
  if (both(letters)) Object.values(LETTERS).forEach((c) => found.delete(c));
  Object.values(ARROWS).forEach((c) => {
    // One arrow alone is another way to do what Space does
    if (both(arrows) || both(letters) || found.has('Space')) found.delete(c);
  });
  const rest = [...found].filter((c) => !NEVER.includes(c));
  const aside = ASIDE.filter((c) => rest.includes(c)).slice(0, 3);
  let act = rest.filter((c) => !ASIDE.includes(c));
  if (act.length > 8) return null;
  const rank = (c) => (c === 'Space' ? 0 : c.startsWith('Key') ? 1 : c.startsWith('Arrow') ? 1 : c.startsWith('Digit') ? 3 : 2);
  act.sort((a, b) => rank(a) - rank(b));
  if (duel) {
    const first = act.filter((c) => LEFT_HAND.test(c)).slice(0, 2);
    const other = act.filter((c) => !LEFT_HAND.test(c)).slice(0, 2);
    // Where only one side can shoot, Enter is how the other one does
    if (first.length && !other.length && aside.includes('Enter')) other.push(...aside.splice(aside.indexOf('Enter'), 1));
    return { move, act: first, aside, second: { move: arrows, act: other } };
  }
  return { move, act: act.slice(0, 4), aside };
}

/** A phone or tablet: fingers first, whatever else may be plugged in. */
export function isTouchScreen() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(pointer: coarse)').matches)
    || ('ontouchstart' in window && navigator.maxTouchPoints > 0 && window.innerWidth <= 991);
}

/** What stands in when the game says nothing and the player asks for buttons all the same. */
export const PLAIN_KEYS = { move: { ...ARROWS }, act: ['Space', 'ShiftLeft'], aside: ['Enter'] };

/** Does the game answer a finger by itself? Then nothing is laid over it. */
export function readsTouch(html, keys = keysInGame(html)) {
  // Asking whether there are fingers at all, and one press anywhere on the board, are no way to steer
  const code = codeOf(html).replace(/["']ontouchstart["']\s*in\s+\w+/gi, '')
    .replace(/\b(?:canvas|cvs|document|window|body|stage|scene|board|container|domElement)\s*\.\s*(?:addEventListener|on)\(\s*["'`](?:\w+ )*touchstart\b/gi, ' pointerdown')
    .replace(/touch\.on\(\s*pc\.EVENT_TOUCHSTART/g, ' pointerdown');
  if (/touchstart|touchmove|touchend|pointermove|ontouch|onPointerMove|touches\b|touchMoved|nipplejs/i.test(code)) return true;
  return /pointerdown|onPointerDown|touchStarted/i.test(code) && !Object.keys(keys?.move || {}).length;
}

/** Does the right mouse button do something, other than being told to stay quiet? */
function readsRightButton(html) {
  const code = String(html || '');
  if (/\bbutton\s*={2,3}\s*2\b|\bwhich\s*={2,3}\s*3\b/.test(code)) return true;
  return [...code.matchAll(/contextmenu["'`]?\s*[,=:]\s*/gi)].some((m) => {
    const rest = code.slice(m.index + m[0].length, m.index + 600);
    const head = /^(?:["']|\{?\s*(?:async\s+)?(?:function\b[^(]*\([^)]*\)|\(?[\w\s]*\)?\s*=>))\s*/.exec(rest);
    if (!head) return true; // a function with a name of its own
    const body = rest.slice(head[0].length);
    const end = body[0] === '{' ? body.indexOf('}') : body.search(/["'\n;]|\)\s*[;,)]|$/);
    return Boolean(body.slice(0, end + 1).replace(/\w+\.(?:preventDefault|stopPropagation|stopImmediatePropagation)\(\)|\breturn\b|\bfalse\b|\btrue\b|[\s;{}()"']/g, ''));
  });
}

/**
 * What a finger has to stand in for in a game that has never heard of one: a mouse (also one the game
 * catches to look around), or the browser's own drag and drop. `own`: the game follows the finger itself, and only the page has to
 * be kept still under it. Null when nothing is to do. `hold`: a finger held still is the right button.
 * `calm`: a game with flags that opens a field as soon as it is pressed, so a press waits until it is
 * clear that it is no flag. `only`: the engine hears that mouse and nothing of the finger.
 * @returns {{ mouse: boolean, drag: boolean, hold?: true, calm?: true, only?: true } | { own: true, hold?: true } | null}
 */
export function fingerFor(html) {
  const code = codeOf(html) + (/\sdraggable\s*=/i.test(String(html || '')) ? ' dragstart' : '');
  // These hear a finger by themselves, and hand it on as their mouse
  const engine = /\b(?:kaplay|kaboom)\s*\(|\bnew\s+Phaser\.|\bcreateCanvas\s*\(/.test(code);
  const hold = readsRightButton(html) || (engine && /rightButtonDown|mouseButton\s*={2,3}\s*(?:RIGHT|["']right)|mouseButton\.right|onMouse\w+\(\s*["'`]right/.test(code));
  const presses = /["'`](?:mouse|pointer)down["'`]|onmousedown|onpointerdown|mousePressed|onMouse(?:Press|Down)|onClick/.test(code);
  if (hold && presses && !/touchstart|touchend/i.test(code) && /flag|\bmines?(?:weeper|field)?\b/i.test(code)) return { mouse: true, drag: false, hold, calm: true };
  // p5.js takes a finger for its mouse only by half: mousePressed() waits for the end of a tap, and never comes in a drag
  if (/\bcreateCanvas\s*\(/.test(code) && !/touch(?:Started|Moved|Ended)/.test(code)) return { mouse: true, drag: false, only: true, ...(hold && { hold }) };
  if (engine) return { own: true, ...(hold && { hold }) };
  if (/touchmove|pointermove|touchMoved|nipplejs/i.test(code) || (/touchstart/i.test(code) && /touchend/i.test(code))) return { own: true };
  if (/touchstart|pointerdown|ontouch|onPointer/i.test(code)) return null;
  const drag = /dragstart|["'`]drop["'`]|onDrop/i.test(code);
  const mouse = /mousemove|mousedown|mouseup|requestPointerLock|PointerLockControls/i.test(code);
  return drag || mouse || hold ? { mouse, drag, ...(hold && { hold }) } : null;
}

const SHOWN = { Space: 'Space', Enter: 'Enter', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', Escape: 'Esc', ArrowLeft: '◀', ArrowRight: '▶', ArrowUp: '▲', ArrowDown: '▼' };
export const labelFor = (code) => SHOWN[code] || code.replace(/^(?:Key|Digit)/, '');

/** The KeyboardEvent.key that goes with a code. */
export function keyFor(code) {
  if (code === 'Space') return ' ';
  if (/^Key/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit/.test(code)) return code.slice(5);
  return code.replace(/Left$/, (all) => (code.startsWith('Arrow') ? all : ''));
}

/**
 * How much smaller a game has to be drawn to fit its window: 1 when it does already.
 * `wide` and `high` are what it needs, `inner` what it was given, all in its own pixels.
 */
export function fitFor({ wide, high, innerWide, innerHigh }) {
  const least = 0.3;
  // A canvas brings a few pixels of line height with it: those are no reason to shrink anything
  const over = (need, has) => need > has + Math.max(8, has * 0.02);
  const byWidth = over(wide, innerWide) ? innerWide / wide : 1;
  // Made smaller to fit across, it has more height too
  const byHeight = over(high, innerHigh / byWidth) ? innerHigh / high : 1;
  return Math.max(least, Math.min(byWidth, byHeight));
}

/** How much larger a small board can be drawn: 1 when it fills its window well enough already. */
export function growFor({ innerWide, innerHigh, boardWide, boardHigh }) {
  if (!(boardWide >= 160) || !(boardHigh >= 120)) return 1;
  const room = Math.min(innerWide / boardWide, innerHigh / boardHigh) * 0.98;
  return room >= 1.2 ? Math.min(3, room) : 1;
}

/**
 * A board of a fixed size that stands at the left edge of a wide window, with nothing beside it: how
 * much of the width the game really uses, so that its frame can stand in the middle. 1 for all others.
 */
export function shareOf({ innerWide, boardWide, boardLeft, reach }) {
  if (!(boardWide >= 160) || !(reach >= boardWide) || boardLeft > 12) return 1;
  const share = (reach + Math.max(0, boardLeft)) / innerWide;
  return share < 0.88 ? share : 1;
}

/**
 * How many pictures a second a game was made for: 60 when it moves one step with every picture, 0 when
 * it measures the time between two pictures itself and so runs right on any screen.
 */
export function paceFor(html) {
  const code = codeOf(html);
  // Pixi, KAPLAY and Babylon.js call back once a picture too
  const byPicture = /ticker\.add\(|\bonUpdate\s*\(|runRenderLoop|registerBeforeRender|onBeforeRenderObservable/.test(code) && /[+-]=/.test(code);
  if (!byPicture && !/requestAnimationFrame|setAnimationLoop|useFrame|\bdraw\s*\(|\bupdate\s*\(/.test(code)) return 0;
  if (/\b(?:dt|delta|delta_?(?:time|seconds|secs|ms|t)|getDelta(?:Time)?|elapsedMS|frame_?time|elapsed(?:Ms|Time)?)\b/i.test(code)) return 0;
  if (/-\s*(?:\w+\.)*_?(?:last|prev|previous|old|then)_?(?:time|timestamp|frame|tick|now|t|ts|update|render|draw)?(?:time)?\b/i.test(code)) return 0;
  return 60;
}
