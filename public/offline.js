// The page shown without a connection, and its little game: a paper plane over a country at night.
// Kept in its own file so a script-src 'self' policy allows it. Nothing here needs the network.
(() => {
  const WORDS = {
    es: ['Sin conexión', 'Haz volar este avión de papel mientras esperas, o abre los juegos ya guardados en este dispositivo.', 'Abrir juegos guardados', 'Reintentar', 'Mantén pulsado para subir, suelta para planear', 'Has llegado a {n} m', 'Toca para volar otra vez', 'Récord {n} m', 'Ya tienes conexión. Termina el vuelo y pulsa Reintentar.'],
    'pt-br': ['Você está offline', 'Voe com este avião de papel enquanto espera, ou abra os jogos já salvos neste aparelho.', 'Abrir jogos salvos', 'Tentar de novo', 'Segure para subir, solte para planar', 'Você chegou a {n} m', 'Toque para voar de novo', 'Recorde {n} m', 'A conexão voltou. Termine o voo e toque em Tentar de novo.'],
    de: ['Du bist offline', 'Lass den Papierflieger fliegen, während du wartest, oder öffne die Spiele, die schon auf diesem Gerät liegen.', 'Gespeicherte Spiele öffnen', 'Erneut versuchen', 'Halten zum Steigen, loslassen zum Gleiten', '{n} m weit gekommen', 'Tippen und noch mal fliegen', 'Rekord {n} m', 'Du bist wieder online. Flieg zu Ende und drück dann Erneut versuchen.'],
    fr: ['Tu es hors ligne', 'Fais voler cet avion en papier en attendant, ou ouvre les jeux déjà enregistrés sur cet appareil.', 'Ouvrir les jeux enregistrés', 'Réessayer', 'Maintiens pour monter, lâche pour planer', 'Tu as fait {n} m', 'Touche pour repartir', 'Record {n} m', 'La connexion est revenue. Finis ton vol, puis appuie sur Réessayer.'],
    tr: ['Çevrimdışısın', 'Beklerken bu kâğıt uçağı uçur ya da bu cihazda kayıtlı oyunları aç.', 'Kayıtlı oyunları aç', 'Yeniden dene', 'Yükselmek için basılı tut, süzülmek için bırak', '{n} m uçtun', 'Yeniden uçmak için dokun', 'Rekor {n} m', 'Bağlantı geri geldi. Uçuşunu bitir, sonra Yeniden dene’ye bas.'],
    ar: ['أنت غير متصل', 'حلّق بهذه الطائرة الورقية ريثما يعود الاتصال، أو افتح الألعاب المحفوظة على هذا الجهاز.', 'فتح الألعاب المحفوظة', 'إعادة المحاولة', 'اضغط مطولًا للارتفاع، واترك للانزلاق', 'وصلت إلى {n} م', 'المس لتطير من جديد', 'أفضل نتيجة {n} م', 'عاد الاتصال. أكمل رحلتك ثم اضغط إعادة المحاولة.'],
    ja: ['オフラインです', '待っている間に紙飛行機を飛ばそう。この端末に保存済みのゲームも開けます。', '保存済みのゲームを開く', 'もう一度試す', '押すと上昇、離すと滑空', '{n} m 飛びました', 'タップでもう一度飛ぶ', '最高 {n} m', 'オンラインに戻りました。飛び終わったら「もう一度試す」を押してください。'],
    hi: ['आप ऑफ़लाइन हैं', 'इंतज़ार करते हुए यह काग़ज़ का जहाज़ उड़ाएँ, या इस डिवाइस पर सेव गेम खोलें।', 'सेव गेम खोलें', 'फिर कोशिश करें', 'ऊपर जाने के लिए दबाए रखें, नीचे आने के लिए छोड़ें', 'आप {n} मीटर उड़े', 'फिर उड़ने के लिए टैप करें', 'सबसे अच्छा {n} मीटर', 'आप फिर ऑनलाइन हैं। उड़ान पूरी होने पर “फिर कोशिश करें” दबाएँ।']
  };
  const KEYS = ['title', 'lead', 'open', 'retry', 'hint', 'over', 'again', 'best', 'back'];
  const T = { over: 'You flew {n} m', again: 'Tap to fly again', best: 'Best {n} m' };
  const $ = (id) => document.getElementById(id);
  const kept = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

  // The language of the address, else the one chosen on the site, else the browser's.
  const known = (code) => {
    const c = String(code || '').toLowerCase();
    return WORDS[c] || c === 'en' ? c : c.startsWith('pt') ? 'pt-br' : WORDS[c.slice(0, 2)] ? c.slice(0, 2) : null;
  };
  const lang = known(location.pathname.split('/')[1]) || known(kept('nexora_locale')) || known(navigator.language) || 'en';
  if (WORDS[lang]) {
    KEYS.forEach((key, i) => { T[key] = WORDS[lang][i]; });
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T[el.dataset.t]; });
    $('stage').setAttribute('aria-label', T.hint);
    document.title = `${T.title} | NexoraPlay`;
  }
  const number = (n) => { try { return n.toLocaleString(lang, { numberingSystem: 'latn' }); } catch { return String(n); } };
  const fill = (text, n) => text.replace('{n}', number(n));

  $('retry-btn').addEventListener('click', () => location.reload());
  addEventListener('online', () => { $('back').hidden = false; });
  addEventListener('offline', () => { $('back').hidden = true; });

  // ── Sound, only after the first press and never when games are muted ──
  let audio = null;
  function tone(from, to, seconds, volume, type = 'sine') {
    if (kept('nexora_game_muted') === 'true') return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = audio.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + seconds + 0.02);
    } catch { /* no sound here */ }
  }

  // ── The flight. One unit is a hundredth of the picture's height, whatever its size. ──
  const canvas = $('offline-game');
  const g = canvas.getContext('2d');
  const GROUND = 90;
  const PLANE_X = 24;
  let W = 178, scale = 4;
  let phase = 'ready', held = false, x = 0, start = 0, y = 46, vy = 0, time = 0, fallen = 0;
  let gates = [], lights = [], trail = [], nextGate = 0, caught = 0;
  let best = Math.max(0, parseInt(kept('nexora_offline_best') || '0', 10) || 0);

  // The same number for the same place, so hills and houses stay where they are.
  const at = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  function begin() {
    phase = 'fly'; start = x; y = 46; vy = -10; caught = 0; fallen = 0;
    gates = []; lights = []; trail = []; nextGate = x + 130;
    $('say').hidden = true;
    show();
  }

  const metres = () => Math.floor((x - start) / 4) + caught * 10;
  function show() {
    $('far').textContent = phase === 'ready' ? '' : fill(T.best.slice(T.best.indexOf('{n}')), metres());
    $('best').textContent = best ? fill(T.best, best) : '';
  }

  function crash() {
    phase = 'down'; fallen = 0;
    tone(320, 70, 0.4, 0.12, 'triangle');
    const n = metres();
    if (n > best) {
      best = n;
      try { localStorage.setItem('nexora_offline_best', String(best)); } catch { /* a full or closed store */ }
    }
    $('said').textContent = fill(T.over, n);
    $('said').hidden = false;
    $('hint').textContent = T.again;
    $('say').hidden = false;
    show();
  }

  function step(dt) {
    time += dt;
    if (phase === 'ready') { y = 44 + Math.sin(time * 1.7) * 3; vy = Math.cos(time * 1.7) * 5; x += 16 * dt; return; }
    if (phase === 'down') { fallen += dt; if (y < GROUND - 1.5) { vy += 120 * dt; y = Math.min(GROUND - 1.5, y + vy * dt); } return; }

    const hard = Math.min(1, (x - start) / 2600);
    x += (40 + 22 * hard) * dt;
    vy += ((held ? -98 : 74) - vy * 1.5) * dt;
    y += vy * dt;
    if (y < 4) { y = 4; vy = Math.max(0, vy); }

    // A radio mast from below, a rain cloud from above, and a gap that gets tighter but never moves
    // further than the plane can climb in between.
    if (x + W > nextGate) {
      const gap = 40 - 12 * hard;
      const last = gates.length ? gates[gates.length - 1].mid : 46;
      const mid = Math.max(24 + gap / 2, Math.min(GROUND - 12 - gap / 2, last + (Math.random() - 0.5) * 52));
      gates.push({ x: nextGate, mid, top: mid - gap / 2, foot: mid + gap / 2, cloud: Math.random() < 0.62 });
      const between = 62 - 10 * hard;
      if (Math.random() < 0.7) lights.push({ x: nextGate + between / 2, y: 26 + Math.random() * 40, got: 0 });
      nextGate += between;
    }
    gates = gates.filter((o) => o.x > x - 40);
    lights = lights.filter((o) => o.x > x - 40);

    const px = x + PLANE_X;
    for (const o of gates) {
      if (Math.abs(o.x - px) < 3.2 && y > o.foot - 1) return crash();
      if (o.cloud && Math.abs(o.x - px) < 10 && y < o.top - 5 + Math.abs(o.x - px) * 0.25) return crash();
    }
    for (const o of lights) {
      if (o.got) o.got += dt;
      else if (Math.hypot(o.x - px, o.y - y) < 6.5) { o.got = dt; caught += 1; tone(660, 990, 0.16, 0.08); }
    }
    if (y > GROUND - 1.5) return crash();
    trail.push({ x: px - 4, y: y + 0.6 });
    if (trail.length > 70) trail.shift();
    show();
  }

  // ── The picture ──
  function hills(speed, base, height, colour, seed, wide) {
    const off = x * speed;
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, 100);
    for (let sx = 0; sx <= W + 2; sx += 2) {
      const u = (sx + off) / wide;
      const i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f);
      g.lineTo(sx, base - height * (at(i + seed) * (1 - s) + at(i + 1 + seed) * s));
    }
    g.lineTo(W + 2, 100);
    g.fill();
  }

  function mast(o, sx) {
    const top = o.foot;
    g.strokeStyle = '#0a0718';
    g.lineCap = 'round';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(sx - 3.4, 100); g.lineTo(sx - 0.6, top + 2);
    g.moveTo(sx + 3.4, 100); g.lineTo(sx + 0.6, top + 2);
    g.moveTo(sx, top + 3); g.lineTo(sx, top);
    g.stroke();
    g.lineWidth = 0.5;
    g.beginPath();
    for (let yy = top + 5, side = 1; yy < 98; yy += 6, side = -side) {
      const a = 0.6 + (yy - top - 2) / (98 - top) * 2.8, b = 0.6 + (yy + 4 - top) / (98 - top) * 2.8;
      g.moveTo(sx - a * side, yy); g.lineTo(sx + b * side, yy + 6);
    }
    g.stroke();
    const lit = 0.45 + 0.55 * Math.max(0, Math.sin(time * 3 + o.x));
    g.globalAlpha = lit * 0.35;
    g.fillStyle = '#ff5d6c';
    g.beginPath(); g.arc(sx, top - 0.4, 3.6, 0, 7); g.fill();
    g.globalAlpha = 1;
    g.fillStyle = lit > 0.6 ? '#ff8a94' : '#a83446';
    g.beginPath(); g.arc(sx, top - 0.4, 1.1, 0, 7); g.fill();
  }

  function cloud(o, sx) {
    const base = o.top - 5;
    g.strokeStyle = 'rgba(176, 190, 255, 0.34)';
    g.lineWidth = 0.35;
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const rx = sx - 8 + i * 2, fall = (time * 26 + at(i + o.x) * 20) % 13;
      g.moveTo(rx - fall * 0.12, base + fall * 0.7); g.lineTo(rx - 0.3 - fall * 0.12, base + 1.8 + fall * 0.7);
    }
    g.stroke();
    const puff = (fill, dy) => {
      g.fillStyle = fill;
      g.beginPath();
      for (const [dx, up, r] of [[-8, 1, 4.4], [-3, 4.4, 6], [3.6, 3.8, 5.6], [8.4, 1.2, 4]]) { g.moveTo(sx + dx + r, base - up + dy); g.arc(sx + dx, base - up + dy, r, 0, 7); }
      g.rect(sx - 9, base - 4 + dy, 18, 5.6);
      g.fill();
    };
    puff('#2c2553', 0.9);
    puff('#514683', -0.6);
  }

  function plane(sx, sy, tilt) {
    g.save();
    g.translate(sx, sy);
    g.rotate(tilt);
    g.scale(1.15, 1.15);
    const face = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
    face('#b9b2e6', 6, -0.4, -5.4, -4.4, -3.4, -0.4);
    face('#ffffff', 6, -0.4, -6.4, -1.4, -2.6, 0.8);
    face('#8f86c9', 6, -0.4, -2.6, 0.8, -3.6, 3.2);
    face('#dcd7fa', 6, -0.4, -3.4, -0.2, -2.6, 0.8);
    g.restore();
  }

  function draw() {
    g.setTransform(scale, 0, 0, scale, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, 92);
    sky.addColorStop(0, '#120d2e'); sky.addColorStop(0.55, '#372a72'); sky.addColorStop(1, '#a45c8f');
    g.fillStyle = sky;
    g.fillRect(0, 0, W + 1, 100);

    g.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.25 + 0.6 * at(i + 300) * (0.7 + 0.3 * Math.sin(time * 1.4 + i));
      const r = 0.14 + at(i + 200) * 0.24;
      g.beginPath(); g.arc(((at(i) * 260 - x * 0.012) % 260 + 260) % 260, at(i + 100) * 52, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    const mx = W * 0.78, my = 23;
    const halo = g.createRadialGradient(mx, my, 5, mx, my, 34);
    halo.addColorStop(0, 'rgba(255, 236, 200, 0.34)'); halo.addColorStop(1, 'rgba(255, 236, 200, 0)');
    g.fillStyle = halo; g.fillRect(mx - 34, my - 34, 68, 68);
    g.fillStyle = '#fff1d2'; g.beginPath(); g.arc(mx, my, 8.4, 0, 7); g.fill();
    g.fillStyle = 'rgba(214, 180, 150, 0.35)';
    for (const [dx, dy, r] of [[-2.6, -2, 1.7], [2.4, 1.6, 2.3], [-1.6, 3.6, 1.1]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, 7); g.fill(); }

    hills(0.08, 84, 26, '#5b3f86', 5, 46);
    hills(0.2, 90, 22, '#3b2a68', 40, 34);
    // Villages asleep between the hills, a few windows still lit
    const far = x * 0.42;
    for (let i = Math.floor(far / 9) - 1; i * 9 - far < W + 9; i++) {
      if (at(i + 700) < 0.42) continue;
      const hx = i * 9 - far, wide = 4 + at(i) * 3, high = 3.4 + at(i + 50) * 3.4, by = 91;
      g.fillStyle = '#1d1440';
      g.fillRect(hx, by - high, wide, high + 6);
      g.beginPath(); g.moveTo(hx - 0.7, by - high); g.lineTo(hx + wide / 2, by - high - 2.6); g.lineTo(hx + wide + 0.7, by - high); g.fill();
      if (at(i + 900) > 0.35) { g.fillStyle = '#ffcf70'; g.fillRect(hx + wide * 0.28, by - high + 1.3, 1.1, 1.4); }
      if (at(i + 950) > 0.6) { g.fillStyle = '#ffb457'; g.fillRect(hx + wide * 0.62, by - high + 1.3, 1.1, 1.4); }
    }
    hills(0.62, 95, 7, '#150e30', 90, 22);

    for (const o of gates) { const sx = o.x - x; mast(o, sx); if (o.cloud) cloud(o, sx); }
    for (const o of lights) {
      const sx = o.x - x, gone = Math.min(1, o.got * 3);
      if (gone >= 1) continue;
      g.globalAlpha = 1 - gone;
      const bob = Math.sin(time * 2.6 + o.x) * 1.1;
      g.fillStyle = 'rgba(255, 205, 92, 0.22)'; g.beginPath(); g.arc(sx, o.y + bob, 4.6 + gone * 6, 0, 7); g.fill();
      g.fillStyle = '#ffd766';
      for (let i = 0; i < 3; i++) { const h = 1.5 + i * 1.3; g.fillRect(sx - 2.5 + i * 1.9, o.y + bob + 1.9 - h, 1.25, h); }
      g.globalAlpha = 1;
    }
    g.fillStyle = '#0b0720';
    g.fillRect(0, 97, W + 1, 3);

    g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    g.lineWidth = 0.4;
    g.setLineDash([1.6, 1.8]);
    g.beginPath();
    trail.forEach((p, i) => (i ? g.lineTo(p.x - x, p.y) : g.moveTo(p.x - x, p.y)));
    g.stroke();
    g.setLineDash([]);
    plane(PLANE_X, y, phase === 'down' ? Math.min(1.1, 0.4 + fallen * 2) : Math.max(-0.5, Math.min(0.6, vy / 70)));
  }

  // ── Size, keys, clock ──
  function fit() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(box.width * sharp);
    canvas.height = Math.round(box.height * sharp);
    scale = canvas.height / 100;
    W = canvas.width / scale;
    draw();
  }

  function press() {
    if (phase === 'ready') begin();
    else if (phase === 'down') { if (fallen > 0.45) begin(); else return; }
    held = true;
  }
  const letGo = () => { held = false; };
  const stage = $('stage');
  stage.addEventListener('pointerdown', (e) => { e.preventDefault(); stage.focus({ preventScroll: true }); press(); });
  addEventListener('pointerup', letGo);
  addEventListener('pointercancel', letGo);
  addEventListener('blur', letGo);
  const LIFT = ['Space', 'ArrowUp', 'KeyW', 'Enter'];
  addEventListener('keydown', (e) => {
    if (!LIFT.includes(e.code) || /^(A|BUTTON)$/.test(document.activeElement?.tagName || '')) return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  addEventListener('keyup', (e) => { if (LIFT.includes(e.code)) letGo(); });

  let last = 0, owed = 0;
  function frame(now) {
    owed += Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    while (owed >= 1 / 120) { step(1 / 120); owed -= 1 / 120; }
    draw();
    requestAnimationFrame(frame);
  }
  addEventListener('resize', fit);
  show();
  fit();
  requestAnimationFrame(frame);
})();
