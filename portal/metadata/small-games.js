/** The small starter games (portal/creator/starters.js), as the search and the category pages list them. */
const small = (id, title, category) => ({ id: `starter-${id}`, title, category, tags: [], small: true, thumbnail: `/starters/${id}.webp` });

export const SMALL_GAMES = [
  small('cave-bat', 'Cave Bat', 'arcade'),
  small('roof-runner', 'Roof Runner', 'arcade'),
  small('brick-pop', 'Brick Pop', 'arcade'),
  small('pairs', 'Pairs', 'puzzle'),
  small('marble-tray', 'Marble Tray', 'puzzle'),
  small('four-in-line', 'Four in Line', '2-player'),
  small('puck-duel', 'Puck Duel', '2-player'),
  small('paper-plane', 'Paper Plane', 'arcade'),
  small('solitaire', 'Solitaire', 'puzzle'),
  small('sudoku', 'Sudoku', 'puzzle'),
  small('mole-patch', 'Mole Patch', 'puzzle'),
  small('garden-snake', 'Garden Snake', 'arcade'),
  small('checkers', 'Checkers', '2-player'),
  small('double-up', 'Double Up', 'puzzle'),
  small('bubble-reef', 'Bubble Reef', 'arcade'),
  small('tile-garden', 'Tile Garden', 'puzzle'),
  small('reversi', 'Reversi', '2-player'),
  small('spider', 'Spider', 'puzzle'),
  small('nonogram', 'Nonogram', 'puzzle'),
  small('word-search', 'Word Search', 'puzzle'),
  small('tower-stack', 'Tower Stack', 'arcade'),
  small('cloud-hop', 'Cloud Hop', 'arcade'),
  small('rock-storm', 'Rock Storm', 'arcade'),
  small('flower-pipes', 'Flower Pipes', 'puzzle'),
  small('freecell', 'FreeCell', 'puzzle'),
  small('tic-tac-toe', 'Tic Tac Toe', '2-player'),
  small('sea-battle', 'Sea Battle', '2-player'),
  small('balloon-words', 'Balloon Words', 'puzzle'),
  small('road-hop', 'Road Hop', 'arcade'),
  small('mini-golf', 'Mini Golf', 'sports'),
  small('pool-table', 'Pool Table', 'sports'),
  small('hedge-maze', 'Hedge Maze', 'arcade')
];

export const isSmallGame = (id) => SMALL_GAMES.some((g) => g.id === id);
/** Where a game from the search is played. */
export const playPath = (id) => (isSmallGame(id) ? `/mini/${id.replace('starter-', '')}` : `/game/${id}`);
