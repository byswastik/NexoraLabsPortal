-- NexoraPlay Migration 0002: Daily Seed Leaderboard Index & Cleanup Support

CREATE INDEX IF NOT EXISTS idx_scores_game_seed_score
  ON scores (game_id, seed, score DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window_hour
  ON cart_rate_limits (window_hour);

-- DOWN
-- DROP INDEX IF EXISTS idx_rate_limits_window_hour;
-- DROP INDEX IF EXISTS idx_scores_game_seed_score;
