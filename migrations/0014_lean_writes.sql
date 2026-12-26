-- NexoraPlay Migration 0014: Fewer rows written per visit
--
-- Cloudflare's free plan stops a database at 100,000 rows written a day, and an index entry counts
-- as a row of its own. One score sent wrote and later deleted about 34 rows; it is 13 now:
--  - `scores` kept every score ever sent, and nothing read it. The boards live in best_scores and
--    best_daily_scores.
--  - Tables found by their own key are WITHOUT ROWID, so the key is the table and not a second one.
--  - run_tokens and cart_rate_limits are keyed by time first: old rows are found without an index.

DROP TABLE IF EXISTS scores;

DROP TABLE IF EXISTS run_tokens;
CREATE TABLE run_tokens (
  started_at INTEGER NOT NULL,
  jti TEXT NOT NULL,
  game_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  used_at INTEGER DEFAULT NULL,
  PRIMARY KEY (started_at, jti)
) WITHOUT ROWID;

DROP TABLE IF EXISTS cart_rate_limits;
CREATE TABLE cart_rate_limits (
  window_hour INTEGER NOT NULL,
  ip_hash TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (window_hour, ip_hash)
) WITHOUT ROWID;

CREATE TABLE best_scores_lean (
  game_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  seed TEXT NOT NULL DEFAULT '',
  achieved_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, device_id)
) WITHOUT ROWID;
INSERT INTO best_scores_lean SELECT game_id, device_id, player_name, score, seed, achieved_at FROM best_scores;
DROP TABLE best_scores;
ALTER TABLE best_scores_lean RENAME TO best_scores;
CREATE INDEX idx_best_scores_board ON best_scores (game_id, score DESC, achieved_at ASC);
CREATE INDEX idx_best_scores_device_id ON best_scores (device_id);

CREATE TABLE best_daily_scores_lean (
  game_id TEXT NOT NULL,
  seed TEXT NOT NULL,
  device_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  achieved_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, seed, device_id)
) WITHOUT ROWID;
INSERT INTO best_daily_scores_lean SELECT game_id, seed, device_id, player_name, score, achieved_at FROM best_daily_scores;
DROP TABLE best_daily_scores;
ALTER TABLE best_daily_scores_lean RENAME TO best_daily_scores;
CREATE INDEX idx_best_daily_scores_board ON best_daily_scores (game_id, seed, score DESC, achieved_at ASC);
CREATE INDEX idx_best_daily_scores_device_id ON best_daily_scores (device_id);

CREATE TABLE game_likes_lean (
  game_id TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, voter_hash)
) WITHOUT ROWID;
INSERT INTO game_likes_lean SELECT game_id, voter_hash, created_at FROM game_likes;
DROP TABLE game_likes;
ALTER TABLE game_likes_lean RENAME TO game_likes;

-- DOWN
-- The old shape is a slower one, not another one: recreate `scores` from 0001 if it is ever wanted.
