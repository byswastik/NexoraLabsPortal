import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../portal/metadata/games-db.js');

let content = fs.readFileSync(dbPath, 'utf8');
let updatedCount = 0;

for (const game of GAMES_DATABASE) {
  const targetThumbnail = `/thumbs/${game.id}.webp`;
  const pattern = new RegExp(`("id":\\s*"${game.id}"[\\s\\S]*?"thumbnail":\\s*")[^"]+(")`);
  if (pattern.test(content)) {
    content = content.replace(pattern, `$1${targetThumbnail}$2`);
    updatedCount++;
  }
}

fs.writeFileSync(dbPath, content, 'utf8');
console.log(`Successfully updated ${updatedCount}/${GAMES_DATABASE.length} thumbnails to local WebP.`);
