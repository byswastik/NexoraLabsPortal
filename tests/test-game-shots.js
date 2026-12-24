/** Every game page shows four pictures from inside the game: each file is there, a WebP, and light. */
import assert from 'node:assert';
import fs from 'node:fs';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';
import { gameShots } from '../portal/metadata/seo-manager.js';

let bytes = 0;
for (const { id } of GAMES_DATABASE) {
  for (const shot of gameShots(id)) {
    const file = fs.readFileSync(new URL(`../public${shot}`, import.meta.url));
    assert.equal(file.toString('latin1', 8, 12), 'WEBP', `${shot} is not a WebP`);
    assert(file.length < 90_000, `${shot} is ${file.length} bytes`);
    bytes += file.length;
  }
}
console.log(`ok: ${GAMES_DATABASE.length * 4} pictures from inside the games, ${Math.round(bytes / 1024)} KB in all`);
