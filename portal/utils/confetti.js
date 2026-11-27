/**
 * Nexora Celebratory Confetti & Starburst Engine
 * Ultra-lightweight native HTML5 Canvas particle system for high-score records,
 * level-up milestones, and interactive micro-delights.
 * Zero external dependencies, self-cleaning DOM, 60fps physics simulation.
 */

const CYBER_PALETTE = ['#00f0ff', '#ff0055', '#ffe600', '#00ff88', '#9d00ff', '#ffffff'];

class Particle {
  constructor(x, y, vx, vy, color, shape = 'ribbon') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.shape = shape; // 'ribbon', 'disc', 'star'
    this.size = shape === 'star' ? Math.random() * 4 + 3 : Math.random() * 7 + 4;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.2;
    this.wobble = Math.random() * Math.PI * 2;
    this.wobbleSpeed = Math.random() * 0.12 + 0.05;
    this.gravity = 0.38;
    this.drag = 0.985;
    this.life = 1.0;
    this.decay = Math.random() * 0.012 + 0.008;
    this.opacity = 1.0;
  }

  update() {
    this.vx *= this.drag;
    this.vy *= this.drag;
    this.vy += this.gravity;
    this.x += this.vx;
    this.y += this.vy;

    this.rotation += this.rotationSpeed;
    this.wobble += this.wobbleSpeed;
    this.life -= this.decay;
    this.opacity = Math.max(0, this.life);
  }

  draw(ctx) {
    if (this.opacity <= 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;

    if (this.shape === 'star') {
      // 5-point star
      const spikes = 5;
      const outerRadius = this.size;
      const innerRadius = this.size * 0.45;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * Math.PI) / spikes;
        const sx = Math.cos(angle) * radius;
        const sy = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    } else if (this.shape === 'disc') {
      ctx.beginPath();
      ctx.arc(0, 0, this.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Ribbon with 3D wobble
      const wobbleWidth = this.size * Math.cos(this.wobble);
      ctx.fillRect(-wobbleWidth / 2, -this.size / 2, wobbleWidth, this.size);
    }

    ctx.restore();
  }
}

let activeCanvas = null;
let activeCtx = null;
let animFrameId = null;
let particles = [];

function ensureCanvas() {
  if (activeCanvas && document.body.contains(activeCanvas)) {
    return { canvas: activeCanvas, ctx: activeCtx };
  }

  const canvas = document.createElement('canvas');
  canvas.id = 'nexora-celebration-confetti';
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '999999';

  if (typeof canvas.getContext !== 'function') {
    return null;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  document.body.appendChild(canvas);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);

  if (typeof ctx.scale === 'function') {
    ctx.scale(dpr, dpr);
  }

  activeCanvas = canvas;
  activeCtx = ctx;

  return { canvas, ctx };
}

function handleResize() {
  if (!activeCanvas || !activeCtx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  activeCanvas.width = Math.round(window.innerWidth * dpr);
  activeCanvas.height = Math.round(window.innerHeight * dpr);
  if (typeof activeCtx.scale === 'function') {
    activeCtx.scale(dpr, dpr);
  }
}

function loop() {
  if (!activeCanvas || !activeCtx) return;

  activeCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.update();
    p.draw(activeCtx);

    // Remove dead particles or out of screen
    if (p.life <= 0 || p.y > window.innerHeight + 50) {
      particles.splice(i, 1);
    }
  }

  if (particles.length > 0) {
    animFrameId = requestAnimationFrame(loop);
  } else {
    // Teardown canvas cleanly when done
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (activeCanvas && activeCanvas.parentNode) {
      activeCanvas.parentNode.removeChild(activeCanvas);
    }
    activeCanvas = null;
    activeCtx = null;
    window.removeEventListener('resize', handleResize);
  }
}

/**
 * Fires a celebratory confetti blast across the screen.
 * 
 * @param {Object} [options]
 * @param {number} [options.count=100] - Total particle count
 * @param {{ x: number, y: number }} [options.origin] - Normalized origin {x, y} (0 to 1)
 * @param {string[]} [options.colors] - Palette of hex color strings
 * @param {number} [options.spread=80] - Angle spread
 */
export function fireConfetti(options = {}) {
  const {
    count = 100,
    origin = { x: 0.5, y: 0.4 },
    colors = CYBER_PALETTE,
    spread = 80
  } = options;

  const res = ensureCanvas();
  if (!res) return;
  window.addEventListener('resize', handleResize);

  const startX = origin.x * window.innerWidth;
  const startY = origin.y * window.innerHeight;

  const shapes = ['ribbon', 'ribbon', 'disc', 'star'];

  for (let i = 0; i < count; i++) {
    const angle = ((Math.random() - 0.5) * spread * Math.PI) / 180 - Math.PI / 2;
    const velocity = Math.random() * 14 + 8;
    const vx = Math.cos(angle) * velocity;
    const vy = Math.sin(angle) * velocity;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];

    particles.push(new Particle(startX, startY, vx, vy, color, shape));
  }

  if (!animFrameId) {
    animFrameId = requestAnimationFrame(loop);
  }
}

/**
 * Alias for fireConfetti matching standard API naming.
 */
export function triggerConfetti(options = {}) {
  return fireConfetti(options);
}

/**
 * Emits a radial starburst of sparkling stars and cyber embers from specific screen coordinates.
 * Perfect for favorite bookmarks and button interactions.
 * 
 * @param {number} x - Client X coordinate in pixels
 * @param {number} y - Client Y coordinate in pixels
 * @param {Object} [options]
 * @param {number} [options.count=24] - Particle count
 * @param {string[]} [options.colors] - Palette of hex color strings
 */
export function triggerStarBurst(x, y, options = {}) {
  const {
    count = 24,
    colors = ['#ffe600', '#00f0ff', '#ff0055', '#ffffff']
  } = options;

  const res = ensureCanvas();
  if (!res) return;
  window.addEventListener('resize', handleResize);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * 7 + 3;
    const vx = Math.cos(angle) * velocity;
    const vy = Math.sin(angle) * velocity - 1.5;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const shape = Math.random() > 0.4 ? 'star' : 'disc';

    const p = new Particle(x, y, vx, vy, color, shape);
    p.gravity = 0.22;
    p.decay = Math.random() * 0.025 + 0.02; // Faster burst decay
    particles.push(p);
  }

  if (!animFrameId) {
    animFrameId = requestAnimationFrame(loop);
  }
}

// Global window registration for frictionless invocation across modules
if (typeof window !== 'undefined') {
  window.fireConfetti = fireConfetti;
  window.triggerConfetti = triggerConfetti;
  window.triggerStarBurst = triggerStarBurst;
}
