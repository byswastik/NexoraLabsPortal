import { worth } from './rules.js';
let coins = 0;
document.getElementById('coin').addEventListener('click', () => {
  coins += worth;
  document.getElementById('coins').textContent = coins;
});
document.body.dataset.ready = 'yes';
