/**
 * NexoraPlay shared game screens: one look for the end of a run, the level picker
 * and the start card, across every built-in game.
 *
 * Each game keeps its own title art and its own rules. It hands this module the
 * facts (score, best, stars, level) and what each button does; the module draws
 * the card, plays the star and score animation, handles the keyboard and focus,
 * and gives the focus back to the game when it closes.
 *
 *   NexoraScreens.end({ outcome: 'win', title: 'Level 4 cleared', score: 1820, best: 2400,
 *                       stars: 2, goal: 'level-4', stats: [['Moves', 14]], primary: { label: 'Next level', run },
 *                       secondary: [{ label: 'Replay', run }, { label: 'Levels', run }] });
 *                       (stay: true keeps the card open; what run() returns is written on the button)
 *   NexoraScreens.levels({ title: 'Pick a level', count: 15, unlocked: 6, stars: [3,2,3,1],
 *                          current: 5, pick: (n) => {...}, close: () => {...} });
 *   NexoraScreens.start({ title, line, keys: [['Arrows', 'Move']], play: {label, run}, more: [...] });
 *   NexoraScreens.close();
 *
 * No inline styles: everything is class based (nexora-game-ui.css). The accent
 * colour comes from the game through the --nx-game-accent custom property on <body>.
 */
