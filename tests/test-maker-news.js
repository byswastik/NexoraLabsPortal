/** What a maker is told about their games since the last visit (portal/creator/makerNews.js). */
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null,
  get length() { return store.size; }
};

const { takeNews, newsText, newsFrom, ownPlay } = await import('../portal/creator/makerNews.js');
const { isProgressKey } = await import('../portal/utils/progress.js');
const game = (id, more = {}) => ({ id, title: `Game ${id}`, plays: 0, likes: 0, remixed: 0, visibility: 'unlisted', pickedAt: null, ...more });

let passed = 0;
function check(name, fn) {
  store.clear();
  fn();
  passed += 1;
  console.log(`✔ [PASS] ${name}`);
}

check('a first look brings no news, however much was played before', () => {
  assert.equal(takeNews([game('a', { plays: 40, likes: 3 })]), null);
});

check('later looks tell what came in, once', () => {
  takeNews([game('a', { plays: 40 }), game('b')]);
  const later = [game('a', { plays: 52, likes: 2, visibility: 'listed' }), game('b', { pickedAt: 5 })];
  const news = takeNews(later);
  assert.deepEqual([news.plays, news.likes, news.listed, news.picked], [12, 2, ['Game a'], ['Game b']]);
  assert.deepEqual(news.each, { a: { plays: 12, likes: 2 } });
  assert.match(newsText(news), /12.*2.*Game a.*Game b/);
  assert.equal(takeNews(later), null);
});

check('a like taken back is no news and never a minus', () => {
  takeNews([game('a', { likes: 3 })]);
  assert.equal(takeNews([game('a', { likes: 2 })]), null);
});

check('news of a new game counts from publishing, without the maker\'s own plays', () => {
  newsFrom(game('a'));
  ownPlay('a');
  ownPlay('nobody');
  assert.equal(takeNews([game('a', { plays: 1 })]), null);
  assert.equal(takeNews([game('a', { plays: 4 })]).plays, 3);
});

check('damaged notes in the browser are dropped, and a reset leaves good ones alone', () => {
  localStorage.setItem('nexora_maker_seen_v1', '{"games":5}');
  assert.equal(takeNews([game('a', { plays: 9 })]), null);
  assert.equal(isProgressKey('nexora_maker_seen_v1'), false);
});

console.log(`\nSUMMARY: ${passed} maker news checks passed.`);
process.exit(0);
