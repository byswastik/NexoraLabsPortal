/* NexoraPlay: chessboard.js takes the pictures of its men from another site, which cannot load here.
   Unless a game draws its own, it gets these. */
(function (P) {
  'use strict';
  var first = window.Chessboard;
  if (!first) return;
  var own = function (name) { return P[name] || ''; };
  var Board = function (el, config) {
    if (typeof config === 'string') config = { position: config };
    else if (config && Object.keys(config).length && Object.keys(config).every(function (k) { return /^[a-h][1-8]$/.test(k); })) config = { position: config };
    var all = {};
    for (var k in config || {}) all[k] = config[k];
    var theirs = all.pieceTheme;
    all.pieceTheme = typeof theirs === 'function' ? function (name) { var url = theirs(name); return /^(?:data|blob):/.test(url) ? url : own(name); } : own;
    return first(el, all);
  };
  for (var s in first) Board[s] = first[s];
  window.Chessboard = window.ChessBoard = Board;
})(__PIECES__);
