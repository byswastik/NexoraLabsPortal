import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const dummyList = [];
const singleQuoteList = [];

slugs.forEach(s => {
  const h = fs.readFileSync(path.join(gamesDir, s, 'index.html'), 'utf-8');
  if (h.includes('window.addEventListener("message", ()=>{});') || h.includes('window.addEventListener("message", () => {});')) {
    dummyList.push(s);
  }
  if (h.includes("window.addEventListener('message'")) {
    singleQuoteList.push(s);
  }
});

console.log('Dummy listeners count:', dummyList.length, dummyList);
console.log('Single quote listeners count:', singleQuoteList.length, singleQuoteList);
