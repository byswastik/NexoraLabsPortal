/* NexoraPlay stand-in for Facebook Instant Games. There is no Facebook around the game here: it plays
   alone, adverts are over at once, and what the player reached stays in this browser. */
(function () {
  'use strict';
  var noop = function () {};
  var ok = function (v) { return function () { return Promise.resolve(v); }; };
  var no = function (code) { return function () { return Promise.reject({ code: code, message: 'Not on NexoraPlay' }); }; };
  var read = function (k) { try { return JSON.parse(localStorage.getItem('fb:' + k) || '{}') || {}; } catch (_) { return {}; } };
  var put = function (k) { return function (d) { var all = read(k); for (var n in d) all[n] = d[n]; try { localStorage.setItem('fb:' + k, JSON.stringify(all)); } catch (_) {} return Promise.resolve(all); }; };
  var take = function (k) { return function (names) { var all = read(k), out = {}; (names || Object.keys(all)).forEach(function (n) { if (n in all) out[n] = all[n]; }); return Promise.resolve(out); }; };
  var advert = ok({ loadAsync: ok(), showAsync: ok(), getPlacementID: function () { return ''; } });
  window.FBInstant = {
    initializeAsync: ok(), startGameAsync: ok(), setLoadingProgress: noop, onPause: noop, quit: noop, logEvent: noop, setSessionData: noop, updateAsync: ok(), shareAsync: ok(), switchGameAsync: no('CLIENT_UNSUPPORTED_OPERATION'),
    canCreateShortcutAsync: ok(false), createShortcutAsync: ok(), canSubscribeBotAsync: ok(false), getEntryPointData: function () { return null; }, getEntryPointAsync: ok('game_composer'),
    getLocale: function () { return (navigator.language || 'en-US').replace('-', '_'); }, getPlatform: function () { return 'WEB'; }, getSDKVersion: function () { return '7.1'; }, getSupportedAPIs: function () { return []; },
    player: {
      getID: function () { return 'local'; }, getName: function () { return 'Player'; }, getPhoto: function () { return 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; }, getSignedPlayerInfoAsync: no('CLIENT_UNSUPPORTED_OPERATION'),
      getDataAsync: take('data'), setDataAsync: put('data'), flushDataAsync: ok(), getStatsAsync: take('stats'), setStatsAsync: put('stats'),
      incrementStatsAsync: function (d) { var all = read('stats'), out = {}; for (var n in d) out[n] = (all[n] || 0) + d[n]; return put('stats')(out); }, getConnectedPlayersAsync: ok([])
    },
    context: { getID: function () { return null; }, getType: function () { return 'SOLO'; }, isSizeBetween: function () { return null; }, chooseAsync: no('USER_INPUT'), switchAsync: no('USER_INPUT'), createAsync: no('USER_INPUT'), getPlayersAsync: ok([]) },
    payments: { onReady: noop, getCatalogAsync: ok([]), getPurchasesAsync: ok([]), purchaseAsync: no('PAYMENTS_NOT_INITIALIZED'), consumePurchaseAsync: ok() },
    getInterstitialAdAsync: advert, getRewardedVideoAsync: advert, loadBannerAdAsync: ok(), hideBannerAdAsync: ok(),
    getLeaderboardAsync: function (name) {
      var entry = function (score) { return { getScore: function () { return score; }, getFormattedScore: function () { return String(score); }, getRank: function () { return 0; }, getExtraData: function () { return null; }, getPlayer: function () { return window.FBInstant.player; } }; };
      return Promise.resolve({ getName: function () { return name; }, getEntriesAsync: ok([]), getConnectedPlayerEntriesAsync: ok([]), getPlayerEntryAsync: ok(null), getEntryCountAsync: ok(0),
        setScoreAsync: function (score) { try { window.NexoraCartridge && window.NexoraCartridge.reportScore(Math.round(score)); } catch (_) {} return Promise.resolve(entry(score)); } });
    }
  };
})();
