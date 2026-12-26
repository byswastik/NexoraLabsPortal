-- NexoraPlay Migration 0016: Crews
--
-- Friends who play today's game against each other. A crew is a code in a link and the devices that opened it.
-- No score is written twice: a crew's table is read from best_daily_scores by device, at most seven days back.

CREATE TABLE IF NOT EXISTS crews (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS crew_members (
  crew TEXT NOT NULL,
  device_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (crew, device_id)
) WITHOUT ROWID;

-- "Delete my data" finds a device's crews without reading the whole table
CREATE INDEX IF NOT EXISTS idx_crew_members_device ON crew_members (device_id);

-- Rollback:
-- DROP INDEX IF EXISTS idx_crew_members_device;
-- DROP TABLE IF EXISTS crew_members;
-- DROP TABLE IF EXISTS crews;
