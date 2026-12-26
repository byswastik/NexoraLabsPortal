/**
 * Which AI tool makes the games people play: counted from the plays and likes of the public gallery,
 * nothing else. The maker names the tool when they publish. Games made with a tool that is not on our
 * list stay out, as they do not belong to one tool.
 */
import { PUBLIC_GAME_COLUMNS } from './games-core.js';

export const RANKING_PATH = '/best-ai-for-games';
export const RANKING_TITLE = 'Which AI makes the games people play?';
export const RANKING_INTRO = 'Counted from real plays and likes on NexoraPlay. Makers name their AI tool when they publish, and every game here is free to play.';

/** One row a tool. SQLite fills the plain columns from the row that MAX() found: the tool's most played game. */
export const RANKING_SQL =
  `SELECT ${PUBLIC_GAME_COLUMNS}, COUNT(*) AS tool_games, SUM(plays) AS tool_plays, SUM(likes) AS tool_likes, MAX(plays) AS most ` +
  "FROM games WHERE visibility = 'listed' AND status = 'active' AND tool <> 'other' GROUP BY tool";

/** Most played first; with equal plays the better liked, then the tool with fewer games behind it. */
export function rankTools(rows, toGame = (row) => ({ id: row.id, title: row.title, author: row.author })) {
  return (rows || [])
    .map((row) => ({
      id: String(row.tool),
      games: Number(row.tool_games) || 0,
      plays: Number(row.tool_plays) || 0,
      likes: Number(row.tool_likes) || 0,
      top: toGame(row)
    }))
    .sort((a, b) => b.plays - a.plays || b.likes - a.likes || a.games - b.games || a.id.localeCompare(b.id));
}
