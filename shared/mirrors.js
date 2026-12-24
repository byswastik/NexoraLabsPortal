/**
 * The same libraries under other roofs. Tools from China and a few app builders link jsDelivr, unpkg,
 * cdnjs and Google's fonts through copies that load faster there. The path says which file it is, so
 * the address is turned back into the well-known one, which the rest of the site can read.
 */
const CDNJS = 'https://cdnjs.cloudflare.com/ajax/libs/';
const NPM = 'https://cdn.jsdelivr.net/npm/';
const HTTP = '(?:https?:)?\\/\\/';
const MIRRORS = [
  // <library>/<version>/<file>, as cdnjs has them
  [`${HTTP}(?:cdn\\.staticfile\\.(?:net|org)|lib\\.baomitu\\.com|cdn\\.bootcss\\.com|cdnjs\\.webstatic\\.cn\\/ajax\\/libs|g\\.alicdn\\.com\\/code\\/lib|(?:[\\w-]+\\.)?(?:bootcdn\\.net|bootcss\\.com|zstatic\\.net|loli\\.net|snrat\\.com|sustech\\.edu\\.cn\\/cdnjs)\\/ajax\\/libs|lf\\d+-cdn-tos\\.bytecdntp\\.com\\/cdn\\/expire-\\d+-[a-z])\\/`, CDNJS],
  [`${HTTP}yastatic\\.net\\/(?=jquery\\/[\\d.]+\\/)`, CDNJS],
  [`${HTTP}ajax\\.aspnetcdn\\.com\\/ajax\\/jquery\\/jquery-([\\d.]+?)(\\.min)?\\.js`, `${CDNJS}jquery/$1/jquery$2.js`],
  [`${HTTP}(?:ajax\\.googleapis\\.com\\/ajax\\/libs\\/jqueryui|code\\.jquery\\.com\\/ui|ajax\\.aspnetcdn\\.com\\/ajax\\/jquery\\.ui)\\/`, `${CDNJS}jqueryui/`],
  [`${HTTP}cdn\\.jsdelivr\\.net\\/gh\\/(?:schteppe|kripken)\\/(cannon|ammo)\\.js(?:@[\\w.-]+)?\\/`, (all, name) => `${NPM}${name === 'ammo' ? 'ammo.js' : name}/`],
  // <package>@<version>/<file>, as npm has them
  [`${HTTP}(?:registry\\.npmmirror\\.com|r\\.cnpmjs\\.org)\\/((?:@[\\w.-]+\\/)?[\\w.-]+)\\/([\\w.^~-]+)\\/files\\/`, `${NPM}$1@$2/`],
  [`${HTTP}(?:npm\\.elemecdn\\.com|www\\.unpkg\\.com|unpkg\\.zhimg\\.com|unpkg\\.cn|resource\\.trickle\\.so\\/vendor_lib\\/unpkg)\\/`, NPM],
  [`${HTTP}(?:(?:gcore|testingcf|quantil|originfastly|jsd|cdn)\\.jsdelivr\\.(?:net|us)|jsd\\.onmicrosoft\\.cn|jsd\\.cdn\\.zzko\\.cn|cdn\\.jsdmirror\\.(?:com|cn)|jsdelivr\\.b-cdn\\.net|jsd\\.liiiu\\.cn|cdn\\.jsdmirror\\.com)\\/npm\\/`, NPM],
  [`${HTTP}(?:fonts\\.loli\\.net|fonts\\.googleapis\\.cn|fonts\\.font\\.im|fonts\\.geekzu\\.org|gfonts\\.aby\\.pub|fonts\\.googlefonts\\.cn)\\/`, 'https://fonts.googleapis.com/']
].map(([re, to]) => [new RegExp(re, 'gi'), to]);
const ANY = /staticfile\.|baomitu\.com|boot(?:cdn|css)\.|webstatic\.cn|alicdn\.com|zstatic\.net|loli\.net|snrat\.com|sustech\.edu|bytecdntp|yastatic\.net|aspnetcdn|googleapis\.com\/ajax\/libs\/jqueryui|jquery\.com\/ui|jsdelivr\.net\/gh\/(?:schteppe|kripken)|npmmirror|cnpmjs|elemecdn|www\.unpkg|zhimg\.com|unpkg\.cn|trickle\.so|(?:gcore|testingcf|quantil|originfastly|jsd)\.jsdelivr|jsdelivr\.us|onmicrosoft\.cn|zzko\.cn|jsdmirror|jsdelivr\.b-cdn|liiiu\.cn|googleapis\.cn|font\.im|geekzu|aby\.pub|googlefonts\.cn/i;

/** The text with every such address turned back into the one it copies. */
export function withoutMirrors(text) {
  if (!ANY.test(text)) return text;
  let out = text;
  for (const [re, to] of MIRRORS) out = out.replace(re, to);
  return out;
}
