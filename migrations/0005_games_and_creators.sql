-- NexoraPlay Migration 0005: Creator games (bring-your-AI-game home)
--
-- A "game" is a stable, editable page (/g/:id) that points at one immutable,
-- content-addressed build. Creators prove ownership with a secret creator key
-- kept on their device; the server only ever stores its SHA-256 hash.

CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY NOT NULL,               -- 10-char random id used in /g/:id
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  tool TEXT NOT NULL DEFAULT 'other',         -- claude | chatgpt | gemini | cursor | antigravity | grok | copilot | other
  description TEXT NOT NULL DEFAULT '',
  creator_id TEXT NOT NULL,                   -- public creator handle id (/u/:creator_id)
  creator_key_hash TEXT NOT NULL,             -- sha256 of the secret creator key
  payload BLOB NOT NULL,                      -- NXZ1 deflate-raw compressed, validated HTML
  byte_size INTEGER NOT NULL,                 -- uncompressed HTML bytes
  stored_bytes INTEGER NOT NULL,
  build_hash TEXT NOT NULL,                   -- sha256 of the validated HTML (cache busting)
  has_scores INTEGER NOT NULL DEFAULT 0,      -- creator says the game reports scores
  visibility TEXT NOT NULL DEFAULT 'unlisted',-- unlisted | pending | listed | rejected
  status TEXT NOT NULL DEFAULT 'active',      -- active | removed
  report_count INTEGER NOT NULL DEFAULT 0,
  plays INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  listed_at INTEGER DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_games_gallery_new
  ON games (visibility, status, listed_at DESC);

CREATE INDEX IF NOT EXISTS idx_games_gallery_popular
  ON games (visibility, status, plays DESC);

CREATE INDEX IF NOT EXISTS idx_games_creator
  ON games (creator_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_games_creator_key
  ON games (creator_key_hash);

-- One like per (game, voter). voter_hash mixes the device id with the salted IP hash.
CREATE TABLE IF NOT EXISTS game_likes (
  game_id TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, voter_hash)
);

-- One report per (game, reporter IP hash). Reports never delete a game on their own:
-- three reports take it out of the public gallery and put it in front of a moderator.
CREATE TABLE IF NOT EXISTS game_reports (
  game_id TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (game_id, ip_hash)
);

CREATE INDEX IF NOT EXISTS idx_games_moderation
  ON games (visibility, report_count DESC, updated_at DESC);

-- O(1) total for the capacity check (COUNT(*) would read every row on each publish).
INSERT OR IGNORE INTO meta_counters (key, val)
VALUES ('games_total', (SELECT COUNT(*) FROM games));

CREATE TRIGGER IF NOT EXISTS trg_games_after_insert
AFTER INSERT ON games
BEGIN
  INSERT INTO meta_counters (key, val) VALUES ('games_total', 1)
  ON CONFLICT(key) DO UPDATE SET val = val + 1;
END;

CREATE TRIGGER IF NOT EXISTS trg_games_after_delete
AFTER DELETE ON games
BEGIN
  INSERT INTO meta_counters (key, val) VALUES ('games_total', 0)
  ON CONFLICT(key) DO UPDATE SET val = MAX(0, val - 1);
END;

-- DOWN
-- DROP TRIGGER IF EXISTS trg_games_after_delete;
-- DROP TRIGGER IF EXISTS trg_games_after_insert;
-- DELETE FROM meta_counters WHERE key = 'games_total';
-- DROP INDEX IF EXISTS idx_games_moderation;
-- DROP TABLE IF EXISTS game_reports;
-- DROP TABLE IF EXISTS game_likes;
-- DROP INDEX IF EXISTS idx_games_creator_key;
-- DROP INDEX IF EXISTS idx_games_creator;
-- DROP INDEX IF EXISTS idx_games_gallery_popular;
-- DROP INDEX IF EXISTS idx_games_gallery_new;
-- DROP TABLE IF EXISTS games;
