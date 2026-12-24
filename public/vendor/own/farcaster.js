/* NexoraPlay stand-in for Farcaster's Mini App SDK. There is no Farcaster around the game here: it sees
   one player, and whatever it asks the app to do is granted and does nothing. */
(function () {
  'use strict';
  function quiet() {
    return new Proxy(function () {}, {
      get: function (t, k) { return k === 'then' || typeof k === 'symbol' ? undefined : k === 'prototype' ? t.prototype : quiet(); },
      apply: function () { return quiet(); }
    });
  }
  function filled(o) { return new Proxy(o, { get: function (t, k) { return k in t ? t[k] : typeof k === 'symbol' || k === 'then' ? undefined : quiet(); } }); }
  function buzz(ms) { return function () { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* not on this device */ } return Promise.resolve(); }; }
  function later(v) { return function () { return Promise.resolve(v); }; }
  var face = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#7c5cff"/><circle cx="5" cy="4" r="2" fill="#fff"/><path d="M1 10a4 4 0 0 1 8 0" fill="#fff"/></svg>');
  var sdk = filled({
    context: Promise.resolve({ user: { fid: 0, username: 'player', displayName: 'Player', pfpUrl: face }, client: { clientFid: 0, added: false, safeAreaInsets: { top: 0, bottom: 0, left: 0, right: 0 } }, features: { haptics: false } }),
    isInMiniApp: later(false), getCapabilities: later([]),
    wallet: { ethProvider: undefined, getEthereumProvider: later(undefined), getSolanaProvider: later(undefined) },
    haptics: { impactOccurred: buzz(10), notificationOccurred: buzz(25), selectionChanged: buzz(5) }
  });
  window.miniapp = window.miniapp || { sdk: sdk, default: sdk };
  window.frame = window.frame || { sdk: sdk, default: sdk };
})();
