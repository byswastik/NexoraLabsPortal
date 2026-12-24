/* NexoraPlay stand-in for the Telegram Mini App script. There is no Telegram around the game here:
   it sees a plain web app without a user, and what it stores stays in this browser. */
(function () {
  'use strict';
  var noop = function () {};
  var answer = function (fn, value) { if (typeof fn === 'function') setTimeout(function () { fn(null, value); }, 0); };
  var get = function (k) { try { return localStorage.getItem('tg:' + k) || ''; } catch (_) { return ''; } };
  var button = function () {
    var b = { text: '', isVisible: false, isActive: true, isProgressVisible: false };
    ['setText', 'onClick', 'offClick', 'show', 'hide', 'enable', 'disable', 'showProgress', 'hideProgress', 'setParams'].forEach(function (n) { b[n] = function () { return b; }; });
    return b;
  };
  var haptic = {};
  ['impactOccurred', 'notificationOccurred', 'selectionChanged'].forEach(function (n) {
    haptic[n] = function () { try { navigator.vibrate && navigator.vibrate(n === 'notificationOccurred' ? 25 : 10); } catch (_) {} return haptic; };
  });
  var store = {
    getItem: function (k, fn) { answer(fn, get(k)); return store; },
    setItem: function (k, v, fn) { try { localStorage.setItem('tg:' + k, String(v)); } catch (_) {} answer(fn, true); return store; },
    removeItem: function (k, fn) { try { localStorage.removeItem('tg:' + k); } catch (_) {} answer(fn, true); return store; },
    getItems: function (list, fn) { var out = {}; (list || []).forEach(function (k) { out[k] = get(k); }); answer(fn, out); return store; },
    removeItems: function (list, fn) { (list || []).forEach(function (k) { try { localStorage.removeItem('tg:' + k); } catch (_) {} }); answer(fn, true); return store; },
    getKeys: function (fn) {
      var keys = [];
      try { for (var i = 0; i < localStorage.length; i++) if (localStorage.key(i).indexOf('tg:') === 0) keys.push(localStorage.key(i).slice(3)); } catch (_) {}
      answer(fn, keys);
      return store;
    }
  };
  var app = {
    initData: '', initDataUnsafe: {}, version: '6.0', platform: 'unknown', colorScheme: 'dark', isExpanded: true, isActive: true, isFullscreen: false,
    themeParams: { bg_color: '#17212b', text_color: '#f5f5f5', hint_color: '#8a9ba8', link_color: '#6ab3f3', button_color: '#5288c1', button_text_color: '#ffffff', secondary_bg_color: '#232e3c' },
    headerColor: '#17212b', backgroundColor: '#17212b', safeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 }, contentSafeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
    MainButton: button(), SecondaryButton: button(), BackButton: button(), SettingsButton: button(), HapticFeedback: haptic, CloudStorage: store, DeviceStorage: store,
    isVersionAtLeast: function (v) { return parseFloat(v) <= 6; },
    openLink: function (url) { try { window.open(url, '_blank'); } catch (_) {} },
    openTelegramLink: function (url) { try { window.open(url, '_blank'); } catch (_) {} },
    openInvoice: function (url, fn) { if (typeof fn === 'function') setTimeout(function () { fn('cancelled'); }, 0); },
    showAlert: function (text, fn) { window.alert(text); if (typeof fn === 'function') setTimeout(fn, 0); },
    showConfirm: function (text, fn) { var ok = window.confirm(text); if (typeof fn === 'function') setTimeout(function () { fn(ok); }, 0); },
    showPopup: function (what, fn) { window.alert(((what && what.title ? what.title + '\n' : '') + (what && what.message || ''))); if (typeof fn === 'function') setTimeout(function () { fn((what && what.buttons && what.buttons[0] || {}).id || ''); }, 0); }
  };
  ['ready', 'expand', 'close', 'onEvent', 'offEvent', 'sendData', 'switchInlineQuery', 'setHeaderColor', 'setBackgroundColor', 'setBottomBarColor', 'enableClosingConfirmation', 'disableClosingConfirmation',
    'enableVerticalSwipes', 'disableVerticalSwipes', 'requestFullscreen', 'exitFullscreen', 'lockOrientation', 'unlockOrientation', 'addToHomeScreen', 'shareToStory', 'requestContact', 'requestWriteAccess'].forEach(function (n) { app[n] = noop; });
  Object.defineProperty(app, 'viewportHeight', { get: function () { return window.innerHeight; } });
  Object.defineProperty(app, 'viewportStableHeight', { get: function () { return window.innerHeight; } });
  window.Telegram = { WebApp: app };
})();
