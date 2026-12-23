-- NexoraPlay Migration 0015: The same file twice in the gallery
--
-- Anybody can save a game's file and publish it under another name. The gallery takes each file once;
-- this index finds the first one without reading the whole table. It holds gallery games only.

CREATE INDEX IF NOT EXISTS idx_games_gallery_build
  ON games (build_hash) WHERE visibility = 'listed';

-- Rollback:
-- DROP INDEX IF EXISTS idx_games_gallery_build;
