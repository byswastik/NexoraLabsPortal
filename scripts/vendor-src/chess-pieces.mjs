/** Chess men for AI-made games: the boards they are written for take their pictures from another site. */
const base = '<path d="M11 37.5v-2.2c0-1.6 1.6-2.6 3.4-2.6h16.2c1.8 0 3.4 1 3.4 2.6v2.2z"/>';
const SHAPES = {
  P: '<path d="M22.5 17.5c-3.4 3.6-4 9.4-7.6 15.2h15.2c-3.6-5.8-4.2-11.6-7.6-15.2z"/><path d="M17.3 19.4h10.4"/><circle cx="22.5" cy="13" r="5.6"/>',
  R: '<path d="M15.2 32.7l1.2-14.2h12.2l1.2 14.2z"/><path d="M12.6 8.5h4v3h3.8v-3h4.2v3h3.8v-3h4v7.4l-3.8 2.8H16.4l-3.8-2.8z"/>',
  N: '<path d="M16 32.7c.2-7 6.6-8.6 6.2-14.6-2.4 1.2-3.8 3.6-7 4.6-2.6.8-4.6-1.8-3.4-4.2 1.8-3.8 4.6-9 9.6-10.6l.4-3.4 3.6 3c8 1.8 9 13.8 6.2 25.2z"/><circle class="d" cx="19.6" cy="13.4" r="1"/><path class="l" d="M27 11.4c3 3.4 3.6 9.6 2.6 16.4"/>',
  B: '<path d="M17.4 32.7l2-6.2h6.2l2 6.2z"/><path d="M22.5 9.6c5.8 4.2 8 8.8 5.8 13.6-.8 1.8-2.4 3.3-2.4 3.3h-6.8s-1.6-1.5-2.4-3.3c-2.2-4.8 0-9.4 5.8-13.6z"/><circle cx="22.5" cy="7.6" r="2.4"/><path class="l" d="M22.5 14.6v7M19.4 17.6h6.2"/>',
  Q: '<path d="M14.6 32.7l-1.4-6.4L8.6 14l7 7.4 1-11 5.9 9.8 5.9-9.8 1 11 7-7.4-4.6 12.3-1.4 6.4z"/><circle cx="8.4" cy="12.4" r="2.1"/><circle cx="16.4" cy="8.6" r="2.1"/><circle cx="28.6" cy="8.6" r="2.1"/><circle cx="36.6" cy="12.4" r="2.1"/><path class="l" d="M14.6 28.4h15.8"/>',
  K: '<path d="M14.4 32.7l-1-3.6c-5.6-3.6-5-12.3 1.8-12.3 4.6 0 6.6 3.6 7.3 6.4.7-2.8 2.7-6.4 7.3-6.4 6.8 0 7.4 8.7 1.8 12.3l-1 3.6z"/><path d="M22.5 21.6c-2.4-3.4-3.4-5.2-3.4-7 0-2 1.5-3.2 3.4-3.2s3.4 1.2 3.4 3.2c0 1.8-1 3.6-3.4 7z"/><path class="c" d="M22.5 11.4V4.2M19.4 6.8h6.2"/><path class="l" d="M15 29.2h15"/>'
};
const draw = (shape, fill, edge, line) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="90" height="90"><g fill="${fill}" stroke="${edge}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${shape}${base}</g></svg>`
  .replace(/class="l"/g, `fill="none" stroke="${line}" stroke-width="1.2"`).replace(/class="d"/g, `fill="${line}" stroke="none"`).replace(/class="c"/g, `fill="none" stroke="${edge === '#111' ? '#222' : edge}" stroke-width="2.2"`);
export const CHESS_PIECES = Object.fromEntries(Object.entries(SHAPES).flatMap(([k, s]) => [[`w${k}`, draw(s, '#fbf6ea', '#2a221b', '#2a221b')], [`b${k}`, draw(s, '#37302b', '#111', '#e9dfd0')]]));
export const chessPiece = (name) => `data:image/svg+xml,${encodeURIComponent(CHESS_PIECES[name])}`;
