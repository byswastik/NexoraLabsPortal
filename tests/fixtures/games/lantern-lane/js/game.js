const params = new URLSearchParams(window.location.search);
const count = Number(params.get('lanterns')) || 5;
const canvas = document.getElementById('lane');
const ctx = canvas.getContext('2d');
const lanterns = Array.from({ length: count }, (_, i) => ({ x: ((i + 0.5) * canvas.width) / count, y: 150 + (i % 2) * 60, lit: false }));
const started = performance.now();
document.body.dataset.count = count;

function draw(t) {
  ctx.fillStyle = '#0d0a1f'; ctx.fillRect(0, 0, 720, 360);
  ctx.fillStyle = '#1c1636'; for (let i = 0; i < 9; i += 1) ctx.fillRect(i * 84, 230 - ((i * 37) % 60), 70, 200);
  ctx.strokeStyle = '#5b4a86'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 90); ctx.quadraticCurveTo(360, 150, 720, 90); ctx.stroke();
  for (const l of lanterns) {
    const sway = Math.sin(t / 700 + l.x) * 4;
    if (l.lit) { const g = ctx.createRadialGradient(l.x + sway, l.y, 4, l.x + sway, l.y, 80); g.addColorStop(0, '#ffcf6bcc'); g.addColorStop(1, '#ffcf6b00'); ctx.fillStyle = g; ctx.fillRect(l.x - 90, l.y - 90, 180, 180); }
    ctx.strokeStyle = '#5b4a86'; ctx.beginPath(); ctx.moveTo(l.x, 110); ctx.lineTo(l.x + sway, l.y - 22); ctx.stroke();
    ctx.fillStyle = l.lit ? '#ffb13d' : '#4a3b6d'; ctx.beginPath(); ctx.ellipse(l.x + sway, l.y, 20, 25, 0, 0, 7); ctx.fill();
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

canvas.addEventListener('click', (e) => {
  const box = canvas.getBoundingClientRect();
  const x = ((e.clientX - box.left) * canvas.width) / box.width;
  const near = lanterns.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  near.lit = true;
  if (lanterns.every((l) => l.lit)) {
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    sessionStorage.setItem('last', `${count} lanterns in ${seconds} s`);
    location.href = `scores.html?lanterns=${count}&time=${seconds}`;
  }
});
