/**
 * IndexedDB for a frame without an origin, where the real one throws at the first `open`. A game that
 * keeps its progress there, by hand or through a small library (idb, localForage, Dexie), would stop at
 * that line. This one lives in memory and is written into the game's own save, which the page keeps.
 *
 * A string, because it becomes part of the script that runs in the frame before the game does.
 * `keepText(text)` stores the whole of it, `keptText` is what was stored last time; `write` does so at
 * once, for a game that is about to go.
 */
export const GAME_DATABASE_SCRIPT = String.raw`
  function makeDatabases(keptText, keepText) {
    var all = Object.create(null); // name -> { version, stores: { name -> { keyPath, auto, next, indexes, rows: [[key, value]] } } }
    // JSON makes words of dates: they are kept under a name of their own
    var DATE = '\u0001date';
    try { all = Object.assign(all, JSON.parse(keptText || '{}', function (k, v) { return v && typeof v === 'object' && DATE in v ? new Date(v[DATE]) : v; })); } catch (_) {}
    function pack(v) {
      if (v instanceof Date) { var d = {}; d[DATE] = +v; return d; }
      if (Array.isArray(v)) return v.map(pack);
      if (v === null || typeof v !== 'object') return v;
      var out = {};
      Object.keys(v).forEach(function (k) { out[k] = pack(v[k]); });
      return out;
    }

    function plain(v, deep) {
      if (v instanceof Date) return true;
      if (v === null || typeof v !== 'object') return typeof v !== 'bigint' && typeof v !== 'function';
      if (deep > 40 || !(Array.isArray(v) || Object.prototype.toString.call(v) === '[object Object]')) return false;
      return Object.keys(v).every(function (k) { return plain(v[k], deep + 1); });
    }
    var due = 0;
    function save() { due = due || setTimeout(write, 30); }
    function write() {
      if (!due) return;
      clearTimeout(due);
      due = 0;
      // Pictures and other raw data stay in memory only: they would not fit
      var out = {};
      Object.keys(all).forEach(function (d) {
        out[d] = { version: all[d].version, stores: {} };
        Object.keys(all[d].stores).forEach(function (s) {
          var store = all[d].stores[s];
          out[d].stores[s] = Object.assign({}, store, { rows: store.rows.filter(function (r) { return plain(r[0], 0) && plain(r[1], 0); }).map(pack) });
        });
      });
      try { keepText(JSON.stringify(out)); } catch (_) {}
    }
    function fail(name, text) { return new DOMException(text || name, name); }
    function copy(v) { try { return structuredClone(v); } catch (_) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); } }

    // Keys sort by kind first: numbers, dates, words, raw data, lists
    function kind(k) {
      if (typeof k === 'number' && k === k) return 1;
      if (k instanceof Date) return 2;
      if (typeof k === 'string') return 3;
      if (k instanceof ArrayBuffer || ArrayBuffer.isView(k)) return 4;
      if (Array.isArray(k) && k.every(kind)) return 5;
      return 0;
    }
    function cmp(a, b) {
      var x = kind(a), y = kind(b);
      if (!x || !y) throw fail('DataError', 'The parameter is not a valid key.');
      if (x !== y) return x < y ? -1 : 1;
      if (x === 5) {
        for (var i = 0; i < a.length && i < b.length; i++) { var c = cmp(a[i], b[i]); if (c) return c; }
        return a.length - b.length ? (a.length < b.length ? -1 : 1) : 0;
      }
      if (x === 4) return cmp([].slice.call(new Uint8Array(a.buffer || a)), [].slice.call(new Uint8Array(b.buffer || b)));
      a = x === 2 ? +a : a; b = x === 2 ? +b : b;
      return a < b ? -1 : a > b ? 1 : 0;
    }
    function fits(query, key) {
      if (query === undefined || query === null) return true;
      if (typeof query === 'object' && 'lowerOpen' in query) {
        var lo = query.lower === undefined ? 1 : cmp(key, query.lower), hi = query.upper === undefined ? -1 : cmp(key, query.upper);
        return (lo > 0 || (lo === 0 && !query.lowerOpen)) && (hi < 0 || (hi === 0 && !query.upperOpen));
      }
      return cmp(query, key) === 0;
    }
    function at(value, path) {
      if (Array.isArray(path)) { var list = path.map(function (p) { return at(value, p); }); return list.every(kind) ? list : undefined; }
      return path === '' ? value : String(path).split('.').reduce(function (v, p) { return v === undefined || v === null ? undefined : v[p]; }, value);
    }
    function names(list) {
      list = list.slice().sort();
      list.contains = function (n) { return list.indexOf(n) >= 0; };
      list.item = function (i) { return i in list ? list[i] : null; };
      return list;
    }

    class Heard extends EventTarget {
      _fire(type, more) {
        var e = Object.assign(new Event(type, { bubbles: false, cancelable: true }), more || {});
        if (typeof this['on' + type] === 'function') {
          var me = this, once = function (ev) { me.removeEventListener(type, once); me['on' + type](ev); };
          this.addEventListener(type, once);
        }
        this.dispatchEvent(e);
        return e;
      }
    }
    class IDBRequest extends Heard {
      constructor(source, tx) {
        super();
        this.result = undefined; this.error = null; this.readyState = 'pending';
        this.source = source || null; this.transaction = tx || null;
        this.onsuccess = null; this.onerror = null;
      }
      _done(value, error) {
        this.readyState = 'done';
        this.result = error ? undefined : value;
        this.error = error || null;
        return this._fire(error ? 'error' : 'success');
      }
    }
    class IDBOpenDBRequest extends IDBRequest {
      constructor() { super(); this.onupgradeneeded = null; this.onblocked = null; }
    }
    class IDBTransaction extends Heard {
      constructor(db, list, mode) {
        super();
        this.db = db; this.mode = mode; this.error = null; this.objectStoreNames = names(list);
        this._open = 0; this._over = false; this._changed = false;
        this.oncomplete = null; this.onerror = null; this.onabort = null;
        this._before = mode === 'readonly' ? null : list.map(function (n) { var s = db._of.stores[n]; return [n, s && Object.assign({}, s, { rows: s.rows.slice() })]; });
        this._look();
      }
      _look() {
        var me = this;
        clearTimeout(this._wait);
        this._wait = setTimeout(function () {
          if (me._over || me._open) return;
          me._over = true;
          if (me._changed) save();
          me._fire('complete');
        }, 0);
      }
      // The work is done at once and told about a moment later, one answer after the other
      _ask(source, work, request) {
        var me = this, value, error = null;
        if (this._over) throw fail('TransactionInactiveError', 'The transaction has finished.');
        var r = request || new IDBRequest(source, this);
        r.readyState = 'pending';
        try { value = work(); } catch (err) { if (err.name === 'DataError' || err.name === 'ReadOnlyError') throw err; error = err; }
        this._open++;
        Promise.resolve().then(function () {
          me._open--;
          if (me._over) return;
          var e = r._done(value, error);
          if (error && !e.defaultPrevented) { me.error = error; me._fire('error'); me.abort(); } else me._look();
        });
        return r;
      }
      _write() { if (this.mode === 'readonly') throw fail('ReadOnlyError', 'The transaction is read-only.'); this._changed = true; }
      objectStore(name) {
        if (!this.db._of.stores[name] || !this.objectStoreNames.contains(name)) throw fail('NotFoundError', 'There is no store called ' + name + '.');
        return new IDBObjectStore(this, name);
      }
      commit() {}
      abort() {
        if (this._over) return;
        var stores = this.db._of.stores;
        this._over = true;
        (this._before || []).forEach(function (b) { if (b[1]) stores[b[0]] = b[1]; });
        var me = this;
        setTimeout(function () { me._fire('abort'); }, 0);
      }
    }

    // One cursor that moves on, as in a browser, and not a new one for each record
    function walk(owner, source, list, direction, withValue) {
      var tx = owner.transaction, i = -1, c = Object.create((withValue ? IDBCursorWithValue : IDBCursor).prototype);
      c.source = source; c.direction = direction || 'next'; c._owner = owner;
      c._move = function (n) {
        i += n;
        if (i >= list.length) return null;
        c.key = list[i][0]; c.primaryKey = list[i][1];
        if (withValue) c.value = copy(list[i][2]);
        return c;
      };
      c._ahead = function (key) {
        var down = /^prev/.test(c.direction), j = i + 1;
        while (j < list.length && (down ? cmp(list[j][0], key) > 0 : cmp(list[j][0], key) < 0)) j++;
        return j - i;
      };
      c._to = function (n) { tx._ask(source, function () { return c._move(n); }, c.request); };
      c.request = tx._ask(source, function () { return c._move(1); });
      return c.request;
    }
    class IDBCursor {
      advance(n) { this._to(n); }
      continue(key) { this._to(key === undefined ? 1 : this._ahead(key)); }
      continuePrimaryKey(key) { this.continue(key); }
      update(value) { return this._owner._put(value, this._owner.keyPath === null ? this.primaryKey : undefined, true); }
      delete() { return this._owner.delete(this.primaryKey); }
    }
    class IDBCursorWithValue extends IDBCursor {}

    function turned(list, direction) {
      if (/^prev/.test(direction || '')) list = list.slice().reverse();
      return /unique$/.test(direction || '') ? list.filter(function (r, i) { return !i || cmp(r[0], list[i - 1][0]); }) : list;
    }
    // Reading is the same for a store and for one of its indexes: a list of [key, primary key, value]
    class Readable {
      get(q) { var s = this; return this._ask(function () { var r = s._rows(q)[0]; return r && copy(r[2]); }); }
      getKey(q) { var s = this; return this._ask(function () { var r = s._rows(q)[0]; return r && r[1]; }); }
      getAll(q, n) { var s = this; return this._ask(function () { return s._rows(q).slice(0, n || undefined).map(function (r) { return copy(r[2]); }); }); }
      getAllKeys(q, n) { var s = this; return this._ask(function () { return s._rows(q).slice(0, n || undefined).map(function (r) { return r[1]; }); }); }
      count(q) { var s = this; return this._ask(function () { return s._rows(q).length; }); }
      openCursor(q, d) { return walk(this._store || this, this, turned(this._rows(q), d), d, true); }
      openKeyCursor(q, d) { return walk(this._store || this, this, turned(this._rows(q), d), d, false); }
      _ask(work) { return (this._store || this).transaction._ask(this, work); }
    }
    class IDBObjectStore extends Readable {
      constructor(tx, name) {
        super();
        this.transaction = tx; this.name = name;
        var of = this._of();
        this.keyPath = of.keyPath; this.autoIncrement = of.auto;
      }
      get indexNames() { return names(Object.keys(this._of().indexes)); }
      _of() { return this.transaction.db._of.stores[this.name]; }
      _rows(q) { return this._of().rows.filter(function (r) { return fits(q, r[0]); }).map(function (r) { return [r[0], r[0], r[1]]; }); }
      _put(value, key, over) {
        var s = this, of = this._of();
        this.transaction._write();
        value = copy(value);
        if (of.keyPath !== null) key = at(value, of.keyPath);
        if (key === undefined && of.auto) {
          key = of.next;
          if (of.keyPath !== null) value[of.keyPath] = key;
        }
        if (!kind(key)) throw fail('DataError', 'The record has no valid key.');
        return this._ask(function () {
          if (of.auto && typeof key === 'number' && key >= of.next) of.next = Math.floor(key) + 1;
          var i = of.rows.findIndex(function (r) { return cmp(r[0], key) >= 0; });
          var there = i >= 0 && cmp(of.rows[i][0], key) === 0;
          if (there && !over) throw fail('ConstraintError', 'The key is in the store already.');
          Object.keys(of.indexes).forEach(function (n) {
            var ix = of.indexes[n], mine = ix.unique ? at(value, ix.keyPath) : undefined;
            if (kind(mine) && s.index(n)._rows(mine).some(function (r) { return cmp(r[1], key); })) throw fail('ConstraintError', 'The index ' + n + ' allows each value once.');
          });
          of.rows.splice(i < 0 ? of.rows.length : i, there ? 1 : 0, [key, value]);
          return key;
        });
      }
      put(value, key) { return this._put(value, key, true); }
      add(value, key) { return this._put(value, key, false); }
      delete(q) {
        var of = this._of();
        this.transaction._write();
        return this._ask(function () { of.rows = of.rows.filter(function (r) { return !fits(q, r[0]); }); });
      }
      clear() { var of = this._of(); this.transaction._write(); return this._ask(function () { of.rows = []; }); }
      createIndex(name, keyPath, o) {
        this._of().indexes[name] = { keyPath: keyPath, unique: !!(o && o.unique), multi: !!(o && o.multiEntry) };
        this.transaction._changed = true;
        return this.index(name);
      }
      deleteIndex(name) { delete this._of().indexes[name]; this.transaction._changed = true; }
      index(name) {
        if (!this._of().indexes[name]) throw fail('NotFoundError', 'There is no index called ' + name + '.');
        return new IDBIndex(this, name);
      }
    }
    class IDBIndex extends Readable {
      constructor(store, name) {
        super();
        var of = store._of().indexes[name];
        this._store = store; this.objectStore = store; this.name = name;
        this.keyPath = of.keyPath; this.unique = of.unique; this.multiEntry = of.multi;
      }
      _rows(q) {
        var me = this, out = [];
        this._store._of().rows.forEach(function (r) {
          var k = at(r[1], me.keyPath);
          (me.multiEntry && Array.isArray(k) ? k : [k]).forEach(function (one) { if (kind(one) && fits(q, one)) out.push([one, r[0], r[1]]); });
        });
        return out.sort(function (a, b) { return cmp(a[0], b[0]) || cmp(a[1], b[1]); });
      }
    }
    class IDBDatabase extends Heard {
      constructor(name, of) { super(); this.name = name; this._of = of; this.onversionchange = null; this.onclose = null; this.onerror = null; this.onabort = null; }
      get version() { return this._of.version; }
      get objectStoreNames() { return names(Object.keys(this._of.stores)); }
      createObjectStore(name, o) {
        if (!this._upgrade || this._upgrade._over) throw fail('InvalidStateError', 'Stores are made while the version changes.');
        if (this._of.stores[name]) throw fail('ConstraintError', 'There is a store called ' + name + ' already.');
        this._of.stores[name] = { keyPath: o && o.keyPath !== undefined ? o.keyPath : null, auto: !!(o && o.autoIncrement), next: 1, indexes: {}, rows: [] };
        this._upgrade.objectStoreNames = this.objectStoreNames;
        this._upgrade._changed = true;
        return this._upgrade.objectStore(name);
      }
      deleteObjectStore(name) { delete this._of.stores[name]; if (this._upgrade) this._upgrade._changed = true; }
      transaction(list, mode) {
        list = typeof list === 'string' ? [list] : Array.from(list);
        var me = this;
        list.forEach(function (n) { if (!me._of.stores[n]) throw fail('NotFoundError', 'There is no store called ' + n + '.'); });
        return new IDBTransaction(this, list, mode || 'readonly');
      }
      close() {}
    }
    class IDBFactory {
      open(name, version) {
        name = String(name);
        if (version !== undefined && !(version >= 1)) throw new TypeError('The version has to be 1 or more.');
        var r = new IDBOpenDBRequest();
        setTimeout(function () {
          var of = all[name] || (all[name] = { version: 0, stores: {} });
          var old = of.version, want = version === undefined ? old || 1 : Math.floor(version);
          if (want < old) return r._done(undefined, fail('VersionError', 'The database has a newer version.'));
          var db = new IDBDatabase(name, of);
          if (want === old) return r._done(db);
          of.version = want;
          var tx = db._upgrade = new IDBTransaction(db, Object.keys(of.stores), 'versionchange');
          tx._changed = true;
          r.result = db; r.transaction = tx; r.readyState = 'done';
          tx.addEventListener('complete', function () { r.transaction = null; r._done(db); });
          tx.addEventListener('abort', function () { of.version = old; r.transaction = null; r._done(undefined, tx.error || fail('AbortError', 'The version change was stopped.')); });
          r._fire('upgradeneeded', { oldVersion: old, newVersion: want });
        }, 0);
        return r;
      }
      deleteDatabase(name) {
        var r = new IDBOpenDBRequest();
        setTimeout(function () { delete all[name]; save(); r._done(undefined); }, 0);
        return r;
      }
      databases() { return Promise.resolve(Object.keys(all).map(function (n) { return { name: n, version: all[n].version }; })); }
      cmp(a, b) { return cmp(a, b); }
    }
    return { write: write, names: { indexedDB: new IDBFactory(), IDBFactory: IDBFactory, IDBRequest: IDBRequest, IDBOpenDBRequest: IDBOpenDBRequest, IDBDatabase: IDBDatabase, IDBTransaction: IDBTransaction, IDBObjectStore: IDBObjectStore, IDBIndex: IDBIndex, IDBCursor: IDBCursor, IDBCursorWithValue: IDBCursorWithValue } };
  }
`;
