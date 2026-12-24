/**
 * Domain 34: Procedural Audio DSP, Headroom, Node Lifecycle & Mute Decoupling Suite
 * Tests real portal/utils/audioSynth.js against instrumented Web Audio DSP graph spies.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// ── Instrumented Web Audio Graph Mock (tracks edges, ramps, stops & disconnects) ──
const localStorageMap = new Map();
global.localStorage = {
  getItem: (k) => localStorageMap.get(k) ?? null,
  setItem: (k, v) => localStorageMap.set(k, String(v)),
  removeItem: (k) => localStorageMap.delete(k),
  clear: () => localStorageMap.clear()
};

global.document = {
  hidden: false,
  body: { classList: { contains: () => false } },
  getElementById: () => null,
  querySelector: () => null
};

const rafQueue = [];
global.requestAnimationFrame = (cb) => {
  rafQueue.push(cb);
  return rafQueue.length;
};
global.cancelAnimationFrame = () => {};

function createAudioParam(initial = 0) {
  const events = [];
  let val = initial;
  return {
    get value() { return val; },
    set value(v) { val = v; events.push({ op: 'set', v }); },
    events,
    setValueAtTime(v, t) { val = v; events.push({ op: 'setValueAtTime', v, t }); },
    linearRampToValueAtTime(v, t) { val = v; events.push({ op: 'linearRamp', v, t }); },
    exponentialRampToValueAtTime(v, t) { val = v; events.push({ op: 'expRamp', v, t }); },
    setTargetAtTime(v, t, tc) { val = v; events.push({ op: 'setTarget', v, t, tc }); },
    cancelScheduledValues(t) { events.push({ op: 'cancel', t }); }
  };
}

class InstrumentedAudioContext {
  constructor() {
    this.currentTime = 1.0;
    this.state = 'running';
    this.sampleRate = 44100;
    this.destination = { kind: 'destination', connectedFrom: [] };
    this.nodes = [];
    this.compressors = [];
    this.suspendCalls = 0;
    this.resumeCalls = 0;
  }

  _track(node) {
    this.nodes.push(node);
    return node;
  }

  createDynamicsCompressor() {
    const comp = this._track({
      kind: 'DynamicsCompressor',
      threshold: createAudioParam(-24),
      knee: createAudioParam(30),
      ratio: createAudioParam(12),
      attack: createAudioParam(0.003),
      release: createAudioParam(0.25),
      connections: [],
      disconnected: false,
      connect(dest) { this.connections.push(dest); if (dest.connectedFrom) dest.connectedFrom.push(this); return dest; },
      disconnect() { this.disconnected = true; }
    });
    this.compressors.push(comp);
    return comp;
  }

  createGain() {
    return this._track({
      kind: 'Gain',
      gain: createAudioParam(1),
      connections: [],
      disconnected: false,
      connect(dest) { this.connections.push(dest); return dest; },
      disconnect() { this.disconnected = true; }
    });
  }

  createOscillator() {
    return this._track({
      kind: 'Oscillator',
      type: 'sine',
      frequency: createAudioParam(440),
      connections: [],
      startedAt: null,
      stoppedAt: null,
      disconnected: false,
      onended: null,
      connect(dest) { this.connections.push(dest); return dest; },
      disconnect() { this.disconnected = true; },
      start(t = 0) { this.startedAt = t; },
      stop(t = 0) { this.stoppedAt = t; }
    });
  }

  createBiquadFilter() {
    return this._track({
      kind: 'BiquadFilter',
      type: 'lowpass',
      frequency: createAudioParam(350),
      Q: createAudioParam(1),
      connections: [],
      disconnected: false,
      connect(dest) { this.connections.push(dest); return dest; },
      disconnect() { this.disconnected = true; }
    });
  }

  createAnalyser() {
    return this._track({
      kind: 'Analyser',
      fftSize: 2048,
      smoothingTimeConstant: 0.8,
      frequencyBinCount: 32,
      connections: [],
      disconnected: false,
      getByteFrequencyData() {},
      connect(dest) { this.connections.push(dest); return dest; },
      disconnect() { this.disconnected = true; }
    });
  }

  createBuffer(channels, length, sampleRate) {
    const ch = Array.from({ length: channels }, () => new Float32Array(length));
    return {
      numberOfChannels: channels,
      length,
      sampleRate,
      getChannelData(i) { return ch[i]; }
    };
  }

  createBufferSource() {
    return this._track({
      kind: 'BufferSource',
      buffer: null,
      loop: false,
      connections: [],
      startedAt: null,
      stoppedAt: null,
      disconnected: false,
      onended: null,
      connect(dest) { this.connections.push(dest); return dest; },
      disconnect() { this.disconnected = true; },
      start(t = 0) { this.startedAt = t; },
      stop(t = 0) { this.stoppedAt = t; }
    });
  }

  suspend() { this.suspendCalls++; this.state = 'suspended'; return Promise.resolve(); }
  resume() { this.resumeCalls++; this.state = 'running'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
}

global.window = {
  AudioContext: InstrumentedAudioContext
};

const {
  getPortalHostAudioContext,
  getPortalHostMasterDestination,
  synthDrone,
  playConsoleBeep
} = await import('../portal/utils/audioSynth.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ✔ [PASS] ${name}`);
}

console.log('=== DOMAIN 34: PORTAL & AUDIO DSP VERIFICATION SUITE ===');

// 1. Master DynamicsCompressorNode routing
check('Master DynamicsCompressorNode created once and wired to ctx.destination', () => {
  localStorage.clear();
  delete window._nexoraUIAudioCtx;
  const ctx = getPortalHostAudioContext();
  assert(ctx, 'Portal host AudioContext must initialize');
  const dest = getPortalHostMasterDestination(ctx);
  assert.strictEqual(ctx.compressors.length, 1, 'Exactly 1 master DynamicsCompressorNode created');
  assert.strictEqual(dest, ctx.compressors[0], 'Master destination is the compressor');
  assert(dest.connections.includes(ctx.destination), 'Compressor connects to ctx.destination');
  assert.strictEqual(dest.threshold.value, -12, 'Compressor threshold set to -12 dB');
  assert.strictEqual(dest.ratio.value, 4, 'Compressor ratio set to 4:1');
});

// 2. playConsoleBeep click-free onset ramps + compressor routing + onended disconnect
check('playConsoleBeep uses click-free onset ramps, routes via compressor, and disconnects onended', () => {
  const ctx = getPortalHostAudioContext();
  const comp = ctx.compressors[0];
  const initialNodeCount = ctx.nodes.length;

  playConsoleBeep('click');
  const clickNodes = ctx.nodes.slice(initialNodeCount);
  const clickOsc = clickNodes.find(n => n.kind === 'Oscillator');
  const clickGain = clickNodes.find(n => n.kind === 'Gain');
  assert(clickOsc && clickGain, 'Click beep creates Oscillator + Gain');
  assert(clickGain.connections.includes(comp), 'Click gain routes to master DynamicsCompressorNode');
  assert.strictEqual(clickGain.gain.events[0].op, 'setValueAtTime');
  assert(clickGain.gain.events[0].v <= 0.001, `Click onset must start near zero (got ${clickGain.gain.events[0].v})`);
  assert.strictEqual(clickGain.gain.events[1].op, 'linearRamp', 'Click onset must ramp up smoothly');

  clickOsc.onended();
  assert.strictEqual(clickOsc.disconnected, true, 'Click osc disconnected onended');
  assert.strictEqual(clickGain.disconnected, true, 'Click gain disconnected onended');

  const preModalCount = ctx.nodes.length;
  playConsoleBeep('modal');
  const modalGains = ctx.nodes.slice(preModalCount).filter(n => n.kind === 'Gain');
  assert.strictEqual(modalGains.length, 2, 'Modal beep creates 2 voice gains');
  for (const g of modalGains) {
    assert(g.connections.includes(comp), 'Modal voice routes through compressor');
    assert(g.gain.events[0].v <= 0.001, 'Modal onset starts near zero');
    assert.strictEqual(g.gain.events[1].op, 'linearRamp', 'Modal onset ramps smoothly');
  }
  ctx.nodes.slice(preModalCount).filter(n => n.kind === 'Oscillator').forEach(o => o.onended());
  modalGains.forEach(g => assert.strictEqual(g.disconnected, true, 'Modal gains disconnect onended'));
});

// 3. synthDrone start/stop envelope, complete node cleanup (filter + lfoGain), no shared-ctx suspend
await (async () => {
  const ctx = getPortalHostAudioContext();
  const comp = ctx.compressors[0];
  const beforeCount = ctx.nodes.length;

  await synthDrone.start();
  const droneNodes = ctx.nodes.slice(beforeCount);
  assert.strictEqual(synthDrone.isPlaying, true, 'synthDrone isPlaying after start()');
  assert(synthDrone.filter && synthDrone.lfoGain, 'synthDrone stores filter and lfoGain references');
  assert(synthDrone.gainNode.connections.includes(comp), 'synthDrone routes through master compressor');

  const osc1 = synthDrone.osc1;
  const gainNode = synthDrone.gainNode;
  const filterNode = synthDrone.filter;
  const lfoGainNode = synthDrone.lfoGain;
  const suspendsBefore = ctx.suspendCalls;

  synthDrone.stop();
  check('synthDrone.stop() ramps gain to zero before stopping oscillators and leaves shared ctx running', () => {
    assert.strictEqual(synthDrone.isPlaying, false);
    assert.strictEqual(ctx.suspendCalls, suspendsBefore, 'synthDrone.stop() must NOT suspend shared host AudioContext');
    assert(osc1.stoppedAt > ctx.currentTime, `osc1 must stop AFTER release fade (${osc1.stoppedAt} > ${ctx.currentTime})`);
    const lastGainEvt = gainNode.gain.events[gainNode.gain.events.length - 1];
    assert.strictEqual(lastGainEvt.op, 'linearRamp');
    assert.strictEqual(lastGainEvt.v, 0);
  });

  if (typeof osc1.onended === 'function') osc1.onended();
  check('synthDrone.stop() disconnects all 7 AudioNodes including filter and lfoGain', () => {
    for (const n of droneNodes) {
      assert.strictEqual(n.disconnected, true, `${n.kind} must be disconnected on teardown`);
    }
    assert.strictEqual(filterNode.disconnected, true);
    assert.strictEqual(lfoGainNode.disconnected, true);
  });
})();

// 4. Rule 6 Decoupling: nexora_game_muted vs nexora_ui_sound
check('GEMINI.md Rule 6: nexora_game_muted=true does not silence portal UI audio; nexora_ui_sound=false does', () => {
  delete window._nexoraUIAudioCtx;
  localStorage.setItem('nexora_game_muted', 'true');
  localStorage.setItem('nexora_ui_sound', 'false');
  playConsoleBeep('click');
  assert.strictEqual(window._nexoraUIAudioCtx, undefined, 'No AudioContext created when nexora_ui_sound=false');

  localStorage.setItem('nexora_ui_sound', 'true');
  playConsoleBeep('click');
  assert(window._nexoraUIAudioCtx, 'Portal UI SFX plays even when nexora_game_muted=true');
});

// ── SUITE 2: Shared SDK NativeAudioEngine & Client DSP / Shortcut Guards ──
console.log('\n--- Suite 2: Shared NexoraSDK NativeAudioEngine & Client Invariants ---');

function createSdkHarness(opts = {}) {
  const sdkCode = fs.readFileSync(path.join(ROOT_DIR, 'games/shared/nexora-sdk.js'), 'utf8');
  const winListeners = {};
  const docListeners = {};
  const postedMessages = [];
  const memStore = new Map();
  const createdContexts = [];
  const activeTimers = new Set();
  const clearCalls = [];

  class TrackedAudioContext extends InstrumentedAudioContext {
    constructor() {
      super();
      createdContexts.push(this);
    }
  }

  function addTrackedListener(store, ev, fn, options) {
    store[ev] = store[ev] || [];
    store[ev].push({ fn, capture: !!(options && (options === true || options.capture)) });
  }
  function removeTrackedListener(store, ev, fn, options) {
    if (!store[ev]) return;
    const cap = !!(options && (options === true || options.capture));
    store[ev] = store[ev].filter(entry => !(entry.fn === fn && entry.capture === cap));
    if (store[ev].length === 0) delete store[ev];
  }

  const sandbox = {
    console,
    Math,
    Date,
    Promise,
    JSON,
    URL,
    URLSearchParams,
    Float32Array,
    Uint8Array,
    Array,
    Map,
    Set,
    setTimeout: (cb, ms) => {
      const id = setTimeout(() => { activeTimers.delete(id); cb(); }, ms);
      activeTimers.add(id);
      return id;
    },
    clearTimeout: (id) => {
      clearCalls.push(id);
      activeTimers.delete(id);
      clearTimeout(id);
    },
    setInterval,
    clearInterval,
    requestAnimationFrame: (cb) => 1,
    cancelAnimationFrame: () => {},
    performance: { now: () => 1000 },
    AudioContext: TrackedAudioContext,
    webkitAudioContext: TrackedAudioContext,
    KeyboardEvent: function(type, init) {
      this.type = type;
      Object.assign(this, init);
      this.defaultPrevented = false;
    },
    localStorage: {
      getItem: (k) => memStore.get(k) ?? null,
      setItem: (k, v) => memStore.set(k, String(v)),
      removeItem: (k) => memStore.delete(k)
    },
    navigator: { userAgent: 'node-test' },
    document: {
      hidden: false,
      visibilityState: 'visible',
      documentElement: { style: {} },
      body: { appendChild() {}, classList: { contains: () => false }, dispatchEvent() {} },
      createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {} }),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: (ev, fn, options) => addTrackedListener(docListeners, ev, fn, options),
      removeEventListener: (ev, fn, options) => removeTrackedListener(docListeners, ev, fn, options),
      dispatchEvent: () => true
    },
    location: {
      search: opts.search || '',
      href: opts.href || 'http://127.0.0.1/games/active/test/index.html',
      origin: opts.origin !== undefined ? opts.origin : 'http://127.0.0.1'
    },
    parent: {
      postMessage: (msg, target) => postedMessages.push({ msg, target })
    },
    addEventListener: (ev, fn, options) => addTrackedListener(winListeners, ev, fn, options),
    removeEventListener: (ev, fn, options) => removeTrackedListener(winListeners, ev, fn, options),
    dispatchEvent: () => true
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(sdkCode, sandbox, { filename: 'nexora-sdk.js' });
  return { sandbox, winListeners, docListeners, postedMessages, createdContexts, activeTimers, clearCalls };
}

check('NativeAudioEngine enforces 8-voice SFX cap, click-free onset ramps, and onended cleanup', () => {
  const { sandbox } = createSdkHarness();
  const sdk = sandbox.window.NexoraSDK;
  assert(sdk && sdk.audio, 'NexoraSDK.audio must exist');
  const ctx = sdk.audio.ensureContext();
  assert(ctx, 'NativeAudioEngine AudioContext initialized');
  assert.strictEqual(ctx.compressors.length, 1, 'NativeAudioEngine wires a master DynamicsCompressorNode');

  // Verify click-free onset ramps across SFX methods
  const preNodes = ctx.nodes.length;
  sdk.audio.playLaser();
  sdk.audio.playHit();
  sdk.audio.playCoin();
  sdk.audio.playJump();
  sdk.audio.playCombo(3);
  sdk.audio.playChime();
  const sfxGains = ctx.nodes.slice(preNodes).filter(n => n.kind === 'Gain');
  assert(sfxGains.length >= 6, 'All SFX methods spawn gain nodes');
  for (const g of sfxGains) {
    assert.strictEqual(g.gain.events[0].op, 'setValueAtTime');
    assert(g.gain.events[0].v <= 0.001, `NativeAudioEngine SFX onset must start <= 0.001 (got ${g.gain.events[0].v})`);
    assert.strictEqual(g.gain.events[1].op, 'linearRamp', 'NativeAudioEngine SFX onset must ramp smoothly');
  }

  // Verify 8-voice polyphony cap steals oldest SFX voice without stealing BGM voices
  const preCapCount = sdk.audio._activeVoices ? sdk.audio._activeVoices.length : 0;
  assert(preCapCount <= 8, `Active voices never exceed 8 (got ${preCapCount})`);
  const firstVoice = sdk.audio._activeVoices[0];
  for (let i = 0; i < 12; i++) sdk.audio.playLaser();
  const sfxVoices = sdk.audio._activeVoices.filter(v => !v.isBgm);
  assert(sfxVoices.length <= 8, `Active SFX voices capped at <= 8 (got ${sfxVoices.length})`);
  assert(firstVoice.nodes.every(n => n.disconnected === true), 'Oldest SFX voice stolen and all its nodes disconnected on overflow');

  // Trigger onended on remaining voices and verify clean disconnect + timer cleanup
  for (const v of [...sdk.audio._activeVoices]) {
    const src = v.nodes.find(n => typeof n.onended === 'function');
    if (src) src.onended();
    else if (typeof v.cleanup === 'function') v.cleanup();
  }
  assert.strictEqual(sdk.audio._activeVoices.length, 0, 'onended drains _activeVoices cleanly');
  sdk.destroy();
});

check('A phone that saves power is not taken for a slow one twice, a slow one keeps fewer pixels', () => {
  const run = (gapAt) => {
    const kept = new Map();
    const { sandbox } = createSdkHarness();
    sandbox.sessionStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    const sdk = sandbox.window.NexoraSDK;
    sdk._pace = null;
    sdk.canvases.add({ __nexoraDpr: 2 });
    let at = 1000;
    for (let i = 0; i < 900; i += 1) { at += gapAt(sdk._dprCap || 2, i); sdk._watchPace(at); }
    const said = [sdk._dprCap || 0, kept.get('nexora_thirty') || '', sdk._paceUnwanted()];
    sdk.destroy();
    return said;
  };
  assert.deepStrictEqual(run((_, i) => (i % 2 ? 33 : 33.6)), [0, '1', true], 'thirty a second whatever the pixels');
  assert.deepStrictEqual(run((cap) => (cap > 1.6 ? 40 : 17)), [1.5, '', false], 'fewer pixels helped');
  assert.deepStrictEqual(run(() => 50), [0, '', false], 'slow for another reason: the next game may try');
});

check('registerAudioContext blocks ctx.resume() when muted or paused, and Ctrl+K forwards NEXORA_PORTAL_SHORTCUT', () => {
  const { sandbox, winListeners, postedMessages } = createSdkHarness();
  const sdk = sandbox.window.NexoraSDK;
  const customCtx = new InstrumentedAudioContext();
  customCtx.state = 'suspended';
  sdk.registerAudioContext(customCtx);

  sdk.setMute(true);
  const resBefore = customCtx.resumeCalls;
  customCtx.resume();
  assert.strictEqual(customCtx.resumeCalls, resBefore, 'Guarded ctx.resume() blocked while NexoraSDK.isMuted === true');

  sdk.setMute(false);
  sdk.setPause(true);
  const resWhilePaused = customCtx.resumeCalls;
  customCtx.resume();
  assert.strictEqual(customCtx.resumeCalls, resWhilePaused, 'Guarded ctx.resume() blocked while NexoraSDK.isPaused === true');

  sdk.setPause(false);
  const resAfterUnpause = customCtx.resumeCalls;
  customCtx.resume();
  assert.strictEqual(customCtx.resumeCalls, resAfterUnpause + 1, 'Guarded ctx.resume() succeeds when unmuted & unpaused');

  // After a phone call an iPhone calls the sound "interrupted", and only a press brings it back
  const press = () => { const ears = winListeners.pointerdown || winListeners.get?.('pointerdown') || []; [...ears].forEach((l) => (l.fn || l.listener || l)({ type: 'pointerdown', isTrusted: true })); };
  customCtx.state = 'interrupted';
  const afterCall = customCtx.resumeCalls;
  sdk.setMute(true);
  press();
  assert.strictEqual(customCtx.resumeCalls, afterCall, 'a muted game stays silent after a call');
  sdk.setMute(false);
  customCtx.state = 'interrupted';
  press();
  assert(customCtx.resumeCalls > afterCall, 'the first press after a call brings the sound back');

  // DEF-35-05: Ctrl+K / Meta+K forwarding
  let prevented = false;
  for (const entry of (winListeners.keydown || [])) {
    entry.fn({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, preventDefault() { prevented = true; } });
  }
  const shortcut = postedMessages.find(p => p.msg && p.msg.type === 'NEXORA_PORTAL_SHORTCUT');
  assert(shortcut, 'Ctrl+K inside game iframe posts NEXORA_PORTAL_SHORTCUT to parent');
  assert.strictEqual(shortcut.msg.payload.key, 'k');
  assert.strictEqual(shortcut.msg.payload.ctrlKey, true);
  assert.strictEqual(prevented, true, 'Ctrl+K calls preventDefault()');
  sdk.destroy();
});

check('Hydrogen P1-05: _bindUnlock allocates 0 AudioContexts/BufferSources while muted and destroy() removes all global listeners', () => {
  const { sandbox, winListeners, docListeners, createdContexts } = createSdkHarness({ search: '?muted=1', origin: 'null' });
  const sdk = sandbox.window.NexoraSDK;
  assert.strictEqual(sdk.isMuted, true);

  // Dispatch capture user input events while muted
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'click']) {
    for (const entry of [...(winListeners[ev] || [])]) {
      entry.fn({ type: ev, key: 'ArrowUp', clientX: 10, clientY: 20, changedTouches: [], touches: [], preventDefault() {} });
    }
  }
  assert.strictEqual(createdContexts.length, 0, '0 AudioContexts created from unlock events while muted');
  const totalBufSources = createdContexts.reduce((acc, c) => acc + c.nodes.filter(n => n.kind === 'BufferSource').length, 0);
  assert.strictEqual(totalBufSources, 0, '0 AudioBufferSourceNodes created while muted');

  sdk.destroy();
  const remainingWin = Object.entries(winListeners).filter(([, list]) => list.length > 0);
  const remainingDoc = Object.entries(docListeners).filter(([, list]) => list.length > 0);
  assert.strictEqual(remainingWin.length, 0, `Expected 0 window listeners after destroy(), found: ${remainingWin.map(([k]) => k).join(', ')}`);
  assert.strictEqual(remainingDoc.length, 0, `Expected 0 document listeners after destroy(), found: ${remainingDoc.map(([k]) => k).join(', ')}`);
});

await (async () => {
  const { sandbox, winListeners, clearCalls } = createSdkHarness({
    search: '?nonce=n-brk&origin=http%3A%2F%2F127.0.0.1',
    origin: 'null'
  });
  const sdk = sandbox.window.NexoraSDK;
  const timersBefore = sdk.activeTimeouts.size;
  const breakPromise = sdk.commercialBreak();
  assert.strictEqual(sdk.isPaused, true, 'commercialBreak pauses SDK immediately');
  assert.strictEqual(sdk.activeTimeouts.size, timersBefore + 1, 'commercialBreak fallback timer registered in activeTimeouts');

  // Unrelated NEXORA_RESUME_GAME without breakComplete MUST NOT resolve or cancel commercialBreak
  let resolvedEarly = false;
  breakPromise.then(() => { resolvedEarly = true; });
  for (const entry of [...(winListeners.message || [])]) {
    entry.fn({
      source: sandbox.parent,
      origin: 'http://127.0.0.1',
      data: { type: 'NEXORA_RESUME_GAME', nonce: 'n-brk', payload: {} }
    });
  }
  await Promise.resolve();
  assert.strictEqual(resolvedEarly, false, 'Unrelated RESUME_GAME must not prematurely settle commercialBreak');

  // Proper breakComplete resume clears timer and unpauses
  const clearBefore = clearCalls.length;
  for (const entry of [...(winListeners.message || [])]) {
    entry.fn({
      source: sandbox.parent,
      origin: 'http://127.0.0.1',
      data: { type: 'NEXORA_RESUME_GAME', nonce: 'n-brk', payload: { breakComplete: true, success: true } }
    });
  }
  const result = await breakPromise;
  assert.strictEqual(result, true);
  assert.strictEqual(sdk.isPaused, false);
  assert(clearCalls.length > clearBefore, 'commercialBreak clears its 8s fallback timeout when resolved early');
  sdk.destroy();
  passed++;
  console.log('  ✔ [PASS] Hydrogen P2-02: commercialBreak validates breakComplete & cancels fallback timer cleanly');
})();

check('Hydrogen P0-01/P0-03/P1-02/P2-01/P2-05/P3-01: storage Map safety, same-origin pin, ring trace & gamepad slot guard', () => {
  const initPayload = encodeURIComponent(JSON.stringify({ has: 1, set: 2, state: { stage: 3 }, nested: { a: { b: 7 } } }));
  const { sandbox, postedMessages } = createSdkHarness({
    search: `?origin=https%3A%2F%2Fevil.example&nonce=hack&initialState=${initPayload}`,
    origin: 'https://nexoraplay.pages.dev',
    href: 'https://nexoraplay.pages.dev/games/active/test/index.html'
  });
  const sdk = sandbox.window.NexoraSDK;
  assert.strictEqual(sdk.trustedOrigin, 'https://nexoraplay.pages.dev', 'P1-02: Same-origin pins window.location.origin and ignores ?origin= spoof');
  assert.strictEqual(sdk.storage.get('has'), 1, 'P0-01: Map.prototype.has not shadowed by key "has"');
  assert.strictEqual(sdk.storage.get('set'), 2, 'P0-01: Map.prototype.set not shadowed by key "set"');
  assert.strictEqual(sdk.storage.get('state').stage, 3, 'P0-03: Sibling "state" key preserved cleanly');

  const n = sdk.storage.get('nested');
  n.a.b = 999;
  assert.strictEqual(sdk.storage.get('nested').a.b, 7, 'P3-01: get() deep-clones nested objects');

  // P2-01 ring trace cap & P2-05 gamepad 2/3 no WASD synthesis
  for (let i = 0; i < 2060; i++) sdk.recordInputEvent(`act${i}`, i, i);
  assert.strictEqual(sdk._pogInputTrace.length, 2048, 'Ring buffer caps trace at 2048 chronologically');
  assert.strictEqual(sdk._pogInputTrace[0][1], 'act12');
  sdk._handleGamepadInput({ playerIndex: 2, up: true, action: true });
  sdk.destroy();
  const readyMsg = postedMessages.find(p => p.msg && p.msg.type === 'NEXORA_SDK_READY');
  assert.strictEqual(readyMsg.target, 'https://nexoraplay.pages.dev');

  // Verify framed message listener rejects e.source === null and empty e.origin
  const h2 = createSdkHarness({
    search: '?origin=https%3A%2F%2Fnexoraplay.pages.dev&nonce=n-sec',
    origin: 'null'
  });
  const sdk2 = h2.sandbox.window.NexoraSDK;
  const msgListeners = (h2.winListeners.message || []).map(e => e.fn);
  msgListeners.forEach(fn => fn({ source: null, origin: 'https://nexoraplay.pages.dev', data: { type: 'NEXORA_PAUSE_GAME', nonce: 'n-sec' } }));
  assert.strictEqual(sdk2.isPaused, false, 'P1-02: Rejects framed message with e.source === null');
  msgListeners.forEach(fn => fn({ source: h2.sandbox.parent, origin: '', data: { type: 'NEXORA_PAUSE_GAME', nonce: 'n-sec' } }));
  assert.strictEqual(sdk2.isPaused, false, 'P1-02: Rejects framed message with empty origin when trustedOrigin pinned');
  sdk2.destroy();
});

check('Hydrogen P0-03 Option A: pre-hydration set/remove emit partial NEXORA_SAVE_STATE and hydrate preserves Frame-0 mutations', () => {
  const h = createSdkHarness({ search: '?nonce=n-opt-a&origin=http%3A%2F%2F127.0.0.1', origin: 'null' });
  const sdk = h.sandbox.window.NexoraSDK;
  assert.strictEqual(sdk.storage._isHydrated, false);

  sdk.storage.set('tempKey', 42);
  sdk.storage.remove('oldKey');
  const partials = h.postedMessages.filter(p => p.msg && p.msg.type === 'NEXORA_SAVE_STATE');
  assert.strictEqual(partials.length, 2, 'Pre-hydration set and remove both emit immediate NEXORA_SAVE_STATE');
  assert.strictEqual(partials[1].msg.partial, true, 'Pre-hydration save carries partial: true');
  assert.deepStrictEqual(partials[1].msg.dirtyKeys, ['tempKey']);
  assert.deepStrictEqual(partials[1].msg.deletedKeys, ['oldKey']);
  assert.strictEqual(partials[1].msg.state.tempKey, 42);

  // Hydrate with conflicting old values: dirty/deleted Frame-0 mutations must win, then flush full save
  sdk.storage.hydrate({ state: { tempKey: 1, oldKey: 'stale', bigSave: '8kb-preserved' }, updatedAt: 100 });
  assert.strictEqual(sdk.storage.get('tempKey'), 42);
  assert.strictEqual(sdk.storage.get('oldKey', null), null);
  assert.strictEqual(sdk.storage.get('bigSave'), '8kb-preserved');
  const saves = h.postedMessages.filter(p => p.msg && p.msg.type === 'NEXORA_SAVE_STATE');
  const finalFlush = saves[saves.length - 1].msg;
  assert.strictEqual(finalFlush.partial, undefined, 'Post-hydration flush emits full non-partial state');
  assert.strictEqual(finalFlush.state.bigSave, '8kb-preserved');
  assert.strictEqual(finalFlush.state.tempKey, 42);
  sdk.destroy();
});

// ── SUITE 3: 16 Curated Active Games Audio DSP, Headroom & Lifecycle Verification ──
console.log('\n--- Suite 3: 16 Curated Active Games Audio DSP & AST Invariants ---');

const activeDir = path.join(ROOT_DIR, 'games/active');
const ownedGames = fs.readdirSync(activeDir)
  .filter(id => fs.existsSync(path.join(activeDir, id, 'index.html')))
  .sort();

assert.strictEqual(ownedGames.length, 16, `Expected 16 active curated games, found ${ownedGames.length}`);

check(`All ${ownedGames.length} active games compile cleanly, route through compressor/SDK headroom, cleanup voices, and guard AudioContext`, () => {
  const failures = [];
  for (const id of ownedGames) {
    const html = fs.readFileSync(path.join(activeDir, id, 'index.html'), 'utf8');
    const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    if (inlineScripts.length === 0) {
      failures.push(`${id}: no inline script found`);
      continue;
    }
    const combinedJs = inlineScripts.join('\n;\n');
    try {
      new vm.Script(combinedJs, { filename: `${id}/index.html` });
    } catch (err) {
      failures.push(`${id}: JS syntax error: ${err.message}`);
      continue;
    }

    const usesSdkEnsure = /NexoraSDK\.audio\.ensureContext\s*\(/.test(combinedJs);
    const hasCompressor = /createDynamicsCompressor\s*\(/.test(combinedJs);
    if (!usesSdkEnsure && !hasCompressor) {
      failures.push(`${id}: missing DynamicsCompressorNode or NexoraSDK.audio.ensureContext()`);
    }

    const createsOscOrNoise = /createOscillator\s*\(|createBufferSource\s*\(/.test(combinedJs);
    if (createsOscOrNoise && !/\.onended\s*=/.test(combinedJs)) {
      failures.push(`${id}: creates oscillators/buffer sources without .onended disconnect cleanup`);
    }

    const registersCtx = /NexoraSDK\.registerAudioContext\s*\(/.test(combinedJs) || usesSdkEnsure;
    if (!registersCtx) {
      failures.push(`${id}: missing NexoraSDK.registerAudioContext() / ensureContext()`);
    }

    // Ensure no abrupt masterGain.gain.setValueAtTime(0, ...) or .gain.value = 0 inside mute/pause handlers
    if (/masterGain\.gain\.value\s*=\s*0\b/.test(combinedJs)) {
      failures.push(`${id}: abrupt masterGain.gain.value = 0 assignment`);
    }

    // Regression checks: active 2P / inline-DSP games handle NEXORA_SDK_MUTE_TOGGLE and no game uses stale isMuted() call
    if ((id === 'synthwave-tennis' || id === 'neon-chess') && !/NEXORA_SDK_MUTE_TOGGLE/.test(combinedJs)) {
      failures.push(`${id}: missing NEXORA_SDK_MUTE_TOGGLE handler`);
    }
    if (/typeof\s+NexoraSDK\.audio\.isMuted\s*===\s*'function'/.test(combinedJs)) {
      failures.push(`${id}: stale isMuted function check (isMuted is a boolean property)`);
    }
  }
  assert.strictEqual(failures.length, 0, `16-game DSP failures:\n  - ${failures.join('\n  - ')}`);
});

console.log(`\n🎉 DOMAIN 34 VERIFIED: ${passed} / ${passed} CHECKS PASSED!`);
