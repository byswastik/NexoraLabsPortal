/**
 * What people type when they mean one of the twelve small games: somebody who types "memory" or "air hockey"
 * wants to play now. The same rules as in search-words.js: only words that are true of the game, and no other
 * company's names.
 */
export const SMALL_WORDS = {
  'starter-cave-bat': `bat, cave, fly, flying, flap, wings, bird, one button, one tap, murcielago, cueva, volar, alas, pajaro, un boton, morcego, caverna, voar, asas, passaro, um botao,
    fledermaus, hoehle, fliegen, fluegel, vogel, ein knopf, chauve-souris, grotte, voler, ailes, oiseau, un bouton, yarasa, magara, ucmak, kanat, kus, tek tus,
    خفاش, كهف, طيران, أجنحة, طائر, زر واحد, コウモリ, 洞窟, 飛ぶ, 羽, 鳥, ワンボタン, चमगादड़, गुफा, उड़ना, पंख, चिड़िया, एक बटन, chamgadar, udna, chidiya`,
  'starter-roof-runner': `run, runner, running, endless runner, endless, jump, roof, roofs, city, correr, corredor, sin fin, saltar, tejado, ciudad, corrida infinita, pular, telhado, cidade,
    laufen, laeufer, rennen, endlos, springen, dach, daecher, stadt, courir, coureur, sans fin, sauter, toit, ville, kosu, kosmak, sonsuz, ziplamak, cati, sehir,
    جري, ركض, بلا نهاية, قفز, سطح, مدينة, 走る, ランナー, エンドレス, ジャンプ, 屋根, 街, दौड़, दौड़ना, कूदना, छत, शहर, daud, daudna, kudna`,
  'starter-brick-pop': `brick, bricks, brick breaker, block breaker, breaker, paddle, ball, bounce, ladrillo, ladrillos, romper ladrillos, pelota, bola, rebotar, tijolo, tijolos, quebrar tijolos, bolinha,
    ziegel, steine, schlaeger, ball, abprallen, brique, briques, casse briques, casse-briques, raquette, balle, rebond, tugla, tugla kirma, raket, top,
    طوب, كسر الطوب, مضرب, كرة, ブロック崩し, レンガ, ボール, ईंट, ईंटें तोड़ना, गेंद, बल्ला, eent, gend`,
  'starter-pairs': `memory, memory game, matching, match, pairs, pair, cards, card, remember, concentration, memoria, parejas, cartas, recordar, pares, jogo da memoria, lembrar,
    gedaechtnis, paare, karten, merken, memoire, paires, cartes, hafiza, eslestirme, eslesme, kart, kartlar, ذاكرة, مطابقة, أزواج, بطاقات, 神経衰弱, 記憶, 記憶ゲーム, カード, ペア,
    याददाश्त, जोड़ी, जोड़े, कार्ड, मिलाना, yaaddasht, jodi`,
  'starter-marble-tray': `marble, marbles, labyrinth, maze, tilt, tilting, balance, ball, wooden, canica, canicas, laberinto, inclinar, equilibrio, bolinha de gude, labirinto,
    murmel, murmeln, labyrinth, irrgarten, kippen, balance, bille, billes, labyrinthe, pencher, equilibre, misket, bilye, labirent, egmek, denge,
    كرة زجاجية, متاهة, إمالة, توازن, ビー玉, 迷路, 傾ける, バランス, कंचा, कंचे, भूलभुलैया, झुकाना, संतुलन, kancha, bhulbhulaiya`,
  'starter-four-in-line': `four in a row, 4 in a row, four in line, four, 4, discs, row, line, board game, two players, friend, cuatro en raya, cuatro en linea, fichas, juego de mesa, dos jugadores, quatro em linha, 4 em linha, jogo de tabuleiro, dois jogadores,
    vier gewinnt, 4 gewinnt, vier in einer reihe, brettspiel, zwei spieler, quatre a la suite, jeu de societe, deux joueurs, dortlu, dort tas, masa oyunu, iki oyuncu,
    أربعة في صف, أربعة, لعبة لوحية, لاعبان, 四目並べ, 4目並べ, ボードゲーム, 二人, चार की कतार, चार, बोर्ड गेम, दो खिलाड़ी, char`,
  'starter-puck-duel': `air hockey, hockey, table hockey, puck, two players, friend, live, online, hockey de aire, disco, dos jugadores, amigo, hoquei de mesa, dois jogadores, amigo,
    airhockey, lufthockey, tischhockey, zwei spieler, freund, hockey sur table, palet, deux joueurs, ami, hava hokeyi, hokey, iki oyuncu, arkadas,
    هوكي, هوكي الهواء, لاعبان, صديق, エアホッケー, ホッケー, 二人, 友だち, एयर हॉकी, हॉकी, दो खिलाड़ी, दोस्त, dost`,
  'starter-paper-plane': `paper plane, plane, airplane, aeroplane, fly, flying, flight, glide, 3d, sky, avion de papel, avion, volar, vuelo, planear, cielo, aviao de papel, aviao, voar, voo, planar,
    papierflieger, flugzeug, fliegen, flug, gleiten, himmel, avion en papier, voler, vol, planer, ciel, kagit ucak, ucak, ucmak, ucus, gokyuzu,
    طائرة ورقية, طائرة, طيران, سماء, 紙飛行機, 飛行機, 飛ぶ, 空, काग़ज़ का जहाज़, हवाई जहाज़, उड़ना, आसमान, jahaz, udna`,
  'starter-solitaire': `solitaire, klondike, patience, cards, card, card game, solitario, cartas, baraja, juego de cartas, paciencia, baralho, jogo de cartas, solitaer, karten, kartenspiel,
    reussite, cartes, jeu de cartes, tek kisilik kart oyunu, kart, iskambil, سوليتير, ورق, كوتشينة, أوراق اللعب, ソリティア, クロンダイク, トランプ, カード, सॉलिटेयर, ताश, पत्ते, taash, patte`,
  'starter-sudoku': `sudoku, soduku, suduko, number puzzle, numbers, logic, numeros, logica, rompecabezas de numeros, puzle, quebra cabeca de numeros, zahlen, zahlenraetsel, logik, raetsel,
    chiffres, grille, logique, sayi, sayi bulmacasi, mantik, سودوكو, أرقام, لغز أرقام, منطق, 数独, ナンプレ, 数字, パズル, सुडोकू, सूडोकू, नंबर, पहेली, paheli`,
  'starter-mole-patch': `minesweeper, mines, mine, mine sweeper, moles, mole, logic, flags, no guessing, buscaminas, minas, topo, topos, logica, campo minado, toupeira, toupeiras, minenraeumer, minen, maulwurf, maulwuerfe, logik,
    demineur, taupe, taupes, logique, mayin tarlasi, mayin, kostebek, mantik, كاسحة ألغام, ألغام, خلد, منطق, マインスイーパー, 地雷, モグラ, माइनस्वीपर, बारूदी सुरंग, छछूंदर, chhachhundar`,
  'starter-garden-snake': `snake, snake game, worm, apple, garden, serpiente, vibora, culebra, manzana, jardin, cobrinha, jogo da cobrinha, cobra, maca, jardim, schlange, apfel, garten, wurm,
    serpent, pomme, yilan, yilan oyunu, elma, bahce, ثعبان, لعبة الثعبان, أفعى, تفاحة, حديقة, ヘビ, へび, スネーク, りんご, 蛇, साँप, सांप, सेब, बगीचा, saanp`
};
