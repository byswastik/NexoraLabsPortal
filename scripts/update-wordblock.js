import fs from 'fs';
let html = fs.readFileSync('games/active/word-block/index.html', 'utf8');

const words = JSON.parse(fs.readFileSync('scripts/wordlist.json', 'utf8'));
const wordsStr = words.join(' ');

// Replace button text 'START SYSTEM' with 'START GAME'
html = html.replace('START SYSTEM', 'START GAME');

// Add shuffle button to score display if not present
if (!html.includes('shuffleBtn')) {
  html = html.replace(
    'BEST: <span id="bestUI">0</span></div>',
    'BEST: <span id="bestUI">0</span> <button id="shuffleBtn" style="margin-left:12px;padding:4px 10px;font-size:13px;border:1px solid #0ff;color:#0ff;background:rgba(0,255,255,0.1);cursor:pointer;border-radius:4px;box-shadow:0 0 5px #0ff;">SHUFFLE</button></div>'
  );
}

// Replace DICTIONARY definition and isValidEnglishOrCyberWord
const oldDictSectionRegex = /const DICTIONARY = new Set\([\s\S]*?function isValidEnglishOrCyberWord\(w\) \{[\s\S]*?\}/;

const newDictSection = `const DICT_RAW = "${wordsStr}";
const DICTIONARY = new Set(DICT_RAW.split(" "));
const DICT_ARRAY = Array.from(DICTIONARY).filter(w => w.length >= 3 && w.length <= 6);

function isValidEnglishOrCyberWord(w) {
    if (!w || w.length < 3) return false;
    return DICTIONARY.has(w.toUpperCase());
}`;

html = html.replace(oldDictSectionRegex, newDictSection);

// Check if shuffleBtn handler and anti-softlock exist
const shuffleCode = `
function searchWordFrom(r, c, prefix, visited) {
    if (prefix.length >= 3 && DICTIONARY.has(prefix)) return true;
    if (prefix.length >= 4) return false;
    const neighbors = [
        {r: r-1, c}, {r: r+1, c}, {r: r, c: c-1}, {r: r, c: c+1},
        {r: r-1, c: c-1}, {r: r-1, c: c+1}, {r: r+1, c: c-1}, {r: r+1, c: c+1}
    ];
    for (let n of neighbors) {
        if (n.r >= 0 && n.r < rows && n.c >= 0 && n.c < cols && grid[n.r][n.c]) {
            if (!visited.some(v => v.r === n.r && v.c === n.c)) {
                if (searchWordFrom(n.r, n.c, prefix + grid[n.r][n.c].char, visited.concat([n]))) {
                    return true;
                }
            }
        }
    }
    return false;
}

function hasAnyValidMoves() {
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (grid[r] && grid[r][c]) {
                if (searchWordFrom(r, c, grid[r][c].char, [{r, c}])) return true;
            }
        }
    }
    return false;
}

function reshuffleBoard() {
    let tiles = [];
    let spots = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (grid[r] && grid[r][c]) {
                tiles.push(grid[r][c].char);
                spots.push({r, c});
            }
        }
    }
    if (tiles.length <= 1) return;
    for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        let tmp = tiles[i]; tiles[i] = tiles[j]; tiles[j] = tmp;
    }
    spots.forEach((pos, idx) => {
        grid[pos.r][pos.c].char = tiles[idx];
    });
    if (window.NexoraSDK && NexoraSDK.juice) {
        NexoraSDK.juice.addTrauma(0.2);
        NexoraSDK.juice.spawnScore(width / 2, height / 2, 'SHUFFLED!', '#00ffff');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const sBtn = document.getElementById('shuffleBtn');
    if (sBtn) {
        sBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (gameState === 'PLAYING') {
                reshuffleBoard();
                playSound('select');
            }
        });
    }
});
`;

if (!html.includes('function searchWordFrom')) {
  html = html.replace('function applyGravity() {', shuffleCode + '\nfunction applyGravity() {');
}

// In applyGravity(), check if no valid moves remain
if (!html.includes('if (!hasAnyValidMoves())')) {
  html = html.replace(
    'if(remaining <= 2) {',
    `if(remaining > 2 && !hasAnyValidMoves()) {
        reshuffleBoard();
    }
    if(remaining <= 2) {`
  );
}

fs.writeFileSync('games/active/word-block/index.html', html);
console.log('word-block updated successfully!');
