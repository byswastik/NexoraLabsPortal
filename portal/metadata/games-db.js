/**
 * Nexora Core Games Database (v2.0 Curated)
 * Static metadata registry for platform catalog matching and SEO indices.
 * Curated catalog of studio-crafted HTML5 & 3D web games with complete controls schema and rich metadata.
 */

export const GAMES_DATABASE = [
  {
    "id": "neon-drift-3d",
    "title": "Touge Legends 3D",
    "category": "racing",
    "creator": "NexoraPlay",
    "description": "Race a classic coupe down a misty mountain pass in five stages, with a rival to beat on each. Slide through hairpins, thread the traffic and save nitro for the straights.",
    "howToPlay": "Reach each stage gate with the car in one piece. The car drives itself: brake with S or Down, steer with A and D or the arrow keys, hold Shift or Z to drift, and press Space for nitro. The bumper forgives one knock per stage; the next one ends the run. Passing cars closely and drifting through corners earns points and credits for the garage. You can also build your own track and share it as a link.",
    "thumbnail": "/thumbs/neon-drift-3d.webp",
    "screenshots": [
      "/thumbs/neon-drift-3d.webp"
    ],
    "tags": [
      "racing",
      "arcade",
      "action",
      "builder"
    ],
    "src": "/games/active/neon-drift-3d/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Shift",
        "Space"
      ],
      "keybindings": [
        {
          "keys": [
            "S",
            "Down"
          ],
          "label": "Brake (the car drives itself)"
        },
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Steer left or right"
        },
        {
          "keys": [
            "Shift",
            "Z"
          ],
          "label": "Drift"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Nitro boost"
        }
      ],
      "pad": {
        "keys": { "left": "KeyA", "right": "KeyD", "A": "Space", "RB": "Space", "B": "ShiftLeft", "RT": "ShiftLeft", "X": "ShiftLeft", "LT": "KeyS" },
        "rows": [["Stick", 1], ["A", 3], ["B RT", 2], ["LT", 0]]
      },
      "touch": "On-screen stick or tilt your phone, plus drift, nitro and brake buttons",
      "summary": "Steer with WASD or the arrow keys, hold Shift or Z to drift for points, and press Space for nitro."
    }
  },
  {
    "id": "neon-knight",
    "title": "Aegis Rampart",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Hold a gothic castle gate through the night. Fight skeletons, gargoyles, war hounds and sorcerers along five walls, take relics on the way, and beat the master who waits at the end of each.",
    "howToPlay": "Stop the invaders before they reach the castle gate on the left. Move with A and D or the arrow keys, jump with W, Up or Space (twice for a double jump), and drop through a ledge with S. Press S in the air to dive: the landing hits everyone near you and breaks shields. Strike with J, Z or left click, dash with K, X or Shift, and raise the shield with L or C, or right click. A well-timed parry stuns the attacker, and a dash passes straight through arrows. A sorcerer's orb can be struck back at him. After the second wave of a wall, and after its master, you choose one of three relics for the rest of the run. Red marks on the ground show where thorns or ice are about to come.",
    "thumbnail": "/thumbs/neon-knight.webp",
    "screenshots": [
      "/thumbs/neon-knight.webp"
    ],
    "tags": [
      "action",
      "arcade",
      "boss"
    ],
    "src": "/games/active/neon-knight/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space",
        "J",
        "Shift",
        "L"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Move left or right (S drops through a ledge)"
        },
        {
          "keys": [
            "W",
            "Space"
          ],
          "label": "Jump, press again to double jump; S in the air dives"
        },
        {
          "keys": [
            "J",
            "Z",
            "Click"
          ],
          "label": "Sword attack"
        },
        {
          "keys": [
            "K",
            "Shift"
          ],
          "label": "Dash"
        },
        {
          "keys": [
            "L",
            "C",
            "Right-Click"
          ],
          "label": "Shield parry"
        }
      ],
      "pad": {
        "keys": { "left": "KeyA", "right": "KeyD", "down": "KeyS", "A": "Space", "X": "KeyJ", "RT": "KeyJ", "B": "ShiftLeft", "RB": "ShiftLeft", "Y": "KeyL", "LB": "KeyL", "LT": "KeyL" },
        "rows": [["Stick", 0], ["A", 1], ["X", 2], ["B", 3], ["Y", 4]]
      },
      "touch": "On-screen pad, plus jump, sword, dash and parry buttons",
      "summary": "Move with A and D (S drops down), jump with Space or W, slash with J, Z or left click, dash with K or Shift, and parry with L, C or right click."
    }
  },
  {
    "id": "draw-to-smash",
    "title": "Draw & Smash",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Draw a shape on the page, let go, and it becomes heavy and falls. Use it to smash every bad egg across 40 physics puzzles with fans, balloons, belts and cannons, or build your own stage and share it.",
    "howToPlay": "Draw with the mouse or your finger, then let go to drop the shape. Everything on the page waits until your ink lands, and while ink is left you can draw again. Smash every egg to clear the stage; the less ink you use, the more stars you earn. On a keyboard, move the pen with the arrow keys, draw with Space, and pick a ready-made bar, block or wedge with 1, 2 and 3. From stage 4 on, red hatched areas are off limits for your pen. Stuck? After two misses a bulb shows you a shape that works.",
    "thumbnail": "/thumbs/draw-to-smash.webp",
    "screenshots": [
      "/thumbs/draw-to-smash.webp"
    ],
    "tags": [
      "physics",
      "puzzle",
      "casual",
      "builder"
    ],
    "src": "/games/active/draw-to-smash/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Arrows",
        "Space",
        "1-3"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Draw shapes"
        },
        {
          "keys": [
            "Arrows",
            "Space"
          ],
          "label": "Move the pen and draw"
        },
        {
          "keys": [
            "1-3"
          ],
          "label": "Pick a bar, block or wedge shape"
        }
      ],
      "pad": {
        "keys": { "B": "KeyZ", "Y": "KeyR", "X": "Digit1", "LB": "Digit2", "RB": "Digit3", "LT": "KeyH" },
        "rows": [["Stick + A", 1], ["X LB RB", 2]]
      },
      "touch": "Draw shapes with your finger",
      "summary": "Draw shapes in mid-air with the mouse, your finger or the keyboard pen. Let go to drop them and smash every egg."
    }
  },
  {
    "id": "pixel-gridiron",
    "title": "Gridiron Blitz",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Retro football with four drives to win the game. Read the defense, throw to the open receiver and dodge your way to the end zone, week after week of a season.",
    "howToPlay": "Pick a pass route with 1 to 4, or a run with 5, and press Space to snap. On a run, follow the gap your line opens; call it too often and they see it coming. Tap or drag downfield to throw: a long drag lobs the ball high, and 1 or 2 throws straight to a receiver. With the ball in hand, dodge with A and D or the arrow keys, press Space to spin out of a tackle, and Shift or F to dive for the last yards. Close to the posts you can kick a field goal with Space, or press G to go for the touchdown instead. After a touchdown, kick for one more point or run one play for two. The two-minute drill is a race against the clock, where every touchdown adds seconds.",
    "thumbnail": "/thumbs/pixel-gridiron.webp",
    "screenshots": [
      "/thumbs/pixel-gridiron.webp"
    ],
    "tags": [
      "sports",
      "arcade",
      "casual"
    ],
    "src": "/games/active/pixel-gridiron/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "A/D",
        "Arrows",
        "Space",
        "Shift",
        "1-5"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D",
            "Left",
            "Right"
          ],
          "label": "Dodge left or right"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Snap, spin or kick a field goal"
        },
        {
          "keys": [
            "Shift",
            "F"
          ],
          "label": "Dive forward"
        },
        {
          "keys": [
            "1-3",
            "4",
            "5"
          ],
          "label": "Pick a play or a quick pass"
        }
      ],
      "pad": {
        "keys": { "up": "KeyW", "down": "KeyS", "left": "KeyA", "right": "KeyD", "A": "Space", "B": "ShiftLeft", "X": "Digit1", "Y": "Digit2", "LB": "Digit3", "RB": "Digit4", "RT": "Digit5" },
        "rows": [["Stick", 0], ["A", 1], ["B", 2], ["X Y LB RB RT", 3]]
      },
      "touch": "Tap or drag downfield to throw; use the buttons to spin, dive and dodge",
      "summary": "Tap or drag downfield to aim a pass, dodge with A and D or the buttons, press Space to snap, spin or kick, and Shift to dive."
    }
  },
  {
    "id": "neon-chess",
    "title": "Zen Chess Masters",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Full chess against eight masters, each at home somewhere else: a hasty mouse in the kitchen, a frog by the lily pond, a fox among the autumn leaves, a patient turtle in a raked garden. Beat them all, play a friend on the same screen or a friend far away by link, or solve 200 puzzles: mate in one, then mate in two.",
    "howToPlay": "Click or tap a piece to see where it can go, then pick a square. On a keyboard, move with the arrow keys and choose with Space or Enter. All the rules are here: castling, en passant, promotion and draws. Press U to undo and F to flip the board. To play a friend somewhere else, press Play a friend, make your move and send the link: they move and send one back. Each of the eight masters likes something else: Momo loves the knights, Gus trades whatever is on offer, Kiko runs at your king, Bodo builds a wall. A win without taking a move back earns all three stars.",
    "thumbnail": "/thumbs/neon-chess.webp",
    "screenshots": [
      "/thumbs/neon-chess.webp"
    ],
    "tags": [
      "board",
      "strategy",
      "2-player"
    ],
    "players": 2,
    "playerModes": [
      "1P_VS_AI",
      "2P_DESK_MATE"
    ],
    "deskMateSchema": {
      "p1": {
        "label": "White (Ivory)",
        "keys": [
          "Mouse",
          "Arrows",
          "Space"
        ],
        "touchZone": "board"
      },
      "p2": {
        "label": "Black (Walnut)",
        "keys": [
          "Mouse",
          "Arrows",
          "Space"
        ],
        "touchZone": "board"
      }
    },
    "src": "/games/active/neon-chess/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "4 / 3",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Arrows",
        "Space",
        "U",
        "F"
      ],
      "keybindings": [
        {
          "keys": [
            "Click",
            "Space"
          ],
          "label": "Pick a piece and its square"
        },
        {
          "keys": [
            "Arrows"
          ],
          "label": "Move the board cursor"
        },
        {
          "keys": [
            "U",
            "F"
          ],
          "label": "Undo a move or flip the board"
        }
      ],
      "pad": {
        "keys": { "up": "KeyW", "down": "KeyS", "left": "KeyA", "right": "KeyD", "A": "Space", "X": "KeyU", "Y": "KeyF" },
        "rows": [["Stick", 1], ["A", 0], ["X Y", 2]]
      },
      "touch": "Tap a piece, then tap where it goes",
      "summary": "Click, tap or use the arrows and Space to see legal moves. Castle, promote, and play the computer or a friend on the same device."
    }
  },
  {
    "id": "retro-blocks",
    "title": "Master Blocks",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "A falling-block puzzle that builds a city. Every row you clear puts one more floor on the town behind the board, and it is still there next time. Play a marathon from morning to midnight, race the clock to 40 lines, or dig through 36 stages of stone, iron, jewels and embers. Two people can also battle on one screen: rows you clear in twos and more rise up under the other side.",
    "howToPlay": "Fill a row from side to side to clear it. Move with A and D or the arrow keys, rotate with W, Up or X (Z turns the other way), lower with S or Down, drop with Space, and hold a piece for later with C or Shift. Four lines at once, clears in a row and T-spins score the most. In the stages, an iron row cracks first and needs a second clear, an ember burns the row below as well, and on some the floor comes up by a row every few pieces. Fewer pieces earn more stars. To see all you have built, press Your city on the title. For two players, the first one uses A, D, W, S and Space with the left Shift to hold, and the second one the arrows, Enter and the right Shift; on a phone or tablet each plays on their own well.",
    "thumbnail": "/thumbs/retro-blocks.webp",
    "screenshots": [
      "/thumbs/retro-blocks.webp"
    ],
    "tags": [
      "puzzle",
      "arcade",
      "casual",
      "2-player"
    ],
    "players": 2,
    "src": "/games/active/retro-blocks/index.html",
    "mobile": true,
    "orientation": "portrait",
    "wideOnComputers": true,
    "aspectRatio": "9 / 14",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Arrows",
        "WASD",
        "Space",
        "C"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Move the block left or right"
        },
        {
          "keys": [
            "W",
            "Up",
            "Z"
          ],
          "label": "Rotate"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Hard drop"
        },
        {
          "keys": [
            "C",
            "Shift"
          ],
          "label": "Hold piece"
        }
      ],
      "pad": {
        "keys": { "left": "ArrowLeft", "right": "ArrowRight", "down": "ArrowDown", "A": "ArrowUp", "B": "KeyZ", "Y": "Space", "RT": "Space", "X": "KeyC", "LB": "KeyC", "RB": "KeyC" },
        "rows": [["Stick", 0], ["A B", 1], ["Y", 2], ["X", 3]]
      },
      "touch": "Swipe left or right to move, tap to rotate, swipe down to drop",
      "summary": "Move with A and D, rotate with W, Up, X or Z, hard drop with Space, and hold with C or Shift."
    }
  },
  {
    "id": "laser-path",
    "title": "Prism Logic",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Bend a beam of light with mirrors, prisms, filters and portals until every crystal glows. 48 hand-made levels, endless puzzles that can always be solved, and a maker for your own.",
    "howToPlay": "Drag a piece from the tray onto the bench and turn it by its gold knob, then fire the laser and adjust while the beam is on. A prism splits white light into red, green and blue, a filter lets one color through, and light that enters a portal leaves from its twin. Two-color crystals need both of their colors at once. Match par to earn three stars. On a keyboard, 1 to 6 pick a piece, Q and E turn it (hold Shift for small steps), Space fires and H shows a hint.",
    "thumbnail": "/thumbs/laser-path.webp",
    "screenshots": [
      "/thumbs/laser-path.webp"
    ],
    "tags": [
      "puzzle",
      "physics",
      "casual",
      "builder"
    ],
    "src": "/games/active/laser-path/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "4 / 3",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Q/E",
        "Space",
        "H"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Place, drag and turn pieces"
        },
        {
          "keys": [
            "Q",
            "E"
          ],
          "label": "Turn the selected piece (Shift for small steps)"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Fire the laser"
        }
      ],
      "pad": {
        "keys": { "up": "ArrowUp", "down": "ArrowDown", "left": "ArrowLeft", "right": "ArrowRight", "A": "Enter", "X": "Space", "LB": "KeyQ", "RB": "KeyE", "Y": "Tab", "B": "KeyX", "RT": "KeyT", "LT": "KeyH" },
        "rows": [["A + Stick", 0], ["LB RB", 1], ["X", 2]]
      },
      "touch": "Drag a piece onto the bench, then turn it by its gold knob",
      "summary": "Place mirrors, prisms, filters and portals by dragging or tapping, turn them with Q and E or the gold knob, and press Space to fire the laser. H shows a hint."
    }
  },
  {
    "id": "cyber-rogue",
    "title": "Hex Phalanx",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Turn-based battles on a hex grid. Lead a lone spear fighter down through sandstone halls, shove monsters into lava and face the Overlord, the Cyclops and the Gorgon, one on every tenth floor.",
    "howToPlay": "You move, then the monsters move. Step to a neighboring hex by tapping it or with WASD or the arrow keys, and walk into a monster to stab it. Skills cost energy: 1 or Q is a shield bash, 2 or E a leap, 3 or R throws your spear, and you walk over it to pick it up again. Space waits a turn and gives one energy back. Rest at the shrine on each floor, and use the lava: a shove is often better than a stab. Deeper halls have a trick of their own: spikes that strike every third turn, and ice that carries you, or a monster you shove, on until something stops it.",
    "thumbnail": "/thumbs/cyber-rogue.webp",
    "screenshots": [
      "/thumbs/cyber-rogue.webp"
    ],
    "tags": [
      "action",
      "strategy",
      "arcade",
      "boss"
    ],
    "src": "/games/active/cyber-rogue/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space",
        "1-3"
      ],
      "keybindings": [
        {
          "keys": [
            "W",
            "A",
            "S",
            "D"
          ],
          "label": "Move one hex"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Wait a turn (+1 energy)"
        },
        {
          "keys": [
            "1",
            "2",
            "3"
          ],
          "label": "Shield bash, leap or spear throw"
        }
      ],
      "pad": {
        "keys": { "up": "KeyW", "down": "KeyS", "left": "KeyA", "right": "KeyD", "A": "Space", "X": "Digit1", "B": "Digit2", "Y": "Digit3" },
        "rows": [["Stick", 0], ["A", 1], ["X B Y", 2]]
      },
      "touch": "Tap a nearby hex to move or attack; tap a skill to use it",
      "summary": "Move hex by hex with WASD, the arrows or taps, hit the monsters, spend energy on skills 1 to 3, and press Space to wait."
    }
  },
  {
    "id": "glitch-dungeon",
    "title": "Trick Dungeon",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "35 torchlit rooms where the floor, the bridges and even the doors can lie to you. Die, laugh, learn the trick, then build a nastier room yourself.",
    "howToPlay": "Reach the real exit of each room. Move with A and D or the arrow keys and jump with Space, W or Up; a short press makes a short hop. R restarts the room at once, and your run is saved, so you can come back to the same room later. Fewer deaths and a quicker run give a better score. Stuck in a room? After eight falls you can skip it for five extra deaths.",
    "thumbnail": "/thumbs/glitch-dungeon.webp",
    "screenshots": [
      "/thumbs/glitch-dungeon.webp"
    ],
    "tags": [
      "action",
      "arcade",
      "platformer",
      "builder"
    ],
    "src": "/games/active/glitch-dungeon/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 10",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space",
        "R"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Move left or right"
        },
        {
          "keys": [
            "W",
            "Space"
          ],
          "label": "Jump over traps"
        },
        {
          "keys": [
            "R"
          ],
          "label": "Restart the room"
        }
      ],
      "pad": {
        "keys": { "left": "KeyA", "right": "KeyD", "up": "KeyI", "down": "KeyK", "A": "Space", "B": "Space", "Y": "KeyR", "X": "KeyN" },
        "rows": [["Stick", 0], ["A", 1], ["Y", 2]]
      },
      "touch": "Left, right and jump buttons under the game",
      "summary": "Move with A and D or the arrows, jump traps with Space, W or Up, and press R to restart."
    }
  },
  {
    "id": "grid-overload",
    "title": "Swarm Survivor",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Steer a little submarine through five seas that fill with jellyfish, crabs and bosses. Your weapons fire on their own, so grab pearls, pick from eight weapons and outlast the swarm. Or dive together on one screen: two subs, one swarm, and whoever goes down comes back when the other one stays close.",
    "howToPlay": "Move with WASD, the arrow keys or by dragging anywhere on the screen. Firing is automatic, and weapons pick their own targets. Collect pearls to level up, then pick one of three upgrades with a tap or the 1, 2 and 3 keys. The sub carries five of the eight weapons, and each has a partner upgrade that turns it into something bigger. R or a tap on Other cards deals three new ones. The deeper you dive, the stranger it gets: needlefish charge along a red lane, pufferfish burst, squids spit ink and mother jellies split into four. For two players, the first one steers with WASD and the second one with the arrows, and on a phone or tablet each drags on their own half. Pearls and upgrades count for both, and you take turns picking.",
    "thumbnail": "/thumbs/grid-overload.webp",
    "screenshots": [
      "/thumbs/grid-overload.webp"
    ],
    "tags": [
      "shooter",
      "action",
      "arcade",
      "boss",
      "2-player"
    ],
    "players": 2,
    "src": "/games/active/grid-overload/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "1-3"
      ],
      "keybindings": [
        {
          "keys": [
            "W",
            "A",
            "S",
            "D"
          ],
          "label": "Steer (weapons fire by themselves)"
        },
        {
          "keys": [
            "1",
            "2",
            "3"
          ],
          "label": "Pick an upgrade"
        }
      ],
      "pad": {
        "keys": { "up": "KeyW", "down": "KeyS", "left": "KeyA", "right": "KeyD" },
        "rows": [["Stick", 0]]
      },
      "touch": "Drag anywhere to steer",
      "summary": "Steer with WASD, the arrows or the touch stick. Weapons fire and aim by themselves."
    }
  },
  {
    "id": "synthwave-tennis",
    "title": "Grand Slam Tennis",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Arcade tennis on hard, clay or grass. Win a six-round tour against rivals who each play their own way, hit the rings in target practice, or play a friend on the same keyboard.",
    "howToPlay": "Get to the ball and your player swings by itself, so timing is about where you stand. Run with A and D, the mouse or your finger, hold W for topspin or S for slice (on a phone, flick up or down), and hold Q to lob (on a phone, flick down twice). A rival at the net can be passed on the side or lobbed. With two players, the second one runs with the left and right arrows and adds spin with up and down. Between two people, run left or right as you hit and the ball goes that way.",
    "thumbnail": "/thumbs/synthwave-tennis.webp",
    "screenshots": [
      "/thumbs/synthwave-tennis.webp"
    ],
    "tags": [
      "sports",
      "arcade",
      "2-player"
    ],
    "src": "/games/active/synthwave-tennis/index.html",
    "players": 2,
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "A/D",
        "W/S",
        "Q",
        "Arrows"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Player 1: move left or right"
        },
        {
          "keys": [
            "W",
            "S"
          ],
          "label": "Topspin or slice"
        },
        {
          "keys": [
            "Left",
            "Right"
          ],
          "label": "Player 2: move left or right"
        }
      ],
      "pad": {
        "keys": { "left": "KeyA", "right": "KeyD", "A": "KeyW", "B": "KeyS", "X": "KeyQ" },
        "rows": [["Stick", 0], ["A B", 1]]
      },
      "touch": "Drag sideways to move, flick up for topspin or down for slice",
      "summary": "Move with A and D or by dragging, add spin with W and S, and player 2 uses the arrow keys."
    }
  },
  {
    "id": "cyber-drifter-2099",
    "title": "Sunset Micro-Drift",
    "category": "racing",
    "creator": "NexoraPlay",
    "description": "Drift a small rally car around six sunset tracks, five laps each. Long drifts fill your nitro, and nitro gets you past the rivals. The Storm Cup turns the six tracks round and sends sand, ice, rain, fog and night over them, and podiums win you four more cars. Two people can race each other on one screen, each with half of it.",
    "howToPlay": "Steer with A and D or the arrow keys, drive with W or Up and brake with S or Down. Hold Space to slide through a bend: the longer the slide, the more nitro and points. Hold Shift to spend nitro. Boost pads sit on the racing line, and gravel slows you down. For two players, the first one uses A and D, S to drift and W for nitro, and the second one the arrows; on a phone or tablet each holds the sides of their own half.",
    "thumbnail": "/thumbs/cyber-drifter-2099.webp",
    "screenshots": [
      "/thumbs/cyber-drifter-2099.webp"
    ],
    "tags": [
      "racing",
      "arcade",
      "sports",
      "2-player"
    ],
    "players": 2,
    "src": "/games/active/cyber-drifter-2099/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space",
        "Shift"
      ],
      "keybindings": [
        {
          "keys": [
            "W",
            "A",
            "S",
            "D"
          ],
          "label": "Steer and drive"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Drift"
        },
        {
          "keys": [
            "Shift"
          ],
          "label": "Nitro boost"
        }
      ],
      "pad": {
        "keys": { "up": "KeyW", "down": "KeyS", "left": "KeyA", "right": "KeyD", "RT": "KeyW", "LT": "KeyS", "A": "Space", "X": "ShiftLeft", "B": "ShiftLeft", "RB": "ShiftLeft" },
        "rows": [["Stick RT", 0], ["A", 1], ["B", 2]]
      },
      "touch": "Left and right buttons, plus drift and nitro",
      "summary": "Steer with WASD or the arrow keys. Drift through bends with Space and boost with Shift."
    }
  },
  {
    "id": "quantum-pinball",
    "title": "Grand Pinball",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Four pinball tables, each with something of its own: a spinner, a shooting gallery with ducks, a temple that swallows the ball and a castle with a gate to break. Sixteen missions open them one after the other.",
    "howToPlay": "Hold Space, S or Down (on a phone, the right side of the screen) and let go to launch. Flip with A or Left and D or Right, or tap the left and right side of the screen. Shift, N or a quick swipe nudges the table; the fourth nudge in a row tilts it. For the first seconds of each ball a lost ball comes back.",
    "thumbnail": "/thumbs/quantum-pinball.webp",
    "screenshots": [
      "/thumbs/quantum-pinball.webp"
    ],
    "tags": [
      "physics",
      "arcade",
      "casual"
    ],
    "src": "/games/active/quantum-pinball/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "4 / 3",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space",
        "Shift"
      ],
      "keybindings": [
        {
          "keys": [
            "Space",
            "S",
            "Down"
          ],
          "label": "Pull and launch the plunger"
        },
        {
          "keys": [
            "A",
            "Left"
          ],
          "label": "Left flipper"
        },
        {
          "keys": [
            "D",
            "Right"
          ],
          "label": "Right flipper"
        },
        {
          "keys": [
            "Shift",
            "N"
          ],
          "label": "Nudge the table (3 nudges before tilt)"
        }
      ],
      "pad": {
        "keys": { "left": "KeyA", "right": "KeyD", "down": "KeyS", "LB": "KeyA", "LT": "KeyA", "RB": "KeyD", "RT": "KeyD", "A": "Space", "X": "ShiftLeft", "B": "ShiftRight" },
        "rows": [["A", 0], ["LB", 1], ["RB", 2], ["X B", 3]]
      },
      "touch": "Tap the left or right side to flip, hold the right side to launch, swipe to nudge",
      "summary": "Hold Space, S or Down to pull the plunger, press A or Left and D or Right to flip, and Shift or N to nudge."
    }
  },
  {
    "id": "stickman-rope",
    "title": "Grapple Wire",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Swing across a golden canyon on a grapple line. Ride the wind, dodge spinning saws, chain the rings and unlock new cloaks. Or race a friend on one screen, two wires over the same course, first to the flag.",
    "howToPlay": "Hold the mouse, your finger, Space or W to grab the nearest anchor and swing, and let go to fly. Letting go on the way up carries you furthest. Wind rings in a row build up speed. The further you get, the more anchors move or crumble, so don't hang around. In a race for two, the first player holds W or Space, the second one Up or Enter, and on a phone or tablet each holds their own half. Fall and you are back on the last wire a moment later.",
    "thumbnail": "/thumbs/stickman-rope.webp",
    "screenshots": [
      "/thumbs/stickman-rope.webp"
    ],
    "tags": [
      "physics",
      "action",
      "arcade",
      "2-player"
    ],
    "players": 2,
    "src": "/games/active/stickman-rope/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click",
        "Space",
        "W"
      ],
      "keybindings": [
        {
          "keys": [
            "Click",
            "Space",
            "W"
          ],
          "label": "Hold to grab a pillar and swing, let go to fly"
        }
      ],
      "pad": {
        "keys": { "A": "Space", "B": "Space", "RT": "Space" },
        "rows": [["A", 0]]
      },
      "touch": "Hold to grab an anchor, let go to fly",
      "summary": "Hold the mouse, your finger or Space to grab the glowing anchors and swing. Let go at the top of the swing to fly."
    }
  },
  {
    "id": "water-sort",
    "title": "Color Fluid Lab",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Pour colored liquid between glass tubes until each one holds a single color. 120 levels that can all be solved, with murky layers, wax seals, ribbons and tiny flasks along the way. Every level you solve leaves a layered bottle on the shelf behind you, with a gold ribbon for three stars.",
    "howToPlay": "Tap a tube to pick it up, then tap where to pour. Color only pours onto the same color or into an empty tube. From level 13 on, special flasks join in: one with a ribbon only takes that color, one under wax opens when enough others are finished, and a small one holds two and has to end up empty. Undo as often as you like, add one extra tube if you are stuck, or ask for a hint and it shows a pour that works. Fewer pours earn more stars. On a keyboard, use the arrow keys and Space, the number keys, Z to undo, R to restart and H for a hint.",
    "thumbnail": "/thumbs/water-sort.webp",
    "screenshots": [
      "/thumbs/water-sort.webp"
    ],
    "tags": [
      "puzzle",
      "casual",
      "strategy"
    ],
    "src": "/games/active/water-sort/index.html",
    "mobile": true,
    "orientation": "portrait",
    "wideOnComputers": true,
    "aspectRatio": "9 / 16",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Arrows",
        "Space",
        "1-9",
        "Z"
      ],
      "keybindings": [
        {
          "keys": [
            "Click",
            "Space"
          ],
          "label": "Pick a tube, then pour into another"
        },
        {
          "keys": [
            "Arrows",
            "1-9"
          ],
          "label": "Move the tube cursor or pick a tube by number"
        },
        {
          "keys": [
            "Z",
            "U",
            "R"
          ],
          "label": "Undo or restart the level"
        }
      ],
      "pad": {
        "keys": { "up": "ArrowUp", "down": "ArrowDown", "left": "ArrowLeft", "right": "ArrowRight", "A": "Space", "B": "KeyZ", "Y": "KeyR", "X": "KeyH" },
        "rows": [["Stick", 1], ["A", 0], ["B Y", 2]]
      },
      "touch": "Tap a tube, then tap the tube to pour into",
      "summary": "Pour colors between tubes until each tube holds one color."
    }
  },
  {
    "id": "word-block",
    "title": "Cipher Blocks",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Trace a path through wooden letter tiles to spell words. Each word you find for the first time is bound as a book and flies to your shelves, thicker and finer the longer it is, and the library is still there next time. Reach the goal before your moves run out, do the odd job with ice, stones and fire, or see how many words you find in 60 seconds. A word of the day hides among 36 letters, the same one for everybody, and you can hide a word of your own for a friend.",
    "howToPlay": "Drag across letters that touch, in any direction, to spell a word of three letters or more. On a keyboard, just type the word and press Enter. Long words, bonus tiles, frozen tiles and words in a row all score more. Shuffle costs one move. From level 3 on, every second level gives you a job instead of a score to reach: melt the ice, use the starred letters, break the stones by spelling next to them, or find long words. A burning letter turns to stone if you leave it too long, and a word of six letters brings a joker. If you get stuck for a while, a word lights up on the board. In the word of the day nothing falls: every word you spell turns the letters green that belong to the hidden one.",
    "thumbnail": "/thumbs/word-block.webp",
    "screenshots": [
      "/thumbs/word-block.webp"
    ],
    "tags": [
      "word",
      "puzzle",
      "casual"
    ],
    "src": "/games/active/word-block/index.html",
    "mobile": true,
    "orientation": "portrait",
    "wideOnComputers": true,
    "aspectRatio": "9 / 16",
    "kidSafe": true,
    "ageRating": "Everyone",
    "updatedAt": "2026-12-22",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "A-Z",
        "Enter",
        "1"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Drag or tap letters next to each other"
        },
        {
          "keys": [
            "A-Z",
            "Enter"
          ],
          "label": "Type a word and play it"
        }
      ],
      "pad": {
        "keys": { "up": "ArrowUp", "down": "ArrowDown", "left": "ArrowLeft", "right": "ArrowRight", "A": "Space", "X": "Enter", "B": "Backspace", "Y": "Digit1" },
        "rows": [["Stick + A", 0], ["X", 1]]
      },
      "touch": "Drag or tap linked letters, then tap the last one to score",
      "summary": "Trace letters to make words, or type them. Each real word clears and the grid shifts."
    }
  }
];

/** Every tag that has at least one game, so no tag page is ever empty. Names and texts: locales, tag_names and tag_about. */
export const GAME_TAGS = [...new Set(GAMES_DATABASE.flatMap(game => game.tags || []))].sort();
