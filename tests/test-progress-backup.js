/**
 * What counts as progress: a reset must never take a maker's key, and a backup file must never carry it.
 */
import assert from 'node:assert/strict';

const kept = new Map();
globalThis.localStorage = {
  getItem: (k) => (kept.has(k) ? kept.get(k) : null),
  setItem: (k, v) => { kept.set(String(k), String(v)); },
  removeItem: (k) => { kept.delete(k); },
  key: (i) => [...kept.keys()][i] ?? null,
  get length() { return kept.size; }
};

const { isProgressKey, buildProgressBackup, readProgressBackup, restoreProgress, clearProgress } = await import('../portal/utils/progress.js');

for (const key of ['nexora_creator_key_v1', 'nexora_creator_id_v1', 'nexora_device_id', 'nexora_admin_token', 'nexora_consent_v1', 'nexora_locale', 'nexora_favorites', 'nexora_following_v1', 'nexora_crew_v1', 'nexora_saved_ugc', 'someone_else']) {
  assert.equal(isProgressKey(key), false, `${key} is not progress`);
}
for (const key of ['nexora_player_xp', 'nexora_progression_ledger', 'nexora_badges', 'nexora_daily_quests', 'nexora_star_road_v1', 'nexora_highscore_neon-knight', 'nexora_savestate_glitch-dungeon']) {
  assert.equal(isProgressKey(key), true, `${key} is progress`);
}

kept.set('nexora_player_xp', '4000');
kept.set('nexora_highscore_neon-knight', '7400');
kept.set('nexora_scoreseal_neon-knight', 'made here');
kept.set('nexora_creator_key_v1', 'secret');
const file = await buildProgressBackup();
assert(!file.includes('secret'), 'the file holds no creator key');
assert(!file.includes('made here'), 'the file holds no proof tied to this browser');

await clearProgress();
assert.deepEqual([...kept.keys()], ['nexora_creator_key_v1'], 'a reset leaves the key and nothing of the progress');

// A file from elsewhere cannot plant anything but progress
const planted = JSON.parse(file);
planted.values.nexora_creator_key_v1 = 'planted';
planted.values.other = 'x';
planted.saves = [{ gameId: '../x', payload: {} }, { gameId: 'neon-knight', payload: { state: { a: 1 } } }];
const backup = readProgressBackup(JSON.stringify(planted));
assert.deepEqual(backup.saves.map((s) => s.gameId), ['neon-knight']);
await restoreProgress(backup);
assert.equal(kept.get('nexora_highscore_neon-knight'), '7400');
assert.equal(kept.get('nexora_creator_key_v1'), 'secret');
assert.equal(kept.has('other'), false);

for (const bad of ['', 'not json', '{}', '[]', '{"format":"nexora-vault-v1"}', 'x'.repeat(7 * 1024 * 1024)]) {
  assert.equal(readProgressBackup(bad), null);
}
console.log('✓ Progress backup and reset: 1 file, no keys, nothing planted.');

// Everybody who asks on a first visit gets the same id, or a like could not be taken back
{
  const { StorageVault } = await import('../portal/utils/storageEngine.js');
  StorageVault._cachedDeviceId = '';
  const ids = await Promise.all([1, 2, 3].map(() => StorageVault.getOrCreateDeviceId()));
  assert.equal(new Set(ids).size, 1, `one browser, one id: ${ids.join(', ')}`);
  assert.equal(await StorageVault.getOrCreateDeviceId(), ids[0]);
}
console.log('✓ One device id, however many ask at once.');
