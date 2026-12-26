-- NexoraPlay Migration 0011: what happened after a moderator looked
--
-- A maker can change a gallery game any time without waiting for a new approval. `changed_at` is
-- the last change to anything visitors see, `looked_at` the last time a moderator looked, so
-- /admin can list the gallery games nobody has seen as they are now. That includes games that went
-- in by themselves (AUTO_APPROVE_LISTINGS).

ALTER TABLE games ADD COLUMN looked_at INTEGER DEFAULT NULL;
ALTER TABLE games ADD COLUMN changed_at INTEGER DEFAULT NULL;
UPDATE games SET looked_at = listed_at WHERE listed_at IS NOT NULL;

-- DOWN
-- ALTER TABLE games DROP COLUMN changed_at;
-- ALTER TABLE games DROP COLUMN looked_at;
