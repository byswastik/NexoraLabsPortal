/* The pin that Leaflet would look for in a folder beside its style sheet */
(function (L) {
  if (!L || !L.Icon || !L.Icon.Default) return;
  L.Icon.Default.prototype._getIconUrl = function (name) { return name === 'shadow' ? __SHADOW__ : __PIN__; };
})(typeof L !== 'undefined' ? L : null);
