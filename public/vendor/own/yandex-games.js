/* NexoraPlay stand-in for the Yandex Games SDK. No ads and no accounts here: an advert is over at once,
   and what the player reached stays in this browser. */
(function () {
  'use strict';
  var noop = function () {};
  var later = function (fn) { if (typeof fn === 'function') setTimeout(function () { fn.apply(null, []); }, 0); };
  var read = function (k) { try { return JSON.parse(localStorage.getItem('ya:' + k) || '{}') || {}; } catch (_) { return {}; } };
  var write = function (k, v) { try { localStorage.setItem('ya:' + k, JSON.stringify(v)); } catch (_) {} return Promise.resolve(true); };
  var pick = function (all, keys) { if (!keys) return all; var out = {}; keys.forEach(function (k) { if (k in all) out[k] = all[k]; }); return out; };
  var merge = function (a, b) { for (var k in b) a[k] = b[k]; return a; };
  var player = {
    getName: function () { return ''; }, getUniqueID: function () { return 'local'; }, getID: function () { return 'local'; }, getMode: function () { return 'lite'; }, isAuthorized: function () { return false; },
    getPhoto: function () { return ''; }, getPayingStatus: function () { return 'unknown'; }, signature: '',
    getData: function (keys) { return Promise.resolve(pick(read('data'), keys)); },
    setData: function (d) { return write('data', d || {}); },
    getStats: function (keys) { return Promise.resolve(pick(read('stats'), keys)); },
    setStats: function (d) { return write('stats', d || {}); },
    incrementStats: function (d) { var s = read('stats'); for (var k in d) s[k] = (s[k] || 0) + d[k]; write('stats', s); return Promise.resolve({ stats: s, newKeys: [] }); }
  };
  var empty = { entries: [], ranges: [], userRank: 0, leaderboard: {} };
  var boards = {
    setLeaderboardScore: function (n, score) { try { window.NexoraCartridge && window.NexoraCartridge.reportScore(Math.round(score)); } catch (_) {} return Promise.resolve(); },
    getLeaderboardDescription: function () { return Promise.resolve({}); },
    getLeaderboardPlayerEntry: function () { return Promise.reject(Object.assign(new Error('No entry'), { code: 'LEADERBOARD_PLAYER_NOT_PRESENT' })); },
    getLeaderboardEntries: function () { return Promise.resolve(empty); }
  };
  boards.setScore = boards.setLeaderboardScore; boards.getEntries = boards.getLeaderboardEntries; boards.getPlayerEntry = boards.getLeaderboardPlayerEntry; boards.getDescription = boards.getLeaderboardDescription;
  var shop = { getCatalog: function () { return Promise.resolve([]); }, getPurchases: function () { return Promise.resolve([]); }, purchase: function () { return Promise.reject(new Error('Nothing is sold here')); }, consumePurchase: function () { return Promise.resolve(); } };
  var lang = (navigator.language || 'en').slice(0, 2);
  var kind = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'mobile' : 'desktop';
  var sdk = {
    environment: { app: { id: '0' }, i18n: { lang: lang, tld: 'com' }, browser: { lang: lang }, payload: null },
    deviceInfo: { type: kind, isMobile: function () { return kind === 'mobile'; }, isDesktop: function () { return kind === 'desktop'; }, isTablet: function () { return false; }, isTV: function () { return false; } },
    adv: {
      showFullscreenAdv: function (o) { var c = o && o.callbacks || {}; later(c.onOpen); setTimeout(function () { c.onClose && c.onClose(false); }, 0); },
      showRewardedVideo: function (o) { var c = o && o.callbacks || {}; later(c.onOpen); later(c.onRewarded); later(c.onClose); },
      showBannerAdv: noop, hideBannerAdv: noop, getBannerAdvStatus: function () { return Promise.resolve({ stickyAdvIsShowing: false }); }
    },
    features: { LoadingAPI: { ready: noop }, GameplayAPI: { start: noop, stop: noop } },
    screen: { fullscreen: { status: 'off', request: function () { try { return document.documentElement.requestFullscreen(); } catch (_) { return Promise.resolve(); } }, exit: function () { try { return document.exitFullscreen(); } catch (_) { return Promise.resolve(); } } }, orientation: { value: '', set: function () { return Promise.resolve(); } } },
    feedback: { canReview: function () { return Promise.resolve({ value: false, reason: 'UNKNOWN' }); }, requestReview: function () { return Promise.resolve({ feedbackSent: false }); } },
    shortcut: { canShowPrompt: function () { return Promise.resolve({ canShow: false }); }, showPrompt: function () { return Promise.resolve({ outcome: 'rejected' }); } },
    clipboard: { writeText: function (t) { return navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.resolve(); } },
    auth: { openAuthDialog: function () { return Promise.reject(new Error('There are no accounts here')); } },
    leaderboards: boards,
    getLeaderboards: function () { return Promise.resolve(boards); },
    getPlayer: function () { return Promise.resolve(player); },
    getPayments: function () { return Promise.resolve(shop); }, payments: shop,
    getStorage: function () { return Promise.resolve(window.localStorage); },
    getFlags: function (o) { return Promise.resolve(merge({}, o && o.defaultFlags || {})); },
    isAvailableMethod: function () { return Promise.resolve(false); },
    serverTime: function () { return Date.now(); },
    on: noop, off: noop, onEvent: noop, dispatchEvent: function () { return Promise.resolve(); }, EVENTS: { EXIT: 'EXIT', HISTORY_BACK: 'HISTORY_BACK' }
  };
  window.YaGames = { init: function () { window.ysdk = window.ysdk || sdk; return Promise.resolve(sdk); } };
})();
