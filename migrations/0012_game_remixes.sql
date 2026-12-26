-- NexoraPlay Migration 0012: Remixes
--
-- `remixable`: the maker lets others take the game's code and change it with their own AI tool.
-- `remix_of`: the game a remix began from. It is written once, on publishing, and never changes.

ALTER TABLE games ADD COLUMN remixable INTEGER NOT NULL DEFAULT 0;
ALTER TABLE games ADD COLUMN remix_of TEXT DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_games_remix_of
  ON games (remix_of, likes DESC) WHERE remix_of IS NOT NULL;

-- DOWN
-- DROP INDEX IF EXISTS idx_games_remix_of;
-- ALTER TABLE games DROP COLUMN remix_of;
-- ALTER TABLE games DROP COLUMN remixable;
