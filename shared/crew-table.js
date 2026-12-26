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

// What a chat shows under an invite link, in the language of the friend who sent it.
const INVITES = {
  '': ["Join {name}'s crew", 'Play with friends', 'One game a day, free in the browser, no account. Who scores highest?'],
  es: ['Entra en el grupo de {name}', 'Jugar con amigos', 'Un juego al día, gratis en el navegador y sin cuenta. ¿Quién saca más puntos?'],
  'pt-br': ['Entre no grupo de {name}', 'Jogar com amigos', 'Um jogo por dia, grátis no navegador e sem conta. Quem faz mais pontos?'],
  de: ['Komm in die Crew von {name}', 'Mit Freunden spielen', 'Ein Spiel am Tag, gratis im Browser, ohne Konto. Wer holt die meisten Punkte?'],
  fr: ["Rejoins l'équipe de {name}", 'Jouer entre amis', 'Un jeu par jour, gratuit dans le navigateur, sans compte. Qui fera le meilleur score ?'],
  tr: ['{name} seni ekibine çağırıyor', 'Arkadaşlarla oyna', 'Günde bir oyun, tarayıcıda ücretsiz, hesapsız. En yüksek skoru kim yapacak?'],
  ar: ['انضم إلى فريق {name}', 'العب مع أصدقائك', 'لعبة كل يوم، مجانًا في المتصفح وبلا حساب. من يحقق أعلى نتيجة؟'],
  ja: ['{name}のチームに参加しよう', '友だちと遊ぶ', '1日1ゲーム、ブラウザで無料、アカウント不要。最高スコアは誰？'],
  hi: ['{name} की टोली में आओ', 'दोस्तों के साथ खेलें', 'रोज़ एक गेम, ब्राउज़र में मुफ़्त, बिना अकाउंट। सबसे ऊँचा स्कोर किसका?']
};

export function invitePreview(lang, name) {
  const [title, plain, line] = INVITES[lang] || INVITES[''];
  return { title: name ? title.replace('{name}', () => name) : plain, line };
}
