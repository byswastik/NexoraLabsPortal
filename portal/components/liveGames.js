/** The games two people can play live, each on a device of their own (components/livePlay.js). */
export const LIVE_GAMES = ['neon-chess', 'retro-blocks', 'synthwave-tennis', 'stickman-rope', 'cyber-drifter-2099', 'grid-overload', 'neon-drift-3d', 'word-block'];
/** The small ones that do the same (public/starters, tests/test-small-games.js keeps the list right). */
export const LIVE_SMALL = ['checkers', 'tic-tac-toe', 'sea-battle', 'reversi', 'puck-duel'];

/** Two friends on their way from one game to the next: the page that opens takes the line over (livePlay.js). */
export const liveMove = { take: null };
export const isLiveGame = (id) => LIVE_GAMES.includes(id);
export const canPlayLive = () => typeof window !== 'undefined' && typeof window.RTCPeerConnection === 'function';

const CODE = /^[A-Za-z0-9_-]{10}$/;
/** Does the code of a made game speak of live play (creator/livePrompt.js)? */
export const speaksLive = (html) => /NexoraCartridge\s*(?:\?\.|\.)\s*live\b/.test(String(html || ''));

/** The room of an invite link (`/game/retro-blocks?live=…`), or ''. */
export function invitedTo(search = window.location?.search || '') {
  const code = new URLSearchParams(search).get('live') || '';
  return CODE.test(code) ? code : '';
}
