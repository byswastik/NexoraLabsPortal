-- NexoraPlay Migration 0018: Built by players
--
-- Roads from Touge Legends and traps from Draw & Smash that their makers have beaten themselves and shown to
-- everybody. No words but the maker's name are kept: a road is up to sixteen digits, a trap a list of numbers.

CREATE TABLE IF NOT EXISTS builds (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  device_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  made_at INTEGER NOT NULL,
  best INTEGER NOT NULL,
  best_name TEXT NOT NULL,
  ghost TEXT NOT NULL DEFAULT '',
  finished INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  flags INTEGER NOT NULL DEFAULT 0,
  state INTEGER NOT NULL DEFAULT 0 -- 0 shown, 1 hidden after reports, 2 taken down, 3 looked at and kept
) WITHOUT ROWID;

-- The same road twice is one road
CREATE UNIQUE INDEX IF NOT EXISTS idx_builds_plan ON builds (game_id, plan);
CREATE INDEX IF NOT EXISTS idx_builds_new ON builds (game_id, made_at);
CREATE INDEX IF NOT EXISTS idx_builds_liked ON builds (game_id, likes, finished);
CREATE INDEX IF NOT EXISTS idx_builds_device ON builds (device_id);

-- What one device did with one build: its best result, a like, a report
CREATE TABLE IF NOT EXISTS build_marks (
  build TEXT NOT NULL,
  device_id TEXT NOT NULL,
  result INTEGER,
  liked INTEGER NOT NULL DEFAULT 0,
  flagged INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (build, device_id)
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS idx_build_marks_device ON build_marks (device_id);

-- The first ones are our own, signed with our name and each driven or played to the end by our test pilot
INSERT OR IGNORE INTO builds (id, game_id, plan, device_id, player_name, made_at, best, best_name, ghost, finished) VALUES
  ('i3oPwPTM', 'neon-drift-3d', '01465789', '*nexoraplay', 'NexoraPlay', 1798174800000, 1757, 'NexoraPlay', 'd.tY49TgMxEIXfeO3dVQJKhCKUmo6GhoaKxtsgIRoaKhoaKgqWjgPkEJyCA6xvQo9CgRKUzWbN2Mj7EymClpF_vpnnN2MxwCviNwKOT07PzvXF1fXN7d39w-Nu5P-b_ynnef60u8Lu5UsgrSMGVG3rGMAIFQBwQPqy64-1EM4J8o72p9MJCTteMkuWTPicNxdLHh-kykffHr6aVx4-QOIjVEMv4sEkEsLG3pJ7XzrHsSqVY-WkYlmSYpIlu7SkPRDVREByOMQ2ktEGixZXm9VCAkcvMwNoU2ShqE04Ww5AWZsVGTSRaaBT9XPWG3SndIa2xdZm-sad2M9onmjTzi5mpv9j5_iVNPYf', 1),
  ('Iqgcq2kH', 'neon-drift-3d', '0125120529', '*nexoraplay', 'NexoraPlay', 1798171200000, 2307, 'NexoraPlay', 'd.tU67TgMxENzdu1xwkoMQRVF-gYaGhorGbpAQDQ0VDQ0VBZT3AfdV9u9w0qWIdICJTdbIlydQZ2TZs-vZ2aEeVCASBDg7v7i8kte3d_cPj0_PL7_xetj6wPZ79Q1s4GAETXcBeyDqWAz1nBxhNh14MRUknEdmzpiEd4EzZsscKubQ4YTCbBY8UWIpyQf5ko7GQ152mE9mtXdEVBORcKfonfCC0H8xk7B5iCbshbfEzO-NpTTtTr4hXUCS9gGg_wHpZISBAnlK-FiEbEHL6rMZiuatqtlyzm2WfM48DixIWDrFHsE_6BKNLs2fpgKNKjIZf9G0rRbSrFl8VlQrjbhmcQBWVxQX275WujQay0KtpuR2pVzvb0US0YAuCyXNzm-TxbSnQFTSbFZuE0ehNDJO7rzhBw', 1),
  ('wcEzVn2m', 'neon-drift-3d', '0344334339', '*nexoraplay', 'NexoraPlay', 1798167600000, 2108, 'NexoraPlay', 'd.tY-xTsQwDIYdfotWCeLEncRwIxsLCwsDYkkXFhYWJhhYmBhg5NnSp2BmveEUJE6t1KqxipL0BPcAZyuR_dv-nBxo-qTyWhGdX1xe3djbu_uHx-eX17dde99vvh_8EyUb9DjQrplT7rz_7gYeliemMQh6Dg2zFqHVRlgUiWJh4cUsJbxeCSchZmVf8sIUY0D48QHRR0LAYUHDEoA28N63Y9ceAwYIIy9YhPloE9YbkVbKMpKAeVzbBjS-CwGgEQFGxyGN0GJofUOIC6gviGZFT0RnX0RkP1SVvuKq6U9W1U6ppNo6Otl6anCTSvmOQTyTrJLiKqtUnWjuP9rWrsqTlPB_rNifw_yGqStvcNvOLSVXoubUtpApNf0C', 1),
  ('sHLHIFxG', 'neon-drift-3d', '6616263609', '*nexoraplay', 'NexoraPlay', 1798164000000, 2153, 'NexoraPlay', 'd.tY67TsMwGIWPbTmBInkilVgZkFhYWJhYnIWFhYWJhQUWBhjzAH2q5D1Y2EG0agqoueGDbEdAH6CW_F-_c2w5wTN27gVwfHJ6dm4vLq-ub27vHh43z9N2-y3aH0GCAKE7nbAlDA0M2dRIwLRegq81WJNoTDbNshTSSal7J2QvZNLJ7kPu9t17J0kQPqQ-zRe-JOnWziXOUe9nTq-51i7RdO4tsp4eGsWBUJxOM_VlEgx1rwYFKkwO9pRy4OdgsKxToiGRtEuvBdoUABZzH7EywHeoDNp0BRy-lCIHbGUrP40RpchtBVvkQDlewAoh4josfmlb5BGIXBiOA4yYl4rwxCgtc8_9vQaUs-Buq9BFByuKWfyDFYWYRWNbbZj_a6KkCvkH', 1),
  ('PGWlWHZt', 'neon-drift-3d', '0717271079', '*nexoraplay', 'NexoraPlay', 1798160400000, 2262, 'NexoraPlay', 'd.tU47TgMxFHzz0P6SRRspEssVaGhoqGjihoaGhoomDRUFlBwgp_IegxNQZSVCskoce7MO8nqzSg6QsSV73puZ93hAPxR_g-jm9u7-YfL49PzyOn17_zjF53n5meM7PiYiutgFSV0ThZo84m17sxEAqsp5aQCyGOZwyK4TZgbXVarYsLLWKkaobNMYZE6jEZvYULKZL6CBvakrFV6OrNpbTqxiDlT4t7AuHYABYZynI43NxsnBsJY5qZgxMAmbituBdZxFEWmKNFFGRFu9bNa79e9CA02A9CrPm3bBeIWyLFfLiIZNRAdM8CV6QnJWEElBk6JlAESnKvwDdB1Xl0IKCQgpnN5r5KxwRHZGKeSs87SawoX2A6XobeKodPi549o-_xS-62P7tY7yveMf', 1),
  ('01ZWDLVx', 'neon-drift-3d', '5515525589', '*nexoraplay', 'NexoraPlay', 1798156800000, 2458, 'NexoraPlay', 'd.pU6xUhsxEN3dG91Zij0DMy6go6VJkyZVGqlIGhdJAwVQ0NBAgenuA_wP-RfpX1Lhwplj4sQ3d0IrRtYZxl0yeSON9Pbte7ukoAX5HQFO33_4-El_mX07u7y-ubvfw2yrfZ59Pb-4vrnNtfl-y7_y_7T_NZ_P5w_7J92dfAWAiKILSDQi8lSQ2vB4XAbm5vFX-ydy8a4aP4-ICo5EvhDT0QFtJPJm2XAgIiSPREx9yUJEib8PJkiKKEZa_Vz7wnvRBjGdjplFYOxXrS9IkZf-WI6a0CyX60CBEPlwSiWTlBPfePFUNsvILTNXpChyGf3kqIwxsOCwWoeU1kd1KAt55BUpUiyehOj7x3WaE2GHroIOqq7qoMrsFRYNAGi3_RtrtNO1AYsn8MOAdhpd0mxqgkwy1y57hpTkxBoXbqApN5tAI7rtBF1jruRcayyiAV2bpGFORQd2UZu0lR0C7KAPcW-PdrvFE1-gs7v8Pby1ZPUF', 1),
  ('OYCq2v3d', 'neon-drift-3d', '8081802829', '*nexoraplay', 'NexoraPlay', 1798153200000, 2137, 'NexoraPlay', 'd.hY1NToRAEIVftfwNkzjJDHILL-C2iSuXbtx5ATcyuzkAp4JreAVDJiZIFBomhWlofsZMMi8Vqov3vSrh4wPeCwH3D4_Pr2_xPjY1tvj9XMN8xow12__wJXadvjhfOBfH-2vxJwAttDxXAXCVuwFQq9D9zvMcRvUmDKFOALY73FhwFayTpoHCqxshylJQK6g9lo0QjRDUUrVa3e5M3OtbMe4rsMbasrYWJrHdVsw-OaX_2wm7cmwnCLhj7bkAVP31s6A5uLO5s7ljdpi56o4Nt5-l9lTPA5DZ-E2TQ0JmSokoMmvShIgO0UANeBqZoMzSJNOjLoqGh8lkWCqd9kEeIpnJpW129V2S7nKMzwcXeG_O_4bjk_0H', 1),
  ('GsbGzPAR', 'neon-drift-3d', '0104652371468529', '*nexoraplay', 'NexoraPlay', 1798149600000, 3618, 'NexoraPlay', 'd.tU-9ctNAEN7dk6zIxrFJhElNR0NDQ0VzamhoaKigoGGGGQqczg_gp5JeJ4DjSeyMZetOt8vcybJNC5Md6aTb_fb7oT5-g_MXCPDy1es3b_W79x8-fvry9fuPv2v6uPdHpv-_-_V0ej0N7-nz7-yfASCFXRzFADCs67oGAEgSWMPujBa3ZMialAjJPjA9v-ohkfGQ0SSBUInfiBoQV7nf9WLt3KZyg_rMIcTN-HLy7EJAJFGN_9S_GhEQJLLUJ6uIrMIsdvc3P-8Yq3E25h6zEA-zIbNwLOwbdrsVBfeqUSCqWS6h6auLfiSCiMZVI8QKI3SLO0QExMqk5mqcEpEhQh6mRMyckdnGrtqsq02NIxxEJgIXN08uB-eyg6R3vtqI6m8seKOgVOIaAFitVwBQT_ZxMZXb5VaYxDtndmSMo_HDjdkyp5bZWuZemmVPmQUlFrRwUros5lj6n1muy7YDAEUOBeZFXuQtrMA5Bli7hHtMhw2QA1iXYaCxW2kHBXbzTqplKDAM9B6sS30iFaTLlsEf3tW81GXH2W0eyD18z97t6dAo5rMgVOTtrTxq6lLPvJWTACF9y39ix1s9WOkCtNIhcct5DHKM8Qc', 1),
  ('evuIK6h7', 'draw-to-smash', '3,340,895,55,220,0;3,660,895,55,220,0;1,500,763,380,42,0;2,400,714,120,55,0;2,600,714,120,55,0;4,500,707,60,100,0;0,440,957,55,90,0;0,560,957,55,90,0', '*nexoraplay', 'NexoraPlay', 1798146000000, 64, 'NexoraPlay', '', 1),
  ('115Pgqsx', 'draw-to-smash', '3,500,930,55,140,0;1,500,840,420,40,0;0,320,775,55,90,0;0,680,775,55,90,0;0,500,775,55,90,0', '*nexoraplay', 'NexoraPlay', 1798142400000, 79, 'NexoraPlay', '', 1),
  ('ScdBMxtC', 'draw-to-smash', '1,330,600,360,40,25;1,640,800,360,40,-20;0,820,957,55,90,0;0,150,957,55,90,0;5,250,480,60,100,0', '*nexoraplay', 'NexoraPlay', 1798138800000, 78, 'NexoraPlay', '', 1),
  ('08hBqjEj', 'draw-to-smash', '7,280,420,60,100,0;7,500,300,60,100,0;7,720,420,60,100,0;0,500,957,55,90,0', '*nexoraplay', 'NexoraPlay', 1798135200000, 39, 'NexoraPlay', '', 1),
  ('R2MY4Lch', 'draw-to-smash', '3,300,880,40,240,0;3,400,880,40,240,0;3,500,880,40,240,0;3,600,880,40,240,0;0,720,957,55,90,0;0,800,957,55,90,0', '*nexoraplay', 'NexoraPlay', 1798131600000, 59, 'NexoraPlay', '', 1),
  ('6KfkYfUS', 'draw-to-smash', '8,180,700,60,100,0;1,500,780,300,40,0;3,370,900,50,200,0;3,630,900,50,200,0;0,500,957,55,90,0;7,800,350,60,100,0', '*nexoraplay', 'NexoraPlay', 1798128000000, 50, 'NexoraPlay', '', 1),
  ('SyOxB31y', 'draw-to-smash', '3,230,850,55,300,0;3,770,850,55,300,0;1,365,680,250,40,0;1,635,680,250,40,0;3,500,850,40,300,0;0,365,615,55,90,0;4,635,612,60,100,0;0,365,957,55,90,0;0,635,957,55,90,0', '*nexoraplay', 'NexoraPlay', 1798124400000, 9, 'NexoraPlay', '', 1);

-- Rollback:
-- DROP TABLE IF EXISTS build_marks;
-- DROP TABLE IF EXISTS builds;
