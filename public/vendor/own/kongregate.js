/* NexoraPlay stand-in for the Kongregate script: no account and no shop, a guest who just plays. */
(function () {
  'use strict';
  var noop = function () {};
  var api = {
    services: { connect: noop, isGuest: function () { return true; }, getUserId: function () { return 0; }, getUsername: function () { return 'Guest'; }, getGameAuthToken: function () { return ''; }, addEventListener: noop, showSignInBox: noop, showRegistrationBox: noop, showShoutBox: noop, resizeGame: noop, setAchievements: noop },
    stats: { submit: function (name, value) { if (/score/i.test(name)) try { window.NexoraCartridge && window.NexoraCartridge.reportScore(Math.round(value)); } catch (_) {} }, submitArray: function (list) { (list || []).forEach(function (s) { api.stats.submit(s.name, s.value); }); } },
    mtx: { purchaseItems: function (items, fn) { if (fn) setTimeout(function () { fn({ success: false }); }, 0); }, purchaseItemsRemote: noop, requestItemList: noop, requestUserItemList: function (n, fn) { if (fn) setTimeout(function () { fn({ success: true, data: [] }); }, 0); }, initializeIncentivizedAds: noop, showIncentivizedAd: noop, addEventListener: noop },
    chat: { showTab: noop, displayMessage: noop, clearMessages: noop, drawObjects: noop, removeObject: noop, addEventListener: noop }, sharedContent: { save: noop, browse: noop, addLoadListener: noop }, images: { submitAvatar: noop, submitScreenshot: noop }
  };
  window.kongregate = api;
  window.kongregateAPI = { loadAPI: function (fn) { if (typeof fn === 'function') setTimeout(fn, 0); }, getAPI: function () { return api; }, embedFrame: noop };
})();
