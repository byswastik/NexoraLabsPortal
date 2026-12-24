/**
 * An app on the phone's home screen is hardly ever loaded again: it wakes up where it was left. The day
 * turned behind its back, so yesterday's game and quests stayed up and the day was missing in the streak.
 * This tells the page when a new day has begun (midnight UTC, like the boards): on waking up, on the way
 * to another page, and at midnight itself, but never in the middle of a game. A page that slept for a
 * while hears of it too (`turned` is false then), as its hours left and its board are old.
 */
import { DAY } from '../../shared/today-order.js';

export const NEW_DAY = 'nexora:day';
const LONG_AWAY = 10 * 60000;

export function watchTheDay(win = window, { now = () => Date.now() } = {}) {
  const doc = win.document;
  const today = () => Math.floor(now() / DAY);
  let day = today();
  let timer = 0;
  let left = 0; // when the page was put away
  const wait = () => {
    win.clearTimeout(timer);
    timer = win.setTimeout(() => { look(); wait(); }, Math.min(DAY - (now() % DAY) + 1500, 2 ** 31 - 1));
  };
  function look() {
    if (doc.visibilityState === 'hidden') { left = left || now(); return; }
    const turned = today() > day;
    if (!turned && !(left && now() - left > LONG_AWAY)) { left = 0; return; }
    if (doc.getElementById('nexora-game-frame') || doc.getElementById('nexora-cartridge-frame')) return;
    left = 0;
    day = Math.max(day, today());
    win.dispatchEvent(new win.CustomEvent(NEW_DAY, { detail: { turned } }));
  }
  const woke = () => { look(); wait(); };
  const moved = () => win.setTimeout(look, 0); // the page left behind is gone by then
  doc.addEventListener('visibilitychange', woke);
  win.addEventListener('pageshow', woke);
  win.addEventListener('nexora:route', moved);
  wait();
  return () => {
    win.clearTimeout(timer);
    doc.removeEventListener('visibilitychange', woke);
    win.removeEventListener('pageshow', woke);
    win.removeEventListener('nexora:route', moved);
  };
}
