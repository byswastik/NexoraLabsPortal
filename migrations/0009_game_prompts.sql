-- NexoraPlay Migration 0009: Shared prompts
--
-- A maker can share the prompt they gave their AI tool ("how it was made"). Plain text, shown
-- escaped on the game's own page only; gallery listings never select it.

ALTER TABLE games ADD COLUMN prompt TEXT DEFAULT NULL;

-- DOWN
-- ALTER TABLE games DROP COLUMN prompt;
