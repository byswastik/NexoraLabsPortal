-- NexoraPlay Cloudflare D1 Edge Persistence Schema (v2.0)
-- Migration 0001: Immutable Content-Addressed AI Cartridges, Leaderboards & Rate Limits

CREATE TABLE IF NOT EXISTS cartridges (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT 'Anonymous Creator',
  payload BLOB NOT NULL,
  byte_size INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cartridges_created_at
  ON cartridges (created_at DESC);

CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  seed TEXT DEFAULT '',
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_game_score
  ON scores (game_id, score DESC, created_at ASC);

CREATE TABLE IF NOT EXISTS cart_rate_limits (
  ip_hash TEXT NOT NULL,
  window_hour INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (ip_hash, window_hour)
);

-- DOWN
-- DROP INDEX IF EXISTS idx_cartridges_created_at;
-- DROP INDEX IF EXISTS idx_scores_game_score;
-- DROP TABLE IF EXISTS cart_rate_limits;
-- DROP TABLE IF EXISTS scores;
-- DROP TABLE IF EXISTS cartridges;
