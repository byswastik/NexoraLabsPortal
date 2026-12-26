/**
 * AI-made games this player opened lately, for "AI games you played lately" on the home page.
 * Kept only in this browser; the player can clear it from there.
 */
import { createCardList } from './localCards.js';

const played = createCardList('nexora_played_ugc', 12);

export const readPlayedGames = played.read;
export const rememberPlayedGame = played.add;
export const forgetPlayedGame = played.remove;
export const clearPlayedGames = played.clear;
