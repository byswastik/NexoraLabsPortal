import fs from 'fs';

const data = JSON.parse(fs.readFileSync('full_survey.json', 'utf-8'));

console.log('=== BREAKDOWN BY MISSION REQUIREMENTS ===\n');

// 1. Teardown / AudioContext:
const noAudioClose = data.filter(g => !g.audioClosedInDestroy);
console.log(`[AudioContext Teardown] ${data.length - noAudioClose.length}/50 games close AudioContext. Missing (${noAudioClose.length}):`);
noAudioClose.forEach(g => {
  console.log(`  - ${g.id} (var: ${g.audioVar}): has close() anywhere? ${g.hasAudioCloseCall} | destroySnippet: ${g.destroySnippet.substring(0, 80)}`);
});

// 2. Teardown / cancelAnimationFrame:
const noCancelRaf = data.filter(g => !g.cancelRafInDestroy);
console.log(`\n[cancelAnimationFrame Teardown] ${data.length - noCancelRaf.length}/50 games cancel RAF in destroy. Missing (${noCancelRaf.length}):`);
noCancelRaf.forEach(g => {
  console.log(`  - ${g.id} (rafVar: ${g.rafVar}, rafCalls: ${g.rafCount}, unassigned: ${g.unassignedRafCount}) | destroy: ${g.destroySnippet.substring(0, 80)}`);
});

// 3. Unassigned RAF loops (infinite loops that cannot be cancelled):
const unassignedGames = data.filter(g => g.unassignedRafCount > 0);
console.log(`\n[Unassigned RAF Loops] ${unassignedGames.length}/50 games have unassigned requestAnimationFrame calls:`);
unassignedGames.forEach(g => {
  console.log(`  - ${g.id} (${g.unassignedRafCount} calls): ${g.unassignedRafs.map(r => 'L' + r.line + ': ' + r.text).join('; ')}`);
});

// 4. Intervals not cleared:
const intervalGames = data.filter(g => g.intervalCount > 0);
console.log(`\n[Interval Leaks] ${intervalGames.length} games use setInterval:`);
intervalGames.forEach(g => {
  console.log(`  - ${g.id}: ${g.intervalCount} intervals, ${g.clearIntervalCount} clear calls, clearedInDestroy? ${g.clearIntervalInDestroy}`);
});

// 5. Dummy message listeners:
const dummyGames = data.filter(g => g.hasDummyListener);
console.log(`\n[Dummy Listeners] ${dummyGames.length}/50 games have fake dummy listener window.addEventListener("message", ()=>{});:`);
console.log(`  Slugs: ${dummyGames.map(g => g.id).join(', ')}`);

// 6. SDK Events:
const missingHighscore = data.filter(g => !g.emitsHighscore);
const missingXp = data.filter(g => !g.emitsGameXp);
const missingGameOver = data.filter(g => !g.emitsGameOver);
console.log(`\n[SDK Events]`);
console.log(`  NEXORA_HIGHSCORE missing in ${missingHighscore.length} games: ${missingHighscore.map(g => g.id).join(', ')}`);
console.log(`  NEXORA_GAME_XP missing in ${missingXp.length} games: ${missingXp.map(g => g.id).join(', ')}`);
console.log(`  NEXORA_GAME_OVER missing in ${missingGameOver.length} games: ${missingGameOver.map(g => g.id).join(', ')}`);

// 7. Juice Analysis:
const flagshipSlugs = ['cyber-runner', 'floppy-league-x', 'galaxy-dash', 'neon-drift-3d', 'suika-merge'];
const secondaryGames = data.filter(g => !flagshipSlugs.includes(g.id));
console.log(`\n[Game Juice: Secondary Catalog (${secondaryGames.length} games)]`);
console.log(`  With Particles: ${secondaryGames.filter(g => g.hasParticles).length}/${secondaryGames.length}`);
console.log(`  With Particle Pooling: ${secondaryGames.filter(g => g.hasParticlePool).length}/${secondaryGames.length}`);
console.log(`  With Lighter Blending: ${secondaryGames.filter(g => g.hasLighterBlend).length}/${secondaryGames.length}`);
console.log(`  With Screen Shake: ${secondaryGames.filter(g => g.hasScreenShake).length}/${secondaryGames.length}`);
console.log(`  With Multi-track/BGM: ${secondaryGames.filter(g => g.hasBgm).length}/${secondaryGames.length}`);
console.log(`  With Input Buffer: ${secondaryGames.filter(g => g.hasInputBuffer).length}/${secondaryGames.length}`);
console.log(`  With Virtual Stick: ${secondaryGames.filter(g => g.hasVirtualStick).length}/${secondaryGames.length}`);
console.log(`  With Upgrade Store: ${secondaryGames.filter(g => g.hasShop).length}/${secondaryGames.length}`);
