/** What a chat shows for the link to somebody's road or trap (/b/abcdefgh), in the language of whoever sent it. */
import { BUILD_KINDS } from './builds.js';

// The title for a road, the title for a trap, and the line under both
const WORDS = {
  en: ['{name} built this road. Can you beat {result}?', '{name} built this trap. Can you save more than {result} of the ink?', 'Free in your browser, nothing to install, no sign-up.', 's'],
  es: ['{name} creó esta carretera. ¿Bajas de {result}?', '{name} creó esta trampa. ¿Ahorras más del {result} de la tinta?', 'Gratis en tu navegador, sin instalar nada y sin registro.', 's'],
  'pt-br': ['{name} criou esta estrada. Você faz em menos de {result}?', '{name} criou esta armadilha. Você poupa mais de {result} da tinta?', 'Grátis no navegador, sem instalar nada e sem cadastro.', 's'],
  de: ['{name} hat diese Strecke gebaut. Schaffst du sie unter {result}?', '{name} hat diese Falle gebaut. Sparst du mehr als {result} der Tinte?', 'Kostenlos im Browser, ohne Installation und ohne Anmeldung.', 's'],
  fr: ['{name} a créé cette route. Tu fais mieux que {result} ?', "{name} a créé ce piège. Tu gardes plus de {result} de l'encre ?", 'Gratuit dans ton navigateur, sans installation ni inscription.', 's'],
  tr: ['Bu yolu {name} yaptı. {result} altına inebilir misin?', 'Bu tuzağı {name} yaptı. Mürekkepten {result} fazlasını saklayabilir misin?', 'Tarayıcında ücretsiz, kurulum ve kayıt yok.', 's'],
  ar: ['{name} صنع هذا الطريق. هل تنهيه في أقل من {result}؟', '{name} صنع هذا الفخ. هل توفر أكثر من {result} من الحبر؟', 'مجانًا في متصفحك، بلا تثبيت ولا تسجيل.', 'ث'],
  ja: ['{name}が作ったコース。{result}を切れる？', '{name}が作ったわな。インクを{result}より多く残せる？', 'ブラウザで無料。インストールも登録もいりません。', '秒'],
  hi: ['{name} ने यह सड़क बनाई। {result} से तेज़ जा सकते हैं?', '{name} ने यह जाल बनाया। {result} से ज़्यादा स्याही बचा सकते हैं?', 'आपके ब्राउज़र में मुफ़्त, न इंस्टॉल, न साइन-अप।', 'सेकंड']
};

export function buildPreview(lang, build) {
  const [road, trap, line, seconds] = WORDS[lang] || WORDS.en;
  const isRoad = BUILD_KINDS[build.game]?.kind === 'road';
  const result = isRoad ? `${(build.best / 100).toFixed(2)}${lang === 'ja' ? '' : ' '}${seconds}` : `${build.best}%`;
  return { title: (isRoad ? road : trap).replace('{name}', () => build.by).replace('{result}', () => result), line };
}

export const PREVIEW_LANGS = Object.keys(WORDS);
