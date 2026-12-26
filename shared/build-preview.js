/** What a chat shows for the link to somebody's road, room, trap, puzzle or word (/b/abcdefgh), in the language of whoever sent it. */
import { BUILD_KINDS } from './builds.js';

// The title for a road, the title for a trap, the line under them, the letter for seconds, the title for a lap, the title for a puzzle, the title for a room, the title for a hidden word
const WORDS = {
  en: ['{name} built this road. Can you beat {result}?', '{name} built this trap. Can you save more than {result} of the ink?', 'Free in your browser, nothing to install, no sign-up.', 's', "The fastest lap here is {result}, by {name}. Can you beat it?", "{name} built this light puzzle. Can you solve it?", "{name} built this room. Can you get out in {result}?", "{name} hid a word for you. Can you find it?"],
  es: ['{name} creó esta carretera. ¿Bajas de {result}?', '{name} creó esta trampa. ¿Ahorras más del {result} de la tinta?', 'Gratis en tu navegador, sin instalar nada y sin registro.', 's', "La vuelta más rápida es {result}, de {name}. ¿La superas?", "{name} creó este puzzle de luz. ¿Lo resuelves?", "{name} creó esta sala. ¿Sales en {result}?", "{name} escondió una palabra para ti. ¿La encuentras?"],
  'pt-br': ['{name} criou esta estrada. Você faz em menos de {result}?', '{name} criou esta armadilha. Você poupa mais de {result} da tinta?', 'Grátis no navegador, sem instalar nada e sem cadastro.', 's', "A volta mais rápida é {result}, de {name}. Você supera?", "{name} criou este puzzle de luz. Você resolve?", "{name} criou esta sala. Você sai em {result}?", "{name} escondeu uma palavra para você. Você acha?"],
  de: ['{name} hat diese Strecke gebaut. Schaffst du sie unter {result}?', '{name} hat diese Falle gebaut. Sparst du mehr als {result} der Tinte?', 'Kostenlos im Browser, ohne Installation und ohne Anmeldung.', 's', "Die schnellste Runde ist {result}, von {name}. Bist du schneller?", "{name} hat dieses Lichträtsel gebaut. Kannst du es lösen?", "{name} hat diesen Raum gebaut. Kommst du in {result} raus?", "{name} hat ein Wort für dich versteckt. Findest du es?"],
  fr: ['{name} a créé cette route. Tu fais mieux que {result} ?', "{name} a créé ce piège. Tu gardes plus de {result} de l'encre ?", 'Gratuit dans ton navigateur, sans installation ni inscription.', 's', "Le tour le plus rapide est de {result}, par {name}. Tu fais mieux ?", "{name} a créé cette énigme de lumière. Tu la résous ?", "{name} a créé cette salle. Tu en sors en {result} ?", "{name} a caché un mot pour toi. Tu le trouves ?"],
  tr: ['Bu yolu {name} yaptı. {result} altına inebilir misin?', 'Bu tuzağı {name} yaptı. Mürekkepten {result} fazlasını saklayabilir misin?', 'Tarayıcında ücretsiz, kurulum ve kayıt yok.', 's', "En hızlı tur {result}, {name}. Geçebilir misin?", "Bu ışık bulmacasını {name} yaptı. Çözebilir misin?", "Bu odayı {name} yaptı. {result} içinde çıkabilir misin?", "{name} senin için bir kelime sakladı. Bulabilir misin?"],
  ar: ['{name} صنع هذا الطريق. هل تنهيه في أقل من {result}؟', '{name} صنع هذا الفخ. هل توفر أكثر من {result} من الحبر؟', 'مجانًا في متصفحك، بلا تثبيت ولا تسجيل.', 'ث', "أسرع لفة هنا {result}، صاحبها {name}. هل تتغلب عليها؟", "{name} صنع لغز الضوء هذا. هل يمكنك حله؟", "{name} بنى هذه الغرفة. هل تخرج منها في {result}؟", "{name} خبّأ كلمة لك. هل تجدها؟"],
  ja: ['{name}が作ったコース。{result}を切れる？', '{name}が作ったわな。インクを{result}より多く残せる？', 'ブラウザで無料。インストールも登録もいりません。', '秒', "ここの最速ラップは{name}の{result}。勝てる？", "{name}が作った光のパズル。解ける？", "{name}が作った部屋。{result}で脱出できる？", "{name}が単語を隠した。見つけられる？"],
  hi: ['{name} ने यह सड़क बनाई। {result} से तेज़ जा सकते हैं?', '{name} ने यह जाल बनाया। {result} से ज़्यादा स्याही बचा सकते हैं?', 'आपके ब्राउज़र में मुफ़्त, न इंस्टॉल, न साइन-अप।', 'सेकंड', "सबसे तेज़ चक्कर {result} का है, {name} का। इसे हरा सकते हैं?", "{name} ने रोशनी की यह पहेली बनाई। क्या आप इसे सुलझा सकते हैं?", "{name} ने यह कमरा बनाया। क्या आप {result} में निकल सकते हैं?", "{name} ने आपके लिए एक शब्द छिपाया। ढूँढ सकते हैं?"]
};

export function buildPreview(lang, build) {
  const [road, trap, line, seconds, lap, puzzle, room, word] = WORDS[lang] || WORDS.en;
  const { kind, less } = BUILD_KINDS[build.game];
  const result = less ? `${(build.best / 100).toFixed(2)}${lang === 'ja' ? '' : ' '}${seconds}` : `${build.best}%`;
  return { title: ({ road, trap, lap, puzzle, room, word }[kind]).replace('{name}', () => (kind === 'lap' ? build.bestBy : build.by)).replace('{result}', () => result), line };
}

export const PREVIEW_LANGS = Object.keys(WORDS);
