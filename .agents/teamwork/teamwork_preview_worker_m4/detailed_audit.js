import fs from 'fs';
import path from 'path';

const gamesDir = 'c:/AntigravityProjects/NexoraLabsPortal/games/active';
const slugs = fs.readdirSync(gamesDir).filter(f => fs.statSync(path.join(gamesDir, f)).isDirectory());

const results = [];

slugs.forEach(slug => {
  const file = path.join(gamesDir, slug, 'index.html');
  const html = fs.readFileSync(file, 'utf-8');

  // Find all AudioContext mentions
  const audioContextLines = [];
  html.split('\n').forEach((line, idx) => {
    if (/AudioContext|audioCtx/i.test(line)) {
      audioContextLines.push(`${idx + 1}: ${line.trim()}`);
    }
  });

  // Find RAF and cancelAnimationFrame
  const rafLines = [];
  html.split('\n').forEach((line, idx) => {
    if (/requestAnimationFrame|cancelAnimationFrame/i.test(line)) {
      rafLines.push(`${idx + 1}: ${line.trim()}`);
    }
  });

  // Find message listener
  const msgLines = [];
  html.split('\n').forEach((line, idx) => {
    if (/addEventListener\(["']message["']/i.test(line) || /NEXORA_/i.test(line)) {
      msgLines.push(`${idx + 1}: ${line.trim()}`);
    }
  });

  results.push({
    slug,
    audioContextLines,
    rafLines,
    msgLines
  });
});

fs.writeFileSync('.agents/teamwork/teamwork_preview_worker_m4/detailed_report.json', JSON.stringify(results, null, 2));
console.log('Saved detailed_report.json for', results.length, 'games');
