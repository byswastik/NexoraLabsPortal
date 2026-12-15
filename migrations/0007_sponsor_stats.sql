-- Sponsor banner counts per UTC day, campaign and placement. No visitor data: just two numbers.
-- Views are sampled in the browser (1 in VIEW_SAMPLE) and scaled here; clicks are all counted.
CREATE TABLE IF NOT EXISTS sponsor_stats (
  day TEXT NOT NULL,
  campaign TEXT NOT NULL,
  placement TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, campaign, placement)
);

-- DOWN:
-- DROP TABLE IF EXISTS sponsor_stats;
