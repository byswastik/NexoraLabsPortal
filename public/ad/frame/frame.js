/*
 * One banner from the ad network, alone in its own frame. The page that embeds this frame
 * sandboxes it without same-origin rights, so the network's script cannot read NexoraPlay's
 * pages, storage or cookies, and cannot move the page anywhere. Only a click opens the ad,
 * in a new tab.
 *
 * The address carries the unit after #: k (key), w, h and s (the network's script address).
 */
(function () {
  // Run only inside a sandbox with no origin of its own (the page's policy sets one too), and
  // only inside a frame. Opened any other way, the page does nothing.
  if (self.origin !== 'null' || window.top === window) return;
  var p = {};
  try {
    location.hash.slice(1).split('&').forEach(function (part) {
      var i = part.indexOf('=');
      if (i > 0) p[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1));
    });
  } catch (e) { return; }
  var key = String(p.k || '');
  var w = parseInt(p.w, 10);
  var h = parseInt(p.h, 10);
  var src = String(p.s || '');
  var sizes = { '728x90': 1, '300x250': 1, '320x50': 1 };
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(key) || !sizes[w + 'x' + h]) return;
  var url;
  try { url = new URL(src.indexOf('//') === 0 ? 'https:' + src : src); } catch (e) { return; }
  if (url.protocol !== 'https:' || url.username || url.password) return;
  window.atOptions = { key: key, format: 'iframe', height: h, width: w, params: {} };
  var s = document.createElement('script');
  s.src = url.href;
  s.async = false;
  document.body.appendChild(s);
})();
