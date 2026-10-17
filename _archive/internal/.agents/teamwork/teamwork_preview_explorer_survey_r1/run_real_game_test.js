import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { performance } from 'perf_hooks';

const rootDir = 'c:/AntigravityProjects/NexoraLabsPortal';
const gamesDir = path.join(rootDir, 'games', 'active');
const dbPath = path.join(rootDir, 'portal', 'metadata', 'games-db.js');

function extractScripts(htmlContent) {
  const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  const scripts = [];
  let match;
  while ((match = scriptRegex.exec(htmlContent)) !== null) {
    scripts.push(match[1]);
  }
  return scripts;
}

class MockAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = {};
  }
  createOscillator() {
    return {
      type: 'sine',
      frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {}, value: 440 },
      connect: () => {},
      start: () => {},
      stop: () => {}
    };
  }
  createGain() {
    return {
      gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {}, value: 1 },
      connect: () => {}
    };
  }
  createBuffer(channels, length, sampleRate) {
    return {
      getChannelData: () => new Float32Array(length)
    };
  }
  createBufferSource() {
    return {
      buffer: null,
      connect: () => {},
      start: () => {},
      stop: () => {}
    };
  }
  createBiquadFilter() {
    return {
      type: 'lowpass',
      frequency: { value: 1000, setValueAtTime: () => {} },
      connect: () => {}
    };
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}

