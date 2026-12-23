/**
 * The table of a crew: friends who play today's game against each other.
 * A day gives one point for playing and one for every friend beaten, so ten different games add up fairly
 * and somebody who starts on Thursday can still win a day.
 */

/**
 * @param {{ id: string, name: string }[]} members
 * @param {{ id: string, score: number }[][]} days  the scores of each day so far
 */
export function weekTable(members, days) {
  const rows = new Map(members.map((m) => [m.id, { id: m.id, name: m.name, points: 0, days: 0, won: 0 }]));
  for (const scores of days) {
    const played = scores.filter((s) => rows.has(s.id) && s.score > 0);
    for (const s of played) {
      const row = rows.get(s.id);
      const beaten = played.filter((o) => o.score < s.score).length;
      row.points += 1 + beaten;
      row.days += 1;
      if (played.length > 1 && beaten === played.length - 1) row.won += 1;
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.won - a.won || a.name.localeCompare(b.name));
}
