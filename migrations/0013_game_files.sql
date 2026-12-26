-- NexoraPlay Migration 0013: Game files in their own table
--
-- A game's file can be hundreds of kilobytes. Kept inside the games row, every list, search and
-- ranking had to read past the file of each game it looked at. With 2,500 games of 90 KB the
-- ranking took about 110 ms that way and takes 5 ms with the files apart.

CREATE TABLE IF NOT EXISTS game_files (
  game_id TEXT PRIMARY KEY NOT NULL,
  payload BLOB NOT NULL           -- NXZ1 deflate-raw compressed, validated HTML
);

INSERT OR IGNORE INTO game_files (game_id, payload)
  SELECT id, payload FROM games WHERE status = 'active';

ALTER TABLE games DROP COLUMN payload;

CREATE TRIGGER IF NOT EXISTS trg_games_file_cleanup
AFTER DELETE ON games
BEGIN
  DELETE FROM game_files WHERE game_id = OLD.id;
END;

-- ROLLBACK STEPS (manual):
-- ALTER TABLE games ADD COLUMN payload BLOB NOT NULL DEFAULT x'';
-- UPDATE games SET payload = COALESCE((SELECT payload FROM game_files WHERE game_id = games.id), x'');
-- DROP TRIGGER IF EXISTS trg_games_file_cleanup;
-- DROP TABLE IF EXISTS game_files;
