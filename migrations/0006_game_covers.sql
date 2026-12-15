-- NexoraPlay Migration 0006: Game cover pictures
--
-- When a creator publishes, the browser grabs a frame of the running game and sends it as a
-- small WebP/JPEG/PNG (checked by magic bytes and size on the server). Covers live in their own
-- table so gallery queries never read image bytes. cover_version busts caches when it changes.

ALTER TABLE games ADD COLUMN cover_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS game_covers (
  game_id TEXT PRIMARY KEY NOT NULL,
  mime TEXT NOT NULL,             -- image/webp | image/jpeg | image/png
  bytes BLOB NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TRIGGER IF NOT EXISTS trg_games_cover_cleanup
AFTER DELETE ON games
BEGIN
  DELETE FROM game_covers WHERE game_id = OLD.id;
END;

-- DOWN
-- DROP TRIGGER IF EXISTS trg_games_cover_cleanup;
-- DROP TABLE IF EXISTS game_covers;
-- ALTER TABLE games DROP COLUMN cover_version;
