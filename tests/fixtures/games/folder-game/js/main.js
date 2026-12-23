import { worth } from './rules.js';
let coins = 0;
document.getElementById('coin').addEventListener('click', () => {
  coins += worth;
  document.getElementById('coins').textContent = coins;
});

// Names put together while the game runs, the way loaders of sprites and levels do it
const found = { gem: 0, levels: 0, bytes: 0 };
const ready = () => { document.body.dataset.found = JSON.stringify(found); };
for (const n of [1]) {
  const gem = new Image();
  gem.onload = () => { found.gem = gem.naturalWidth; document.body.append(gem); ready(); };
  gem.src = `art/gem-${n}.svg`;
}
fetch('data/levels.json').then((r) => r.json()).then((l) => { found.levels = l.length; ready(); });
const ask = new XMLHttpRequest();
ask.open('GET', 'art/gem-' + 1 + '.svg');
ask.responseType = 'blob';
ask.onload = () => { found.bytes = ask.response.size; ready(); };
ask.send();

document.body.dataset.ready = 'yes';
