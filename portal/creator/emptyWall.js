/** Three lit frames on a gallery wall, still empty: drawn over "no games here yet" on the gallery and theme pages. */
const lamp = (x) => `<path d="M${x - 16} 0v12h32V0" fill="none" stroke="#6b5fb0" stroke-width="4"/><path d="M${x - 15} 12h30l6 13h-42z" fill="#ffc53d"/>`;
const frame = (x, y, w, h, tone, inside) => `<rect x="${x + 5}" y="${y + 8}" width="${w}" height="${h}" rx="7" fill="#1a1630" opacity=".28"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${tone}"/><rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" rx="3" fill="#221c44"/>${inside}`;

const WALL = `
  <svg class="empty-wall" viewBox="0 0 560 190" width="560" height="190" aria-hidden="true" focusable="false">
    <defs><linearGradient id="empty-wall-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd97a" stop-opacity=".42"/><stop offset="1" stop-color="#ffd97a" stop-opacity="0"/></linearGradient></defs>
    <g fill="url(#empty-wall-beam)"><path d="M100 25h40l44 140H56z"/><path d="M260 25h40l60 140H200z"/><path d="M420 25h40l44 140H376z"/></g>
    ${lamp(120)}${lamp(280)}${lamp(440)}
    ${frame(66, 56, 108, 78, '#34cfa3', '<path d="M84 118l20-26 14 16 10-11 18 21z" fill="#3b3270"/><circle cx="142" cy="82" r="7" fill="#3b3270"/>')}
    ${frame(210, 44, 140, 100, '#8b7bff', '<circle cx="280" cy="94" r="25" fill="#ffc53d"/><path d="M280 82v24M268 94h24" stroke="#1a1630" stroke-width="6" stroke-linecap="round"/>')}
    ${frame(386, 56, 108, 78, '#ff6b5e', '<path d="M414 84h52v8h-52zM424 100h32v8h-32z" fill="#3b3270"/><circle cx="440" cy="118" r="4" fill="#3b3270"/>')}
    <ellipse cx="280" cy="178" rx="230" ry="9" fill="#5341d6" opacity=".22"/>
    <path d="M250 158h60v7h-60zM258 165l-5 14M302 165l5 14" fill="#a8712f" stroke="#a8712f" stroke-width="4" stroke-linecap="round"/>
  </svg>`;

/** The middle frame carries a plus, so the whole picture leads to adding a game. The label is the link's name, already translated. */
export const emptyWall = (label) => `<a href="/create" data-link class="empty-wall-link" aria-label="${label}">${WALL}</a>`;
