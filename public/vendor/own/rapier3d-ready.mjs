// Rapier for a build step that starts its engine by itself: here it is started before the game gets it.
import RAPIER from '@dimforge/rapier3d-compat';
await RAPIER.init();
export * from '@dimforge/rapier3d-compat';
export default RAPIER;
