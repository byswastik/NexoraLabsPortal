/* NexoraPlay stand-in for the Web Font Loader. The fonts a game names are written into its page
   already; this waits until they are ready and tells the game so. */
(function () {
  'use strict';
  var call = function (fn, a, b) { if (typeof fn === 'function') try { fn(a, b); } catch (e) { setTimeout(function () { throw e; }, 0); } };
  var load = function (c) {
    c = c || {};
    var names = [].concat((c.google || {}).families || [], (c.custom || {}).families || []).map(function (n) { return String(n).split(':')[0].replace(/\+/g, ' '); });
    call(c.loading);
    names.forEach(function (n) { call(c.fontloading, n, 'n4'); });
    var wait = Promise.all(names.map(function (n) { return document.fonts && document.fonts.load ? document.fonts.load('16px "' + n.replace(/["\\]/g, '') + '"').catch(function () {}) : null; }));
    Promise.race([wait, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      if (c.classes !== false) document.documentElement.className += ' wf-active';
      names.forEach(function (n) { call(c.fontactive, n, 'n4'); });
      call(c.active);
    });
  };
  window.WebFont = { load: load };
  if (window.WebFontConfig) load(window.WebFontConfig);
})();
