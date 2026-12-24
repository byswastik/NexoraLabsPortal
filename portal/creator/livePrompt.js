/** How a game lets two people play live, each on a device of their own. English, for the AI tool that builds it. */
export const LIVE_PROMPT = `- Two people can play it live, each on their own device, without a server: NexoraPlay finds the friend by a link and carries the messages. The game must still work alone where this is missing.
  const live = window.NexoraCartridge?.live;
  live?.on('start', ({ player, seed, names }) => { ... }) both are there: player is 0 for one and 1 for the other, seed is the same whole number for both. It comes again for every rematch, so begin a fresh match in it.
  live?.on('message', (data) => { ... }) what the other side sent. live?.on('end', () => { ... }) the friend has left.
  live.invite() opens the window with the link: call it from a "Play a friend online" button, and show that button only if live is there.
  live.send(data) sends any JSON up to 3000 characters, surely and in order. live.sendFast(data) is for positions, up to 30 times a second; some may get lost.
  live.rematch() begins again for both. live.leave() ends it.
  Each side moves its own player and draws the other from the messages. For everything else exactly one side decides and tells the other, for instance the side the ball is on.`;

/** Does a wish ask for it? Players write in their own language. */
export const wantsLive = (wish) => /\blive\b|online|multi-?player|en vivo|ao vivo|en ligne|en direct|canlı|çevrimiçi|مباشر|اونلاين|أونلاين|ライブ|オンライン|リアルタイム/i.test(String(wish || ''));
