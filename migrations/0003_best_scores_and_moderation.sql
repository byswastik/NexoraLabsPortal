-- NexoraPlay Migration 0003: Materialized Best Scores, O(1) Meta Counters,
-- Run Anti-Cheat Tokens & Cartridge Moderation/Quarantine

-- 1. Materialized All-Time Best Scores (O(limit) index scan; PK per game + device identity)
CREATE TABLE IF NOT EXISTS best_scores (
  game_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  seed TEXT NOT NULL DEFAULT '',
  achieved_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_best_scores_board
  ON best_scores (game_id, score DESC, achieved_at ASC);

-- 2. Materialized Daily Best Scores (O(limit) index scan per UTC day + device identity)
CREATE TABLE IF NOT EXISTS best_daily_scores (
  game_id TEXT NOT NULL,
  seed TEXT NOT NULL,
  device_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  achieved_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, seed, device_id)
);

CREATE INDEX IF NOT EXISTS idx_best_daily_scores_board
  ON best_daily_scores (game_id, seed, score DESC, achieved_at ASC);

-- 3. O(1) Metadata Counters (replaces full-table SELECT COUNT(*) scans on D1 Free Tier)
CREATE TABLE IF NOT EXISTS meta_counters (
  key TEXT PRIMARY KEY NOT NULL,
  val INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO meta_counters (key, val)
VALUES ('cartridges_total', (SELECT COUNT(*) FROM cartridges));

CREATE TRIGGER IF NOT EXISTS trg_cartridges_after_insert
AFTER INSERT ON cartridges
BEGIN
  INSERT INTO meta_counters (key, val) VALUES ('cartridges_total', 1)
  ON CONFLICT(key) DO UPDATE SET val = val + 1;
END;

CREATE TRIGGER IF NOT EXISTS trg_cartridges_after_delete
AFTER DELETE ON cartridges
BEGIN
  INSERT INTO meta_counters (key, val) VALUES ('cartridges_total', 0)
  ON CONFLICT(key) DO UPDATE SET val = MAX(0, val - 1);
END;

-- 4. Cartridge Moderation Status & Community Abuse Reporting (3 unique IP hashes -> quarantine)
ALTER TABLE cartridges ADD COLUMN status TEXT NOT NULL DEFAULT 'active';

CREATE INDEX IF NOT EXISTS idx_cartridges_status_created_at
  ON cartridges (status, created_at DESC);

CREATE TABLE IF NOT EXISTS cartridge_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cartridge_id TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  UNIQUE (cartridge_id, ip_hash)
);

CREATE INDEX IF NOT EXISTS idx_cartridge_reports_cartridge
  ON cartridge_reports (cartridge_id);

-- 5. Single-Use Run Tokens for Score Anti-Cheat Replay Protection
CREATE TABLE IF NOT EXISTS run_tokens (
  jti TEXT PRIMARY KEY NOT NULL,
  game_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  used_at INTEGER DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_run_tokens_started_at
  ON run_tokens (started_at);

-- DOWN
-- DROP INDEX IF EXISTS idx_run_tokens_started_at;
-- DROP TABLE IF EXISTS run_tokens;
-- DROP INDEX IF EXISTS idx_cartridge_reports_cartridge;
-- DROP TABLE IF EXISTS cartridge_reports;
-- DROP INDEX IF EXISTS idx_cartridges_status_created_at;
-- ALTER TABLE cartridges DROP COLUMN status;
-- DROP TRIGGER IF EXISTS trg_cartridges_after_delete;
-- DROP TRIGGER IF EXISTS trg_cartridges_after_insert;
-- DROP TABLE IF EXISTS meta_counters;
-- DROP INDEX IF EXISTS idx_best_daily_scores_board;
-- DROP TABLE IF EXISTS best_daily_scores;
-- DROP INDEX IF EXISTS idx_best_scores_board;
-- DROP TABLE IF EXISTS best_scores;
