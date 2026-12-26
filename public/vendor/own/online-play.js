/**
 * NexoraPlay's own stand-in for Socket.IO and PeerJS. A made game cannot reach a server of its own, so
 * the line simply never comes up, and the game hears so the way it would when that server is down.
 */
(function () {
  function line(first) {
    var heard = {};
    var it = {
      id: undefined, connected: false, disconnected: true, active: false, open: false, destroyed: false, io: { on: function () { return it; }, opts: {} },
      on: function (name, f) { (heard[name] = heard[name] || []).push(f); return it; },
      off: function (name, f) { if (name) heard[name] = f ? (heard[name] || []).filter(function (x) { return x !== f; }) : []; else heard = {}; return it; },
      emit: function () { return it; }, send: function () { return it; }, close: function () { return it; }, connect: function () { return line(); }, disconnect: function () { return it; },
      call: function () { return line(); }, answer: function () {}, destroy: function () { it.destroyed = true; }, reconnect: function () {}, listAllPeers: function (f) { if (f) f([]); }
    };
    it.once = it.addListener = it.addEventListener = it.on;
    it.removeListener = it.removeAllListeners = it.removeEventListener = it.off;
    it.volatile = it.broadcast = it;
    setTimeout(function () {
      var gone = new Error('This game has no game server here');
      gone.type = 'server-error';
      (first || ['error']).forEach(function (name) { (heard[name] || []).slice().forEach(function (f) { f(gone); }); });
    }, 300);
    return it;
  }
  var io = function () { return line(['connect_error', 'error']); };
  io.io = io.connect = io;
  io.Manager = function () { return { socket: io, on: function () {} }; };
  var here = typeof globalThis === 'object' ? globalThis : window;
  here.io = io;
  here.Peer = function () { return line(['error']); };
  here.Peer.Peer = here.Peer;
  here.peerjs = { Peer: here.Peer };
})();
