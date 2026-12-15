/* NexoraPlay stand-in for the GameDistribution SDK. NexoraPlay shows no ads inside games, so an ad
   request finishes at once and the game is told to carry on. Nothing is sent anywhere. */
(function () {
  'use strict';
  var options = window.GD_OPTIONS || {};
  var emit = function (name) {
    if (typeof options.onEvent === 'function') {
      try { options.onEvent({ name: name, message: '', status: 'success' }); } catch (_) {}
    }
  };
  window.gdsdk = {
    showAd: function () {
      emit('SDK_GAME_PAUSE');
      return new Promise(function (resolve) {
        setTimeout(function () { emit('SDK_GAME_START'); emit('SDK_REWARDED_WATCH_COMPLETE'); resolve(); }, 0);
      });
    },
    preloadAd: function () { return Promise.resolve(); },
    cancelAd: function () { return Promise.resolve(); },
    openConsole: function () {},
    AdType: { Rewarded: 'rewarded', Interstitial: 'interstitial', Display: 'display' }
  };
  setTimeout(function () { emit('SDK_READY'); emit('SDK_GAME_START'); }, 0);
})();
