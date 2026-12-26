-- NexoraPlay Migration 0010: Picks
--
-- A moderator plays a listed game (on a phone) and picks it, with one line on why it is worth
-- five minutes. Picks are what the gallery opens on and what the weekly Picks page lists.

ALTER TABLE games ADD COLUMN picked_at INTEGER DEFAULT NULL;
ALTER TABLE games ADD COLUMN pick_note TEXT DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_games_picked ON games (picked_at) WHERE picked_at IS NOT NULL;

-- DOWN
-- DROP INDEX IF EXISTS idx_games_picked;
-- ALTER TABLE games DROP COLUMN pick_note;
-- ALTER TABLE games DROP COLUMN picked_at;