(function (global) {
  'use strict';
  if (global.NexoraScreens) return;
  const doc = global.document;
  if (!doc) return;

  const reduceMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let root = null;
  let lastFocus = null;
  let keyHandler = null;
  let timers = [];
  let onCloseCb = null;
  let openedAt = 0;

  function el(tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function fmt(n) {
    // Always 1,450: the word list then writes it the player's way (1.450, 1 450)
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function feel() {
    return global.NexoraFeel || null;
  }

  function sfx(kind) {
    const f = feel();
    if (f && typeof f.ui === 'function') {
      try { if (f.ui(kind)) return; } catch (_) { /* fall back to the SDK voice */ }
    }
    try {
      const a = global.NexoraSDK && global.NexoraSDK.audio;
      if (!a || a.isMuted || !a.ctx || typeof a.ctx.createOscillator !== 'function') return;
      const ctx = a.ctx;
      const t = ctx.currentTime;
      const notes = kind === 'star' ? [880, 1320] : kind === 'best' ? [660, 880, 1175] : [520];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, t + i * 0.07);
        g.gain.setValueAtTime(0.0001, t + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.07, t + i * 0.07 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.22);
        o.connect(g);
        g.connect(a.masterGain || ctx.destination);
        o.start(t + i * 0.07);
        o.stop(t + i * 0.07 + 0.25);
      });
    } catch (_) { /* sound is a bonus, never a failure */ }
  }

  function starIcon() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const p = doc.createElementNS(ns, 'path');
    p.setAttribute('d', 'M12 2.6l2.85 5.9 6.5.9-4.72 4.55 1.13 6.45L12 17.3l-5.76 3.1 1.13-6.45L2.65 9.4l6.5-.9z');
    svg.appendChild(p);
    return svg;
  }

  /** The cup for winning it all: a season, a tour, the whole mountain. */
  function cupIcon() {
    const box = el('div', 'nx-cup');
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<svg viewBox="0 0 96 88"><defs><linearGradient id="nx-cup-gold" x1="0" x2="1">'
      + '<stop offset="0" stop-color="#ffe9a3"/><stop offset=".45" stop-color="#ffc93d"/><stop offset="1" stop-color="#d98a12"/></linearGradient></defs>'
      + '<g fill="none" stroke="#e39b1c" stroke-width="6" stroke-linecap="round"><path d="M28 16H15c-3 15 4 26 18 28"/><path d="M68 16h13c3 15-4 26-18 28"/></g>'
      + '<path fill="url(#nx-cup-gold)" d="M26 6h44c1 26-5 43-17 47v12h9c4 0 6 3 6 7H28c0-4 2-7 6-7h9V53C31 49 25 32 26 6z"/>'
      + '<rect x="22" y="72" width="52" height="12" rx="3" fill="#7a3d12"/><path d="M36 13c0 14 2 24 7 30" fill="none" stroke="#fff6d0" stroke-width="4" stroke-linecap="round" opacity=".75"/>'
      + '<path fill="#fff3c4" d="M50 18l3 6.3 6.9.9-5 4.8 1.2 6.9-6.1-3.3-6.1 3.3 1.2-6.9-5-4.8 6.9-.9z"/></svg>';
    return box;
  }

  function mount(kind, label) {
    close(true);
    lastFocus = doc.activeElement;
    openedAt = performance.now();
    root = el('div', 'nx-screen nx-screen--' + kind);
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', label);
    const card = el('div', 'nx-card');
    root.appendChild(el('div', 'nx-scrim'));
    root.appendChild(card);
    (doc.body || doc.documentElement).appendChild(root);
    if (feel()) { try { feel().duck(true); } catch (_) { /* optional */ } }
    // next frame so the entrance transition runs
    global.requestAnimationFrame(() => { if (root) root.classList.add('is-open'); });
    return card;
  }

  function pressFeel() {
    const f = feel();
    if (f && typeof f.tap === 'function') { try { f.tap(); } catch (_) { /* optional */ } }
  }

  /**
   * A finger that was tapping the game when the card arrived is not a press, and neither is a controller's
   * button, whose clicks come from the page. The card stays: some games refuse a restart this early, and a
   * card that had closed for it would leave the player with nothing to press.
   */
  function tooSoon() {
    return performance.now() - openedAt < 300;
  }

  function buttons(card, primary, secondary) {
    const row = el('div', 'nx-actions');
    const all = [];
    if (primary && primary.label) {
      const b = el('button', 'nx-btn nx-btn--primary', primary.label);
      b.type = 'button';
      b.addEventListener('click', () => { if (tooSoon()) return; pressFeel(); close(); primary.run && primary.run(); });
      row.appendChild(b);
      all.push(b);
    }
    (secondary || []).forEach((s) => {
      if (!s || !s.label) return;
      const b = el('button', 'nx-btn', s.label);
      b.type = 'button';
      if (s.key) b.setAttribute('aria-keyshortcuts', s.key);
      b.addEventListener('click', (e) => {
        if (tooSoon()) return;
        pressFeel();
        if (!s.stay) { close(); s.run && s.run(); return; }
        // Copying a link leaves the card open: the button says how it went
        Promise.resolve(s.run && s.run()).then((said) => { if (said) { b.textContent = said; b.classList.add('nx-btn--said'); } }).catch(() => {});
      });
      row.appendChild(b);
      all.push(b);
    });
    card.appendChild(row);
    return all;
  }

  function trapKeys(focusables, onEnter, onEsc) {
    keyHandler = (e) => {
      if (!root) return;
      // A key still held (or hammered) from the game must not press a button the
      // player has not seen yet.
      const press = e.key === 'Enter' || e.key === ' ';
      if (press && (e.repeat || (e.isTrusted && performance.now() - openedAt < 450))) {
        e.preventDefault();
      } else if (e.key === 'Tab' && focusables.length) {
        const i = focusables.indexOf(doc.activeElement);
        const next = e.shiftKey ? (i <= 0 ? focusables.length - 1 : i - 1) : (i + 1) % focusables.length;
        focusables[next].focus();
        e.preventDefault();
      } else if (e.key === 'Escape' && onEsc) {
        e.preventDefault();
        onEsc();
      } else if ((e.key === 'Enter' || e.key === ' ') && onEnter && !focusables.includes(doc.activeElement)) {
        e.preventDefault();
        onEnter();
      }
      e.stopPropagation();
    };
    global.addEventListener('keydown', keyHandler, true);
  }

  /** Opened from a friend's score link: say who is ahead, by the score the game just reported. */
  function rivalLine(card) {
    const sdk = global.NexoraSDK;
    const dare = sdk && sdk.challengeData;
    const target = dare ? Math.floor(Number(dare.targetScore) || 0) : 0;
    if (target <= 0) return;
    const line = el('p', 'nx-rival', '\u00a0');
    card.appendChild(line);
    // Some games report just after they open the card
    later(() => {
      const last = sdk._lastScoreReport;
      if (!last || !(last.score > 0) || performance.now() - last.at > 9000) { line.remove(); return; }
      const name = /^(?:(?:Arcade )?Rival|Arcade Master)?$/.test(dare.challenger || '') ? 'your friend' : String(dare.challenger);
      const won = last.score > target;
      line.textContent = won ? 'You beat ' + name + ', ' + fmt(last.score) + ' to ' + fmt(target) + '.'
        : fmt(target - last.score + 1) + ' more to beat ' + name + '.';
      line.classList.toggle('is-won', won);
    }, 60);
  }

  /** End of a run or a level. */
  function end(opts) {
    const o = opts || {};
    const outcome = o.outcome === 'lose' ? 'lose' : o.outcome === 'win' ? 'win' : 'over';
    const card = mount('end', o.title || 'Run over');
    root.classList.add('nx-outcome-' + outcome);
    onCloseCb = o.onClose || null;
    // Two halves, one under the other; side by side on a phone held sideways
    const head = el('div', 'nx-half');
    const body = el('div', 'nx-half');
    card.appendChild(head);
    card.appendChild(body);

    if (o.cup) head.appendChild(cupIcon());
    if (o.kicker) head.appendChild(el('p', 'nx-kicker', o.kicker));
    head.appendChild(el('h2', 'nx-title', o.title || (outcome === 'win' ? 'Cleared' : 'Game over')));
    if (o.line) head.appendChild(el('p', 'nx-line', o.line));

    const starCount = typeof o.stars === 'number' ? Math.max(0, Math.min(3, Math.round(o.stars))) : null;
    // Star Road: a named goal with stars goes to the portal, which keeps the best per goal.
    if (starCount !== null && typeof o.goal === 'string' && /^[a-z0-9-]{1,24}$/.test(o.goal)) {
      const sdk = global.NexoraSDK;
      if (sdk && typeof sdk.reportStars === 'function') {
        try { sdk.reportStars(o.goal, starCount, o.goalCount); } catch (_) { /* portal is optional */ }
      }
    }
    if (starCount !== null) {
      const row = el('div', 'nx-stars');
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', starCount + ' of 3 stars');
      const stars = [];
      for (let i = 0; i < 3; i++) {
        const s = el('span', 'nx-star' + (i === 1 ? ' nx-star--mid' : ''));
        s.appendChild(starIcon());
        row.appendChild(s);
        stars.push(s);
      }
      head.appendChild(row);
      stars.forEach((s, i) => {
        if (i >= starCount) return;
        if (reduceMotion) { s.classList.add('is-on'); return; }
        later(() => { s.classList.add('is-on'); sfx('star'); }, 380 + i * 260);
      });
    }

    const hasScore = typeof o.score === 'number' && isFinite(o.score);
    let newBest = false;
    if (hasScore) {
      const box = el('div', 'nx-score');
      box.appendChild(el('span', 'nx-score-label', o.scoreLabel || 'Score'));
      const val = el('strong', 'nx-score-value', reduceMotion ? fmt(o.score) : '0');
      box.appendChild(val);
      if (typeof o.best === 'number' && isFinite(o.best)) {
        newBest = o.score > 0 && o.score >= o.best && o.newBest !== false;
        if (newBest) {
          const badge = el('span', 'nx-best-badge', 'New best');
          box.appendChild(badge);
        } else {
          box.appendChild(el('span', 'nx-best', 'Best ' + fmt(o.best)));
        }
      }
      body.appendChild(box);
      if (!reduceMotion && o.score > 0) {
        const t0 = performance.now();
        const dur = Math.min(1100, 400 + Math.log10(o.score + 1) * 180);
        const tick = (now) => {
          if (!root || !val.isConnected) return;
          const k = Math.min(1, (now - t0) / dur);
          val.textContent = fmt(o.score * (1 - Math.pow(1 - k, 3)));
          if (k < 1) global.requestAnimationFrame(tick);
          else if (newBest) { box.classList.add('is-best'); sfx('best'); }
        };
        later(() => global.requestAnimationFrame(tick), starCount ? 300 : 120);
      } else if (newBest) {
        box.classList.add('is-best');
      }
    }

    rivalLine(body);
    if (Array.isArray(o.stats) && o.stats.length) {
      const dl = el('dl', 'nx-stats');
      o.stats.slice(0, 4).forEach(([k, v]) => {
        const d = el('div', 'nx-stat');
        d.appendChild(el('dt', '', k));
        d.appendChild(el('dd', '', v));
        dl.appendChild(d);
      });
      body.appendChild(dl);
    }
    if (o.tip) body.appendChild(el('p', 'nx-tip', o.tip));

    const btns = buttons(body, o.primary, o.secondary);
    trapKeys(btns, () => btns[0] && btns[0].click(), o.escape ? () => { close(); o.escape(); } : null);
    later(() => { if (btns[0]) btns[0].focus({ preventScroll: true }); }, reduceMotion ? 0 : 200);
    if (outcome === 'win' && global.NexoraSDK && typeof global.NexoraSDK.happytime === 'function') {
      try { global.NexoraSDK.happytime(); } catch (_) { /* optional */ }
    }
    return root;
  }

  /** Level picker: numbered tiles, stars under each cleared one, locks past the frontier. */
  function levels(opts) {
    const o = opts || {};
    const count = Math.max(1, o.count | 0);
    const unlocked = Math.max(1, Math.min(count, o.unlocked | 0 || 1));
    const card = mount('levels', o.title || 'Pick a level');
    onCloseCb = o.onClose || null;
    card.appendChild(el('h2', 'nx-title', o.title || 'Pick a level'));
    if (o.line) card.appendChild(el('p', 'nx-line', o.line));
    const grid = el('ol', 'nx-level-grid');
    const tiles = [];
    for (let i = 1; i <= count; i++) {
      const li = el('li');
      const open = i <= unlocked;
      const b = el('button', 'nx-level' + (open ? '' : ' is-locked') + (i === o.current ? ' is-current' : ''));
      b.type = 'button';
      const s = (o.stars && o.stars[i - 1]) | 0;
      b.setAttribute('aria-label', 'Level ' + i + (open ? (s ? ', ' + s + ' of 3 stars' : '') : ', locked'));
      b.appendChild(el('span', 'nx-level-num', open ? i : ''));
      if (!open) b.appendChild(el('span', 'nx-level-lock'));
      if (open) {
        const st = el('span', 'nx-level-stars');
        for (let k = 0; k < 3; k++) {
          const dot = el('span', 'nx-mini-star' + (k < s ? ' is-on' : ''));
          dot.appendChild(starIcon());
          st.appendChild(dot);
        }
        b.appendChild(st);
        b.addEventListener('click', () => { pressFeel(); close(); o.pick && o.pick(i); });
      } else {
        b.disabled = true;
      }
      li.appendChild(b);
      grid.appendChild(li);
      if (open) tiles.push(b);
    }
    card.appendChild(grid);
    const total = (o.stars || []).reduce((a, b) => a + (b | 0), 0);
    card.appendChild(el('p', 'nx-level-total', total + ' of ' + count * 3 + ' stars'));
    const back = buttons(card, null, o.close ? [{ label: o.closeLabel || 'Back', run: o.close }] : []);
    const focusables = tiles.concat(back);
    // Arrow keys move through the grid
    grid.addEventListener('keydown', (e) => {
      const i = tiles.indexOf(doc.activeElement);
      if (i < 0) return;
      const cols = Math.max(1, Math.round(grid.clientWidth / Math.max(1, tiles[0].offsetWidth + 10)));
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      if (!step) return;
      const n = Math.max(0, Math.min(tiles.length - 1, i + step));
      tiles[n].focus();
      e.preventDefault();
    });
    trapKeys(focusables, null, o.close ? () => { close(); o.close(); } : null);
    const start = tiles[Math.min(tiles.length - 1, Math.max(0, (o.current || unlocked) - 1))];
    later(() => {
      if (!start) return;
      start.focus({ preventScroll: true });
      // Long level lists scroll inside the card: bring the current level to the middle
      grid.scrollTop = Math.max(0, start.offsetTop - grid.offsetTop - (grid.clientHeight - start.offsetHeight) / 2);
    }, reduceMotion ? 0 : 160);
    return root;
  }

  /** Start card shown over the game's own title art. */
  function start(opts) {
    const o = opts || {};
    const card = mount('start', o.title || 'Start');
    onCloseCb = o.onClose || null;
    if (o.kicker) card.appendChild(el('p', 'nx-kicker', o.kicker));
    if (o.title) card.appendChild(el('h2', 'nx-title', o.title));
    if (o.line) card.appendChild(el('p', 'nx-line', o.line));
    if (Array.isArray(o.keys) && o.keys.length) {
      const ul = el('ul', 'nx-keys');
      o.keys.slice(0, 4).forEach(([k, v]) => {
        const li = el('li');
        li.appendChild(el('kbd', '', k));
        li.appendChild(el('span', '', v));
        ul.appendChild(li);
      });
      card.appendChild(ul);
    }
    if (typeof o.best === 'number' && o.best > 0) card.appendChild(el('p', 'nx-best', 'Best ' + fmt(o.best)));
    const btns = buttons(card, o.play, o.more);
    trapKeys(btns, () => btns[0] && btns[0].click(), null);
    later(() => { if (btns[0]) btns[0].focus({ preventScroll: true }); }, reduceMotion ? 0 : 160);
    return root;
  }

  function close(silent) {
    clearTimers();
    if (keyHandler) { global.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
    const n = root;
    root = null;
    if (n && feel()) { try { feel().duck(false); } catch (_) { /* optional */ } }
    if (n) {
      n.classList.remove('is-open');
      n.classList.add('is-closing');
      setTimeout(() => n.remove(), reduceMotion ? 0 : 180);
    }
    const cb = onCloseCb;
    onCloseCb = null;
    if (!silent && cb) { try { cb(); } catch (_) { /* game callback */ } }
    if (!silent && lastFocus && typeof lastFocus.focus === 'function' && lastFocus.isConnected) {
      try { lastFocus.focus({ preventScroll: true }); } catch (_) { /* gone */ }
    }
    lastFocus = null;
  }

  /** Stars from a score and two thresholds, for games that rate by score. */
  function starsFor(value, two, three, lowerIsBetter) {
    if (!isFinite(value)) return 0;
    if (lowerIsBetter) return value <= three ? 3 : value <= two ? 2 : 1;
    return value >= three ? 3 : value >= two ? 2 : 1;
  }

  /**
   * Back to the game's own start screen, from a pause menu or an end screen. The game loads again,
   * so every mode, outfit and week can be chosen from a clean start. Saves are untouched.
   */
  let leaving = false;
  function toTitle() {
    if (leaving) return;
    leaving = true;
    try { global.NexoraSDK?.gameplayStop?.(); } catch (_) { /* no SDK outside the portal */ }
    const veil = document.createElement('div');
    veil.className = 'nx-veil';
    document.body.appendChild(veil);
    requestAnimationFrame(() => veil.classList.add('is-on'));
    setTimeout(() => global.location.reload(), reduceMotion ? 0 : 170);
  }

  // Phones: a long press on the play field (a held control) never opens the
  // browser's context menu. Only canvases: menus, links and inputs keep theirs.
  if (global.document && global.document.addEventListener) {
    global.document.addEventListener('contextmenu', (e) => {
      if (e.target && e.target.tagName === 'CANVAS') e.preventDefault();
    });
  }

  global.NexoraScreens = Object.freeze({
    end, levels, start, close, starsFor, toTitle,
    isOpen: () => !!root
  });
})(typeof window !== 'undefined' ? window : globalThis);
