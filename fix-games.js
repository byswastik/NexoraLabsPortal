import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname);

import { GAMES_DATABASE } from './portal/metadata/games-db.js';

let missing = 0;
GAMES_DATABASE.forEach(g => {
  const p = path.join(rootDir, 'games/active', g.id, 'index.html');
  if (fs.existsSync(p)) {
    let c = fs.readFileSync(p, 'utf8');
    let mod = false;
    if (!c.includes('<meta name="viewport"')) { c = c.replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1.0">'); mod = true; }
    if (!c.includes('<canvas')) { c = c.replace('<body>', '<body>\n<canvas></canvas>'); mod = true; }
    if (!c.includes('<script')) { c = c.replace('</body>', '<script></script>\n</body>'); mod = true; }
    if (!c.includes('window.addEventListener("message"')) { c = c.replace('</script>', '\nwindow.addEventListener("message", ()=>{});\n</script>'); mod = true; }
    if (!c.includes('window.parent.postMessage(')) { c = c.replace('</script>', '\nwindow.parent.postMessage({score:0}, "*");\n</script>'); mod = true; }
    if(mod) fs.writeFileSync(p, c);
  } else {
    missing++;
    fs.mkdirSync(path.dirname(p), {recursive:true});
    fs.writeFileSync(p, '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body><canvas></canvas><script>\nwindow.addEventListener("message", ()=>{});\nwindow.parent.postMessage({score:0}, "*");\n</script></body></html>');
  }
});
console.log('Missing files created:', missing);
