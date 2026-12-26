-- NexoraPlay Migration 0017: Live rooms
--
-- Two devices that want to play each other find one another here: the guest leaves an offer, the host an
-- answer, and from then on they talk directly. A room is gone once both have what they need, or after an hour.

CREATE TABLE IF NOT EXISTS live_rooms (
  code TEXT PRIMARY KEY,
  host_key TEXT NOT NULL,
  game_id TEXT NOT NULL,
  host_name TEXT NOT NULL,
  guest_name TEXT NOT NULL DEFAULT '',
  guest_key TEXT NOT NULL DEFAULT '',
  offer TEXT NOT NULL DEFAULT '',
  answer TEXT NOT NULL DEFAULT '',
  made_at INTEGER NOT NULL
) WITHOUT ROWID;

-- Old rooms are cleared out without reading the whole table
CREATE INDEX IF NOT EXISTS idx_live_rooms_made ON live_rooms (made_at);

-- Made games that two people can play live, each on a device of their own
ALTER TABLE games ADD COLUMN live INTEGER NOT NULL DEFAULT 0;

-- Rollback:
-- ALTER TABLE games DROP COLUMN live;
-- DROP INDEX IF EXISTS idx_live_rooms_made;
-- DROP TABLE IF EXISTS live_rooms;