function createSandbox(slug) {
  const errors = [];
  const logs = [];
  const parentPostMessages = [];
  const eventListeners = new Map();
  const rafCallbacks = new Map();
  let rafCounter = 0;
  const activeIntervals = new Set();
  const activeTimeouts = new Set();
  const createdAudioContexts = [];

  const mockCtx2D = new Proxy({}, {
    get: (target, prop) => {
      if (prop === 'canvas') return null;
      if (typeof prop === 'string' && ['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'globalAlpha', 'shadowBlur', 'shadowColor', 'globalCompositeOperation'].includes(prop)) {
        return target[prop] || '#fff';
      }
      return (...args) => {};
    },
    set: (target, prop, val) => {
      target[prop] = val;
      return true;
    }
  });

  const mockCanvas = {
    width: 800,
    height: 600,
    style: {},
    classList: { add: () => {}, remove: () => {}, toggle: () => {} },
    getContext: (type) => {
      if (type.includes('webgl')) {
        return {
          viewport: () => {},
          clearColor: () => {},
          clear: () => {},
          enable: () => {},
          getExtension: (ext) => ({ loseContext: () => {} })
        };
      }
      return mockCtx2D;
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    addEventListener: (evt, h) => {
      if (!eventListeners.has(evt)) eventListeners.set(evt, []);
      eventListeners.get(evt).push(h);
    },
    removeEventListener: (evt, h) => {},
    toDataURL: () => 'data:image/jpeg;base64,mock'
  };

  const mockDoc = {
    title: slug,
    body: {
      appendChild: () => {},
      style: {},
      classList: { add: () => {}, remove: () => {}, toggle: () => {} }
    },
    getElementById: (id) => {
      if (id === 'canvas' || id === 'game-canvas' || id === 'gameCanvas' || id === 'c') return mockCanvas;
      return {
        id,
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
        innerText: '',
        textContent: '',
        addEventListener: (evt, h) => {}
      };
    },
    querySelector: (sel) => {
      if (sel.includes('canvas')) return mockCanvas;
      return mockDoc.getElementById('div');
    },
    querySelectorAll: () => [],
    createElement: (tag) => {
      if (tag.toLowerCase() === 'canvas') return mockCanvas;
      return mockDoc.getElementById(tag);
    },
    addEventListener: (evt, h) => {
      if (!eventListeners.has(evt)) eventListeners.set(evt, []);
      eventListeners.get(evt).push(h);
    },
    removeEventListener: () => {}
  };

  class TrackedAudioContext extends MockAudioContext {
    constructor() {
      super();
      createdAudioContexts.push(this);
    }
  }

  const mockWin = {
    innerWidth: 800,
    innerHeight: 600,
    document: mockDoc,
    AudioContext: TrackedAudioContext,
    webkitAudioContext: TrackedAudioContext,
    localStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {}
    },
    addEventListener: (evt, h) => {
      if (!eventListeners.has(evt)) eventListeners.set(evt, []);
      eventListeners.get(evt).push(h);
    },
    removeEventListener: (evt, h) => {
      if (eventListeners.has(evt)) {
        const arr = eventListeners.get(evt).filter(fn => fn !== h);
        eventListeners.set(evt, arr);
      }
    },
    dispatchEvent: (evt) => {
      if (eventListeners.has(evt.type)) {
        eventListeners.get(evt.type).forEach(fn => {
          try { fn(evt); } catch (e) { errors.push(`Event ${evt.type} error: ${e.message}`); }
        });
      }
    },
    postMessage: (data) => {
      if (eventListeners.has('message')) {
        eventListeners.get('message').forEach(fn => {
          try { fn({ data }); } catch (e) { errors.push(`message event error: ${e.message}`); }
        });
      }
    },
    parent: {
      postMessage: (msg) => { parentPostMessages.push(msg); }
    },
    requestAnimationFrame: (cb) => {
      const id = ++rafCounter;
      rafCallbacks.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id) => {
      rafCallbacks.delete(id);
    },
    setInterval: (fn, delay) => {
      const id = setInterval(fn, 10000); // slow interval to prevent spam
      activeIntervals.add(id);
      return id;
    },
    clearInterval: (id) => {
      clearInterval(id);
      activeIntervals.delete(id);
    },
    setTimeout: (fn, delay) => {
      const id = setTimeout(fn, delay);
      activeTimeouts.add(id);
      return id;
    },
    clearTimeout: (id) => {
      clearTimeout(id);
      activeTimeouts.delete(id);
    },
    performance: { now: () => performance.now() },
    console: {
      log: (...a) => logs.push(a.join(' ')),
      warn: (...a) => logs.push(a.join(' ')),
      error: (...a) => errors.push(a.join(' '))
    },
    EventTarget: function() {},
    Math, Date, JSON, parseInt, parseFloat, isNaN, isFinite,
    Uint8Array, Float32Array, Array
  };
  mockWin.window = mockWin;
  mockWin.self = mockWin;

  const sandboxContext = vm.createContext(mockWin);

  return {
    context: sandboxContext,
    errors,
    logs,
    parentPostMessages,
    createdAudioContexts,
    rafCallbacks,
    activeIntervals,
    dispatch(evt) { mockWin.dispatchEvent(evt); },
    postToWindow(msg) { mockWin.postMessage(msg); },
    stepFrames(n = 60) {
      let t = 1000;
      for (let f = 0; f < n; f++) {
        t += 16.666;
        const currentCbs = Array.from(rafCallbacks.entries());
        rafCallbacks.clear();
        for (const [id, cb] of currentCbs) {
          try {
            cb(t);
          } catch (e) {
            errors.push(`Frame ${f} RAF error: ${e.message}`);
          }
        }
      }
    },
    destroy() {
      for (const id of activeIntervals) clearInterval(id);
      for (const id of activeTimeouts) clearTimeout(id);
    }
  };
}

async function testAllGamesRealExecution() {
  const { GAMES_DATABASE } = await import('file://' + dbPath.replace(/\\/g, '/'));
  const testResults = [];

  for (const game of GAMES_DATABASE) {
    const slug = game.id;
    const filePath = path.join(gamesDir, slug, 'index.html');
    const html = fs.readFileSync(filePath, 'utf-8');
    const scripts = extractScripts(html);

    const sb = createSandbox(slug);
    let bootError = null;

    // 1. Run all scripts
    for (let i = 0; i < scripts.length; i++) {
      try {
        const script = new vm.Script(scripts[i], { filename: `${slug}_${i}.js` });
        script.runInContext(sb.context);
      } catch (err) {
        bootError = err.message;
        sb.errors.push(`Boot parse/eval error: ${err.message}`);
      }
    }

    // 2. Step 60 frames (simulate 1 second of 60fps gameplay)
    sb.stepFrames(60);

    const postMessagesBeforeDestroy = [...sb.parentPostMessages];
    const audioBeforeDestroy = sb.createdAudioContexts.map(a => a.state);
    const rafBeforeDestroy = sb.rafCallbacks.size;

    // 3. Send NEXORA_DESTROY_GAME
    sb.postToWindow({ type: 'NEXORA_DESTROY_GAME' });

    // 4. Check teardown state
    const audioAfterDestroy = sb.createdAudioContexts.map(a => a.state);
    const unclosedAudio = sb.createdAudioContexts.filter(a => a.state !== 'closed').length;
    
    // Step another 5 frames to see if RAF is still scheduling work
    const rafCountAtDestroy = sb.rafCallbacks.size;
    sb.stepFrames(5);
    const rafRescheduledAfterDestroy = sb.rafCallbacks.size;

    sb.destroy();

    testResults.push({
      slug,
      bootError,
      errorsCount: sb.errors.length,
      errors: sb.errors.slice(0, 3),
      sentSdkReady: postMessagesBeforeDestroy.some(m => m.type === 'NEXORA_SDK_READY'),
      audioCreatedCount: sb.createdAudioContexts.length,
      unclosedAudioCount: unclosedAudio,
      rafAtDestroy: rafCountAtDestroy,
      rafRescheduledAfterDestroy
    });
  }

  fs.writeFileSync(
    path.join(rootDir, '.agents/teamwork/teamwork_preview_explorer_survey_r1/real_execution_results.json'),
    JSON.stringify(testResults, null, 2)
  );

  console.log('Real execution test complete for 50 games.');
}

testAllGamesRealExecution().catch(console.error);
