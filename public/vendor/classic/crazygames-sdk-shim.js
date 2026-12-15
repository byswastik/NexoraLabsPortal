/* NexoraPlay stand-in for the CrazyGames SDK (v2 and v3). NexoraPlay shows no ads inside games,
   so ad requests finish at once, and nothing is sent anywhere. Saved data stays in this browser. */
(function () {
  'use strict';
  var noop = function () {};
  var done = function () { return Promise.resolve(); };
  var finishAd = function (type, callbacks) {
    callbacks = callbacks || {};
    setTimeout(function () {
      if (typeof callbacks.adStarted === 'function') callbacks.adStarted();
      if (typeof callbacks.adFinished === 'function') callbacks.adFinished();
    }, 0);
  };
  var store = {
    getItem: function (k) { try { return localStorage.getItem('cg:' + k); } catch (_) { return null; } },
    setItem: function (k, v) { try { localStorage.setItem('cg:' + k, String(v)); } catch (_) {} },
    removeItem: function (k) { try { localStorage.removeItem('cg:' + k); } catch (_) {} },
    clear: noop
  };
  var v3 = {
    init: done,
    environment: 'disabled',
    isQaTool: false,
    ad: {
      requestAd: finishAd,
      hasAdblock: function () { return Promise.resolve(false); },
      prefetchAd: noop
    },
    banner: {
      requestBanner: done,
      requestResponsiveBanner: done,
      clearBanner: noop,
      clearAllBanners: noop
    },
    game: {
      gameplayStart: noop,
      gameplayStop: noop,
      loadingStart: noop,
      loadingStop: noop,
      happytime: noop,
      sdkGameLoadingStart: noop,
      sdkGameLoadingStop: noop,
      inviteLink: function () { return String(location.href); },
      showInviteButton: noop,
      hideInviteButton: noop,
      settings: { disableChat: true, muteAudio: false }
    },
    user: {
      isUserAccountAvailable: false,
      getUser: function () { return Promise.resolve(null); },
      showAuthPrompt: function () { return Promise.resolve(null); },
      getUserToken: function () { return Promise.resolve(null); },
      addAuthListener: noop,
      removeAuthListener: noop,
      systemInfo: { countryCode: '', locale: navigator.language || 'en', device: { type: 'desktop' } }
    },
    data: store
  };
  var listeners = {};
  var v2Instance = {
    init: noop,
    addEventListener: function (name, fn) { (listeners[name] = listeners[name] || []).push(fn); },
    removeEventListener: noop,
    requestAd: function () {
      setTimeout(function () {
        (listeners.adStarted || []).forEach(function (fn) { fn(); });
        (listeners.adFinished || []).forEach(function (fn) { fn(); });
      }, 0);
    },
    requestBanner: noop,
    clearBanner: noop,
    clearAllBanners: noop,
    gameplayStart: noop,
    gameplayStop: noop,
    happytime: noop,
    sdkGameLoadingStart: noop,
    sdkGameLoadingStop: noop,
    hasAdblock: function () { (listeners.adblockDetectionExecuted || []).forEach(function (fn) { fn({ hasAdblock: false }); }); }
  };
  window.CrazyGames = window.CrazyGames || {};
  window.CrazyGames.SDK = v3;
  window.CrazyGames.CrazySDK = { getInstance: function () { return v2Instance; } };
})();
