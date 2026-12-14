// Offline fallback page script, kept in its own file so a script-src 'self' CSP allows it.
document.getElementById('retry-btn')?.addEventListener('click', () => window.location.reload());

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let actx = null;
function playSfx(freq, type = 'sine', duration = 0.1) {
  try {
    if (!actx) actx = new AudioCtx();
    if (actx.state === 'suspended') actx.resume();
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, actx.currentTime);
    gain.gain.setValueAtTime(0.15, actx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, actx.currentTime + duration);
    osc.connect(gain);
    gain.connect(actx.destination);
    osc.start();
    osc.stop(actx.currentTime + duration);
  } catch (_) {}
}

const canvas = document.getElementById('offline-game');
const ctx = canvas.getContext('2d');

let x = 60, y = 110, vy = 0, gravity = 0.35;
let obstacles = [];
let score = 0, highScore = parseInt(localStorage.getItem('nexora_offline_high') || '0', 10);
let gameOver = false;

function reset() {
  x = 60; y = 110; vy = 0;
  obstacles = [{ x: 380, width: 24, top: 60, bottom: 90 }];
  score = 0;
  gameOver = false;
}

function jump() {
  if (gameOver) {
    reset();
    playSfx(520, 'triangle', 0.1);
    return;
  }
  vy = -5.5;
  playSfx(440, 'sine', 0.08);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    jump();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  jump();
});

reset();

function loop() {
  ctx.fillStyle = '#141821';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!gameOver) {
    vy += gravity;
    y += vy;

    if (y < 0) y = 0;
    if (y > canvas.height - 18) {
      y = canvas.height - 18;
      gameOver = true;
      playSfx(150, 'sawtooth', 0.25);
    }

    obstacles.forEach(p => {
      p.x -= 2.2;
      if (p.x + p.width < 0) {
        p.x = canvas.width;
        p.top = 30 + Math.random() * 70;
        p.bottom = canvas.height - p.top - 75;
        score++;
        if (score > highScore) {
          highScore = score;
          localStorage.setItem('nexora_offline_high', String(highScore));
        }
        playSfx(880, 'sine', 0.05);
      }

      if (x + 16 > p.x && x < p.x + p.width) {
        if (y < p.top || y + 16 > canvas.height - p.bottom) {
          gameOver = true;
          playSfx(140, 'sawtooth', 0.25);
        }
      }
    });
  }

  ctx.fillStyle = '#38bdf8';
  obstacles.forEach(p => {
    ctx.fillRect(p.x, 0, p.width, p.top);
    ctx.fillRect(p.x, canvas.height - p.bottom, p.width, p.bottom);
  });

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x, y, 16, 16);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 14px -apple-system, sans-serif';
  ctx.fillText('Score: ' + score, 16, 26);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Best: ' + highScore, canvas.width - 90, 26);

  if (gameOver) {
    ctx.fillStyle = 'rgba(11, 13, 18, 0.86)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRY AGAIN', canvas.width / 2, canvas.height / 2 - 10);
    ctx.fillStyle = '#60a5fa';
    ctx.font = '600 13px -apple-system, sans-serif';
    ctx.fillText('Tap or Press Space to Replay', canvas.width / 2, canvas.height / 2 + 18);
    ctx.textAlign = 'left';
  }

  requestAnimationFrame(loop);
}
loop();
