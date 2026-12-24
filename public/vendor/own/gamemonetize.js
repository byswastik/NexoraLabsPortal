/* NexoraPlay stand-in for the GameMonetize SDK. NexoraPlay shows no ads inside games, so an advert is
   over at once and the game carries on. Nothing is sent anywhere. */
(function () {
  'use strict';
  var options = function () { return window.SDK_OPTIONS || {}; };
  var emit = function (name) { try { if (typeof options().onEvent === 'function') options().onEvent({ name: name, message: '', status: 'success' }); } catch (_) {} };
  window.sdk = window.sdk || { showBanner: function () { emit('SDK_GAME_PAUSE'); setTimeout(function () { emit('SDK_GAME_START'); }, 0); }, showAd: function () { window.sdk.showBanner(); return Promise.resolve(); }, preloadAd: function () { return Promise.resolve(); }, openConsole: function () {} };
  setTimeout(function () { emit('SDK_READY'); }, 0);
})();
