/** AI-made games this player saved with the star on a game page. Kept only in this browser. */
import { createCardList } from './localCards.js';

const saved = createCardList('nexora_saved_ugc', 100);

export const readSavedGames = saved.read;
export const isGameSaved = saved.has;
export const saveGame = saved.add;
export const unsaveGame = saved.remove;
