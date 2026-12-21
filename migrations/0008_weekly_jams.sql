-- NexoraPlay Migration 0008: Weekly themes (jams)
--
-- A creator can enter a gallery game into the week's theme while that week runs. The week id
-- (its Monday as YYYY-MM-DD, see shared/jams.js) is stored on the game and never moves to a
-- later week, so past themes keep their entries as an archive.

ALTER TABLE games ADD COLUMN jam TEXT DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_games_jam
  ON games (jam, visibility, status, likes DESC);

-- DOWN
-- DROP INDEX IF EXISTS idx_games_jam;
-- ALTER TABLE games DROP COLUMN jam;
