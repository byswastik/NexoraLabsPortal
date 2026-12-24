/* NexoraPlay stand-in for Puter. There is no Puter account behind a game here: what it keeps stays in
   this browser, and its AI says that it is not there, so a game can go on without it. */
(function () {
  'use strict';
  var KEY = 'puter:';
  var no = function (what) { return function () { return Promise.reject(new Error(what)); }; };
  var noAi = no('This game has no AI service here');
  var get = function (k) { try { var v = localStorage.getItem(KEY + k); return v === null ? null : JSON.parse(v); } catch (_) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v === undefined ? null : v)); return true; } catch (_) { return false; } };
  var keys = function () { var out = []; try { for (var i = 0; i < localStorage.length; i++) if (localStorage.key(i).indexOf(KEY) === 0) out.push(localStorage.key(i).slice(KEY.length)); } catch (_) {} return out.sort(); };
  var step = function (sign) { return function (k, by) { var v = (Number(get(k)) || 0) + sign * (by === undefined ? 1 : Number(by)); set(k, v); return Promise.resolve(v); }; };
  var user = { username: 'Player', uuid: 'local', email_confirmed: false };
  window.puter = {
    kv: {
      get: function (k) { return Promise.resolve(get(k)); }, set: function (k, v) { return Promise.resolve(set(k, v)); }, del: function (k) { try { localStorage.removeItem(KEY + k); } catch (_) {} return Promise.resolve(true); },
      incr: step(1), decr: step(-1), flush: function () { keys().forEach(function (k) { localStorage.removeItem(KEY + k); }); return Promise.resolve(true); },
      list: function (pattern, values) {
        if (typeof pattern === 'boolean') { values = pattern; pattern = '*'; }
        var start = String(pattern || '*').replace(/\*$/, '');
        return Promise.resolve(keys().filter(function (k) { return k.indexOf(start) === 0; }).map(function (k) { return values ? { key: k, value: get(k) } : k; }));
      }
    },
    ai: { chat: noAi, txt2img: noAi, img2txt: noAi, txt2speech: noAi, speech2txt: noAi, listModels: function () { return Promise.resolve([]); } },
    auth: { isSignedIn: function () { return false; }, signIn: no('There are no accounts here'), signOut: function () {}, getUser: function () { return Promise.resolve(user); } },
    fs: { read: no('There are no files here'), write: no('There are no files here'), readdir: function () { return Promise.resolve([]); }, mkdir: no('There are no files here'), delete: no('There are no files here'), stat: no('There are no files here') },
    print: function () { document.body.appendChild(document.createTextNode([].join.call(arguments, ' '))); }, randName: function () { return 'game-' + Math.random().toString(36).slice(2, 8); },
    ui: { alert: function (t) { window.alert(t); return Promise.resolve(); }, prompt: function (t, d) { return Promise.resolve(window.prompt(t, d)); }, setWindowTitle: function () {} }, env: 'web', appID: 'local'
  };
})();
