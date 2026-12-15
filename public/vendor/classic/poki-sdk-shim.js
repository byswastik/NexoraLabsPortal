/* NexoraPlay stand-in for the Poki SDK. Games made for Poki load its SDK for ads; NexoraPlay shows
   no ads inside games, so every call answers at once and nothing is sent anywhere. */
(function () {
  'use strict';
  var done = function () { return Promise.resolve(); };
  var noop = function () {};
  var sdk = {
    init: done,
    initWithVideoHB: done,
    setDebug: noop,
    setLogging: noop,
    gameLoadingStart: noop,
    gameLoadingFinished: noop,
    gameLoadingProgress: noop,
    gameplayStart: noop,
    gameplayStop: noop,
    gameInteractive: noop,
    roundStart: noop,
    roundEnd: noop,
    happyTime: noop,
    customEvent: noop,
    commercialBreak: function (onStart) { return Promise.resolve(); },
    rewardedBreak: function () { return Promise.resolve(true); },
    displayAd: noop,
    destroyAd: noop,
    isAdBlocked: function () { return false; },
    captureError: noop,
    shareableURL: function () { return Promise.resolve(String(location.href)); },
    getURLParam: function (key) {
      try { return new URLSearchParams(location.search).get(key) || ''; } catch (_) { return ''; }
    },
    getLanguage: function () { return (navigator.language || 'en').slice(0, 2); },
    disableProgrammatic: noop,
    enableEventTracking: noop,
    measure: noop,
    logError: noop,
    sendHighscore: noop,
    setPlayerAge: noop,
    togglePlayerAdvertisingConsent: noop
  };
  window.PokiSDK = sdk;
})();
