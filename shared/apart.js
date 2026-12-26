/**
 * Pictures and sounds stand in a game as long runs of letters, often far more of them than there is
 * code. Looking for links in there finds nothing and can take seconds, so they step aside meanwhile.
 */
export function apartFromData(html) {
  const kept = [];
  const thin = html.includes(';base64,') ? html.replace(/;base64,[A-Za-z0-9+/=]{120,}/g, (run) => `;base64,@${kept.push(run) - 1}@`) : html;
  return { thin, whole: (text) => (kept.length ? text.replace(/;base64,@(\d+)@/g, (all, i) => kept[i] ?? all) : text) };
}
