-- NexoraPlay Migration 0004: Two-Stage Cartridge Review Queue,
-- Privacy Deletion Indexes & 30-Day Scores Retention Pruning Index

-- 1. Two-Stage Cartridge Moderation Review Queue
--    Stage 1 (>= 3 unique reporter IP hashes): queued with status='review' while cartridge remains active
--    Stage 2 (>= 5 unique reporter IP hashes): cartridge quarantined + review queue updated to 'quarantined'
CREATE TABLE IF NOT EXISTS cartridge_review_queue (
  cartridge_id TEXT PRIMARY KEY NOT NULL,
  report_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'review',
  latest_reason TEXT NOT NULL DEFAULT '',
  flagged_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  reviewed_at INTEGER DEFAULT NULL,
  reviewer_note TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_review_queue_status_updated
  ON cartridge_review_queue (status, updated_at DESC);

-- 2. Scores Device Identity & 30-Day Retention Pruning Indexes
ALTER TABLE scores ADD COLUMN device_id TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_scores_created_at
  ON scores (created_at);

CREATE INDEX IF NOT EXISTS idx_scores_device_id
  ON scores (device_id);

CREATE INDEX IF NOT EXISTS idx_best_scores_device_id
  ON best_scores (device_id);

CREATE INDEX IF NOT EXISTS idx_best_daily_scores_device_id
  ON best_daily_scores (device_id);

-- DOWN
-- DROP INDEX IF EXISTS idx_best_daily_scores_device_id;
-- DROP INDEX IF EXISTS idx_best_scores_device_id;
-- DROP INDEX IF EXISTS idx_scores_device_id;
-- DROP INDEX IF EXISTS idx_scores_created_at;
-- ALTER TABLE scores DROP COLUMN device_id;
-- DROP INDEX IF EXISTS idx_review_queue_status_updated;
-- DROP TABLE IF EXISTS cartridge_review_queue;
