/**
 * One small drawing per weekly theme, for the home page strip and the theme page.
 * Flat shapes on a 320 by 150 canvas, in a fixed palette that reads on the light and the dark site.
 */

const V = '#8b7bff'; // violet
const D = '#5341d6'; // deep violet
const Y = '#ffc53d'; // yellow
const C = '#ff6b5e'; // coral
const M = '#34cfa3'; // mint
const W = '#f7f5ff'; // near white
const K = '#1a1630'; // ink

const ART = {
  'one-button': `
    <ellipse cx="160" cy="126" rx="112" ry="14" fill="${D}" opacity=".35"/>
    <path d="M70 104h180l14 20a8 8 0 0 1-7 10H63a8 8 0 0 1-7-10z" fill="${D}"/>
    <path d="M70 104h180l7 10H63z" fill="${V}"/>
    <path d="M104 78h112v24c0 9-25 16-56 16s-56-7-56-16z" fill="#c9392e"/>
    <ellipse cx="160" cy="78" rx="56" ry="18" fill="${C}"/>
    <ellipse cx="146" cy="73" rx="26" ry="6" fill="${W}" opacity=".45"/>
    <g fill="none" stroke="${Y}" stroke-width="6" stroke-linecap="round"><path d="M160 46V20"/><path d="M110 52 94 31"/><path d="M210 52l16-21"/></g>`,
  'tiny-world': `
    <circle cx="160" cy="112" r="62" fill="${M}"/>
    <path d="M101 93c18 6 30-6 47 2s8 24 26 26 30-12 46-7a62 62 0 0 1-118 20c-8-14-7-29-1-41z" fill="#1f9f7c"/>
    <path d="M135 54V32l17-13 17 13v20z" fill="${W}"/><path d="M130 34l22-19 22 19-4 5-18-15-18 15z" fill="${C}"/><path d="M147 38h10v15h-10z" fill="${D}"/>
    <path d="M196 60l-3-13h7l1 15z" fill="#8a5a3a"/><circle cx="196" cy="38" r="13" fill="#1f9f7c"/>
    <g fill="${Y}"><circle cx="262" cy="42" r="14"/><circle cx="54" cy="58" r="4"/><circle cx="82" cy="24" r="3"/><circle cx="240" cy="98" r="3"/></g>`,
  'against-the-clock': `
    <g stroke="${V}" stroke-width="7" stroke-linecap="round" opacity=".7"><path d="M34 60h54"/><path d="M18 84h62"/><path d="M42 108h44"/></g>
    <path d="M160 14h28v12h-28z" fill="${Y}"/><path d="M222 36l12 12-9 8-11-11z" fill="${Y}"/>
    <circle cx="174" cy="84" r="56" fill="${D}"/><circle cx="174" cy="84" r="45" fill="${W}"/>
    <path d="M174 84V39a45 45 0 0 1 39 67z" fill="${C}"/>
    <path d="M174 84l24 14" stroke="${K}" stroke-width="7" stroke-linecap="round"/><circle cx="174" cy="84" r="7" fill="${K}"/>`,
  'no-words': `
    <path d="M196 60h78a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14h-4v18l-20-18h-54z" fill="${M}"/>
    <path d="M62 16h148a18 18 0 0 1 18 18v50a18 18 0 0 1-18 18h-92l-28 26v-26H62a18 18 0 0 1-18-18V34a18 18 0 0 1 18-18z" fill="${V}"/>
    <path d="M70 78l22-38 22 38z" fill="${Y}"/><circle cx="141" cy="60" r="18" fill="${W}"/><path d="M172 44h32v32h-32z" fill="${C}"/>`,
  'one-room': `
    <path d="M160 14l104 46v52l-104 34L56 112V60z" fill="${D}"/>
    <path d="M160 14v70L56 112V60z" fill="${V}"/><path d="M160 14l104 46v52l-104-28z" fill="#6f5df0"/>
    <path d="M160 84l104 28-104 34-104-34z" fill="${W}" opacity=".92"/>
    <path d="M206 48l28 12v44l-28-8z" fill="${K}"/><circle cx="228" cy="84" r="3" fill="${Y}"/>
    <path d="M92 58l28-13v26l-28 10z" fill="${Y}"/><path d="M106 52v24" stroke="${D}" stroke-width="3"/>
    <path d="M136 104l24-8 24 8-24 9z" fill="${C}"/><path d="M136 104v10l24 9v-10z" fill="#c9392e"/><path d="M184 104v10l-24 9v-10z" fill="#e2503f"/>`,
  'gravity': `
    <circle cx="86" cy="92" r="44" fill="${V}"/><path d="M50 67a44 44 0 0 0 56 64 44 44 0 0 1-56-64z" fill="${D}"/><circle cx="100" cy="78" r="8" fill="${D}" opacity=".6"/><circle cx="82" cy="106" r="5" fill="${D}" opacity=".6"/>
    <path d="M86 20c78-4 128 30 150 74" fill="none" stroke="${Y}" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/>
    <circle cx="242" cy="108" r="22" fill="${C}"/><path d="M232 94a22 22 0 0 0-2 28 22 22 0 0 1 2-28z" fill="${W}" opacity=".5"/>
    <path d="M286 40v44m-12-12 12 14 12-14" fill="none" stroke="${M}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  'two-players': `
    <path d="M160 10v130" stroke="${W}" stroke-width="4" stroke-dasharray="10 10" opacity=".5"/>
    <circle cx="96" cy="46" r="24" fill="${C}"/><path d="M58 132c0-34 14-54 38-54s38 20 38 54z" fill="${C}"/><path d="M50 126h92v12H50z" fill="#c9392e"/>
    <circle cx="224" cy="46" r="24" fill="${M}"/><path d="M186 132c0-34 14-54 38-54s38 20 38 54z" fill="${M}"/><path d="M178 126h92v12h-92z" fill="#1f9f7c"/>
    <g fill="${K}"><circle cx="100" cy="44" r="4"/><circle cx="112" cy="44" r="4"/><circle cx="208" cy="44" r="4"/><circle cx="220" cy="44" r="4"/></g>`,
  'everything-grows': `
    <path d="M24 132h272" stroke="${D}" stroke-width="8" stroke-linecap="round"/>
    <g fill="none" stroke="#1f9f7c" stroke-width="7" stroke-linecap="round"><path d="M58 128v-14"/><path d="M122 128V92"/><path d="M216 128V62"/></g>
    <g fill="${M}"><path d="M58 116c-2-12-12-14-18-13 0 9 7 15 18 13zM58 112c2-12 12-14 18-13 0 9-7 15-18 13z"/><path d="M122 106c-3-17-17-21-27-19 1 13 11 22 27 19zM122 98c3-17 17-21 27-19-1 13-11 22-27 19z"/><path d="M216 112c-4-22-24-27-38-24 1 17 15 28 38 24zM216 100c4-22 24-27 38-24-1 17-15 28-38 24z"/></g>
    <g fill="${C}"><circle cx="216" cy="18" r="15"/><circle cx="194" cy="34" r="15"/><circle cx="238" cy="34" r="15"/><circle cx="202" cy="58" r="15"/><circle cx="230" cy="58" r="15"/></g><circle cx="216" cy="41" r="14" fill="${Y}"/>`,
  'out-of-control': `
    <path d="M20 126c40 4 44-50 84-44s18 52 58 46 20-70 62-74" fill="none" stroke="${V}" stroke-width="8" stroke-linecap="round" stroke-dasharray="18 12"/>
    <g transform="rotate(-24 240 48)"><path d="M204 44l12-22h44l16 22z" fill="${W}"/><path d="M192 42h96a8 8 0 0 1 8 8v18h-112V50a8 8 0 0 1 8-8z" fill="${C}"/><path d="M220 40l7-13h11v13zM243 40V27h12l9 13z" fill="${D}"/><circle cx="212" cy="68" r="12" fill="${K}"/><circle cx="268" cy="68" r="12" fill="${K}"/><circle cx="212" cy="68" r="5" fill="${W}"/><circle cx="268" cy="68" r="5" fill="${W}"/></g>
    <g stroke="${Y}" stroke-width="6" stroke-linecap="round"><path d="M176 40l-16-10"/><path d="M178 60h-20"/></g>`,
  'in-the-dark': `
    <path d="M16 12h288a12 12 0 0 1 12 12v102a12 12 0 0 1-12 12H16a12 12 0 0 1-12-12V24a12 12 0 0 1 12-12z" fill="${K}"/>
    <path d="M88 76 292 22a10 10 0 0 1 12 10v88a10 10 0 0 1-12 10z" fill="${Y}" opacity=".9"/>
    <path d="M34 62h36l18-10v48L70 90H34a6 6 0 0 1-6-6V68a6 6 0 0 1 6-6z" fill="${V}"/><path d="M80 56l12-6v52l-12-6z" fill="${W}"/>
    <g fill="none" stroke="${D}" stroke-width="9"><circle cx="206" cy="76" r="14"/><path d="M220 76h44v16m-16-16v12"/></g>`
};

export function jamArt(themeId, className = '') {
  const shapes = ART[themeId];
  if (!shapes) return '';
  return `<svg class="jam-art ${className}" viewBox="0 0 320 150" aria-hidden="true" focusable="false">${shapes}</svg>`;
}
