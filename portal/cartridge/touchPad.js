/**
 * Buttons on the screen for a game that only knows a keyboard: exactly the keys its code reads, with
 * the names its own instructions use. The cross is one surface, so a thumb can slide from left to
 * right, or hold two directions at once, without being lifted.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { keyFor, labelFor } from './gameControls.js';

const REPEAT_AFTER = 420;
const REPEAT_EVERY = 55;

/**
 * @param {HTMLElement} root where the buttons go
 * @param {{ move: Record<string, string>, act: string[], aside: string[] }} keys from keysInGame()
 * @param {(payload: { key: string, code: string, pressed: boolean, repeat: boolean }) => void} send
 * @param {Record<'left'|'right'|'up'|'down', string>} names what a screen reader calls the directions
 * @returns {{ release: () => void }} lets go of everything that is held
 */
export function mountTouchPad(root, keys, send, names) {
  const held = new Map(); // code -> { fingers, wait, tick }
  const tell = (code, pressed, repeat = false) => send({ key: keyFor(code), code, pressed, repeat });
  const press = (code) => {
    const at = held.get(code);
    if (at) { at.fingers += 1; return; }
    const hold = { fingers: 1, wait: 0, tick: 0 };
    hold.wait = setTimeout(() => { hold.tick = setInterval(() => tell(code, true, true), REPEAT_EVERY); }, REPEAT_AFTER);
    held.set(code, hold);
    tell(code, true);
  };
  const letGo = (code) => {
    const at = held.get(code);
    if (!at || --at.fingers > 0) return;
    clearTimeout(at.wait);
    clearInterval(at.tick);
    held.delete(code);
    tell(code, false);
  };

  const button = (code, kind) => `<button type="button" tabindex="-1" class="pad-key pad-key--${kind}" data-code="${escapeAttribute(code)}">${escapeHtml(labelFor(code))}</button>`;
  const ways = Object.entries(keys.move);
  root.innerHTML = `
    <div class="pad-cross${keys.move.up || keys.move.down ? '' : ' pad-cross--flat'}"${ways.length ? '' : ' hidden'}>
      ${ways.map(([way, code]) => `<span class="pad-way pad-way--${way}" role="button" aria-label="${escapeAttribute(names[way])}" data-way="${way}" data-code="${escapeAttribute(code)}"></span>`).join('')}
    </div>
    <div class="pad-aside">${keys.aside.map((c) => button(c, 'aside')).join('')}</div>
    <div class="pad-acts" data-count="${keys.act.length}">${keys.act.map((c) => button(c, 'act')).join('')}</div>`;

  // Each finger holds a set of keys; a move of the finger changes the set
  const fingers = new Map();
  const hold = (id, codes) => {
    const before = fingers.get(id) || [];
    codes.filter((c) => !before.includes(c)).forEach(press);
    before.filter((c) => !codes.includes(c)).forEach(letGo);
    if (codes.length) fingers.set(id, codes); else fingers.delete(id);
    root.querySelectorAll('[data-code]').forEach((el) => el.classList.toggle('is-down', held.has(el.dataset.code)));
  };

  const cross = root.querySelector('.pad-cross');
  const waysAt = (e) => {
    const box = cross.getBoundingClientRect();
    const x = (e.clientX - box.left - box.width / 2) / (box.width / 2);
    const y = (e.clientY - box.top - box.height / 2) / (box.height / 2);
    const { move } = keys;
    const out = [];
    const flat = !(move.up || move.down);
    // Within half of the other axis both count, so there are eight directions
    if (Math.abs(x) > 0.16 && (flat || Math.abs(x) > Math.abs(y) * 0.5)) out.push(x < 0 ? move.left : move.right);
    if (!flat && Math.abs(y) > 0.16 && Math.abs(y) > Math.abs(x) * 0.5) out.push(y < 0 ? move.up : move.down);
    return out.filter(Boolean);
  };
  const codesAt = (e, onCross) => {
    if (onCross) return waysAt(e);
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pad-key');
    return el && root.contains(el) ? [el.dataset.code] : [];
  };

  const started = new Map(); // finger -> did it start on the cross
  root.addEventListener('pointerdown', (e) => {
    const onCross = Boolean(e.target.closest('.pad-cross'));
    if (!onCross && !e.target.closest('.pad-key')) return;
    e.preventDefault();
    started.set(e.pointerId, onCross);
    try { root.setPointerCapture(e.pointerId); } catch (_) {}
    hold(e.pointerId, codesAt(e, onCross));
  });
  root.addEventListener('pointermove', (e) => {
    if (started.has(e.pointerId)) hold(e.pointerId, codesAt(e, started.get(e.pointerId)));
  });
  const end = (e) => {
    if (!started.delete(e.pointerId)) return;
    hold(e.pointerId, []);
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    release() {
      [...fingers.keys()].forEach((id) => hold(id, []));
      started.clear();
    }
  };
}
