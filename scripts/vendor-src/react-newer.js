/**
 * What React 19 added, for the React 18 a made game gets: AI tools write for 19, while the 3D and
 * chart libraries kept here are made for 18. scripts/vendor-libraries.js puts this behind React's
 * own files: the contexts that are their own provider, `ref` as an ordinary prop, refs that clean up
 * after themselves, forms with an action, and the newer hooks.
 */
(function (R) {
  if (!R || !R.createElement || R.use) return;
  var CONTEXT = Symbol.for('react.context'), MEMO = Symbol.for('react.memo');
  var tidied = new WeakMap();
  var plain = function (t) { return typeof t === 'function' && !(t.prototype && t.prototype.isReactComponent); };
  // A ref may hand back a function that cleans up; React 18 would call the ref with null instead
  var tidy = function (ref) {
    var known = tidied.get(ref);
    if (known) return known;
    var after = new Map();
    var latest = null;
    known = function (node) {
      if (node !== null) { latest = node; var end = ref(node); if (typeof end === 'function') after.set(node, end); return; }
      var key = after.has(latest) ? latest : after.keys().next().value;
      var clean = after.get(key);
      if (clean) { after.delete(key); clean(); } else ref(null);
    };
    tidied.set(ref, known);
    tidied.set(known, known);
    return known;
  };
  var withAction = function (props) {
    var action = props.action, before = props.onSubmit, next = Object.assign({}, props);
    delete next.action;
    next.onSubmit = function (e) {
      if (before) before(e);
      if (e.defaultPrevented) return;
      e.preventDefault();
      var form = e.currentTarget, by = e.nativeEvent && e.nativeEvent.submitter, data;
      try { data = new FormData(form, by); } catch (_) { data = new FormData(form); }
      Promise.resolve((by && by.__nexoraAction || action)(data)).then(function () { if (form.isConnected) form.reset(); });
    };
    return next;
  };
  var fix = function (el) {
    var t = el.type;
    if (typeof t === 'string') {
      if (typeof el.ref === 'function') el.ref = tidy(el.ref);
      if (t === 'form' && typeof el.props.action === 'function') el.props = withAction(el.props);
    } else if (t && t.$$typeof === CONTEXT) {
      if ('value' in el.props) el.type = t.Provider;
    } else if (el.ref != null && (plain(t) || (t && t.$$typeof === MEMO && plain(t.type)))) {
      el.props = Object.assign({}, el.props, { ref: el.ref });
      el.ref = null;
    }
    return el;
  };
  Object.defineProperty(R, '__nexoraFix', { value: fix });
  ['createElement', 'cloneElement'].forEach(function (name) {
    var own = R[name];
    R[name] = function () { return fix(own.apply(this, arguments)); };
  });

  R.use = function (thing) {
    if (thing && thing.$$typeof === CONTEXT) return R.useContext(thing);
    if (!thing || typeof thing.then !== 'function') throw new Error('use() takes a context or a promise');
    if (thing.status === 'fulfilled') return thing.value;
    if (thing.status === 'rejected') throw thing.reason;
    if (!thing.status) {
      thing.status = 'pending';
      thing.then(function (v) { thing.status = 'fulfilled'; thing.value = v; }, function (e) { thing.status = 'rejected'; thing.reason = e; });
    }
    throw thing;
  };
  R.useActionState = function (action, first) {
    var state = R.useState(first), busy = R.useState(0), line = R.useRef(null), latest = R.useRef(action);
    latest.current = action;
    if (!line.current) line.current = Promise.resolve(first);
    var failed = R.useState(null);
    if (failed[0]) throw failed[0].error;
    var run = R.useCallback(function (payload) {
      busy[1](function (n) { return n + 1; });
      line.current = line.current.then(function (before) {
        return Promise.resolve(latest.current(before, payload)).then(function (now) { state[1](function () { return now; }); return now; }, function (error) { failed[1]({ error: error }); return before; });
      }).then(function (now) { busy[1](function (n) { return n - 1; }); return now; });
    }, []);
    return [state[0], run, busy[0] > 0];
  };
  R.useOptimistic = function (value, change) {
    var held = R.useState({ over: value, list: [] });
    var latest = R.useRef(value);
    latest.current = value;
    var add = R.useCallback(function (step) {
      held[1](function (h) { return { over: latest.current, list: (h.over === latest.current ? h.list : []).concat([step]) }; });
    }, []);
    var now = held[0].over === value ? held[0].list.reduce(function (v, step) { return change ? change(v, step) : typeof step === 'function' ? step(v) : step; }, value) : value;
    return [now, add];
  };
  R.useEffectEvent = function (fn) {
    var latest = R.useRef(fn);
    R.useInsertionEffect(function () { latest.current = fn; });
    return R.useCallback(function () { return latest.current.apply(this, arguments); }, []);
  };
  var transition = R.useTransition;
  R.useTransition = function () {
    var own = transition(), busy = R.useState(0);
    var start = R.useCallback(function (fn) {
      own[1](function () {
        var work = fn();
        if (!work || typeof work.then !== 'function') return;
        busy[1](function (n) { return n + 1; });
        var done = function () { busy[1](function (n) { return n - 1; }); };
        work.then(done, done);
      });
    }, []);
    return [own[0] || busy[0] > 0, start];
  };
  R.Activity = function (props) { return props.mode === 'hidden' ? null : R.createElement(R.Fragment, null, props.children); };
  R.ViewTransition = function (props) { return R.createElement(R.Fragment, null, props.children); };
  R.cache = function (fn) { return fn; };
})(typeof module === 'object' && module && module.exports && module.exports.createElement ? module.exports : globalThis.React);
