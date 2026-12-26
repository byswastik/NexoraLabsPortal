/**
 * Test harness for Pages Functions: a real SQLite database (node:sqlite) behind a D1-shaped
 * adapter that runs every migration file, plus an in-memory stand-in for caches.default.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function listMigrationFiles() {
  return fs.readdirSync(path.join(ROOT_DIR, 'migrations'))
    .filter(f => /^\d{4}_.+\.sql$/.test(f))
    .sort()
    .map(f => path.join('migrations', f));
}

export function createSqliteD1(migrations = listMigrationFiles()) {
  const sqlite = new DatabaseSync(':memory:');
  for (const rel of migrations) {
    sqlite.exec(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
  }
  const queries = [];
  const bound = (sql, params) => {
    const normalized = sql.replace(/\s+/g, ' ').trim();
    return {
      async first() {
        queries.push(normalized);
        const row = sqlite.prepare(normalized).get(...params);
        return row === undefined ? null : { ...row };
      },
      async all() {
        queries.push(normalized);
        return { success: true, results: sqlite.prepare(normalized).all(...params).map(r => ({ ...r })) };
      },
      async run() {
        queries.push(normalized);
        // Real D1 counts rows that triggers write in meta.changes too (an INSERT that fires a
        // counter trigger reports 2), so the harness does the same instead of SQLite's own count.
        const before = Number(sqlite.prepare('SELECT total_changes() AS n').get().n || 0);
        const info = sqlite.prepare(normalized).run(...params);
        const after = Number(sqlite.prepare('SELECT total_changes() AS n').get().n || 0);
        return { success: true, meta: { changes: after - before, last_row_id: Number(info.lastInsertRowid || 0) } };
      }
    };
  };
  return {
    sqlite,
    queries,
    prepare(sql) {
      const stmt = bound(sql, []);
      return { ...stmt, bind: (...params) => bound(sql, params) };
    },
    async batch(stmts) {
      sqlite.exec('BEGIN');
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    }
  };
}

export function createEdgeCache() {
  const store = new Map();
  return {
    store,
    /** How often the cache was asked: the free plan allows one request 50 calls. */
    calls: 0,
    async match(req) {
      this.calls++;
      const e = store.get(typeof req === 'string' ? req : req.url);
      return e ? new Response(e.body.slice(0), { status: e.status, headers: new Headers(e.headers) }) : undefined;
    },
    async put(req, res) {
      this.calls++;
      store.set(typeof req === 'string' ? req : req.url, {
        status: res.status,
        headers: Array.from(res.headers.entries()),
        body: new Uint8Array(await res.arrayBuffer())
      });
    },
    async delete(req) {
      this.calls++;
      return store.delete(typeof req === 'string' ? req : req.url);
    }
  };
}
