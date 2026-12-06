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
    "description": "Arcade-style pseudo-3D mountain downhill pass racer. Power slide through misty hairpin switchbacks, dodge guardrails, and master counter-steering on Japanese touge roads.",
    "howToPlay": "Race down mountain switchbacks in 3D. Controls: Steer with A/D or Left/Right arrows, Accelerate with W/Up, Brake with S/Down, hold Shift or Z to initiate drift, and press Space for 3-tier Nitro Overdrive. Pro Tip: Initiate your drift before turning into the apex to prevent understeer into the guardrail.",
    "thumbnail": "/thumbs/neon-drift-3d.webp",
    "screenshots": [
      "/thumbs/neon-drift-3d.webp"
    ],
    "tags": [
      "racing",
      "arcade",
      "action"
    ],
    "src": "/games/active/neon-drift-3d/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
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
            "W",
            "Up"
          ],
          "label": "Throttle"
        },
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Steer Left / Right"
        },
        {
          "keys": [
            "Shift",
            "Z"
          ],
          "label": "Initiate Drift"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Nitro Overdrive"
        }
      ],
      "touch": "Virtual Thumbstick + Drift, Nitro & Brake Buttons",
      "summary": "Steer with WASD or Arrows, hold Shift/Z to swing into a high-score drift, and fire Nitro with Space."
    }
  },
  {
    "id": "neon-knight",
    "title": "Aegis Rampart",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Defend towering gothic castle ramparts under a moonlit sky. Slay soaring gargoyles, leap across spiked battlements, and unleash crushing sword shockwaves against enemy hordes.",
    "howToPlay": "Battle castle invaders across high ramparts. Controls: Move with A/D or Arrow Keys, Jump with W, Up Arrow, or Space, Sword Attack with J, Z, or Left Click, Dash with K, X, or Shift, and Parry with L or C. Pro Tip: Dash through enemy projectile barrages to trigger invulnerability frames.",
    "thumbnail": "/thumbs/neon-knight.webp",
    "screenshots": [
      "/thumbs/neon-knight.webp"
    ],
    "tags": [
      "action",
      "arcade",
      "runner"
    ],
    "src": "/games/active/neon-knight/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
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
          "label": "Move Left / Right"
        },
        {
          "keys": [
            "W",
            "Space"
          ],
          "label": "Jump / Double Jump"
        },
        {
          "keys": [
            "J",
            "Z"
          ],
          "label": "Sword Attack"
        },
        {
          "keys": [
            "K",
            "Shift"
          ],
          "label": "Dash Dodge"
        },
        {
          "keys": [
            "L",
            "C"
          ],
          "label": "Shield Parry"
        }
      ],
      "touch": "Virtual D-Pad + Jump / Attack Buttons",
      "summary": "Move with A/D or Left/Right. Jump with Space/W, strike with J/Z or Click, dash with K/Shift, and parry with L/C."
    }
  },
  {
    "id": "draw-to-smash",
    "title": "Draw & Smash",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Notebook doodle physics puzzle on blue graph paper. Sketch custom stone shapes and weights with graphite pencil; once drawn, gravity drops your sketch to smash evil cartoon eggs nestled in platforms.",
    "howToPlay": "Sketch physics shapes to crack all eggs on the board. Controls: Click and drag or draw on screen to sketch a stone shape. Release cursor to let physics gravity drop your object. Pro Tip: Draw tall L-shapes or heavy wedges to pivot over obstacles and roll down slopes!",
    "thumbnail": "/thumbs/draw-to-smash.webp",
    "screenshots": [
      "/thumbs/draw-to-smash.webp"
    ],
    "tags": [
      "physics",
      "puzzle",
      "casual"
    ],
    "src": "/games/active/draw-to-smash/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click",
        "Drag"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Draw Physics Rigid Lines / Hammers"
        }
      ],
      "touch": "Draw Freehand Shapes with Finger",
      "summary": "Draw custom physics shapes in mid-air. Once released, gravity drops them to crush targets."
    }
  },
  {
    "id": "pixel-gridiron",
    "title": "Gridiron Blitz",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Classic 8-bit arcade football action on emerald stadium turf. Read defensive coverage, bullet passes to wide receivers on slant routes, and juke past linebackers for touchdowns.",
    "howToPlay": "Drive down the field and score touchdowns. Controls: Press Space or Enter to snap, click and drag back from quarterback to aim pass trajectory, and release to throw. Juke defenders left/right with A/D or Left/Right Arrows and trigger spin moves with Space. Press 1-3 pre-snap to pick plays. Pro Tip: Lead your receivers into open space on crossing routes!",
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
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "A/D",
        "Arrows",
        "Space",
        "1-3"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D",
            "Left",
            "Right"
          ],
          "label": "Juke Left / Right"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Snap / Spin / Kick"
        },
        {
          "keys": [
            "1-3"
          ],
          "label": "Select Play Route"
        }
      ],
      "touch": "Drag Back to Aim Pass, Drag Left/Right to Juke",
      "summary": "Drag back to throw passes, juke defenders with A/D or Left/Right Arrows, and press Space to snap, spin, or kick."
    }
  },
  {
    "id": "neon-chess",
    "title": "Zen Chess Masters",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Tabletop chess masterclass in a serene Scandinavian studio. Move hand-carved birch and dark walnut pieces on a clean linen board against adaptive multi-tier AI.",
    "howToPlay": "Play chess against computer opponents. Controls: Click a piece to view valid move highlights, then click the destination square. Pro Tip: Control the center four squares early to unlock your knights and bishops.",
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
          "Touch"
        ],
        "touchZone": "board"
      },
      "p2": {
        "label": "Black (Walnut)",
        "keys": [
          "Mouse",
          "Touch"
        ],
        "touchZone": "board"
      }
    },
    "src": "/games/active/neon-chess/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "4 / 3",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click"
      ],
      "keybindings": [
        {
          "keys": [
            "Click"
          ],
          "label": "Select Piece & Target Square"
        }
      ],
      "touch": "Tap Piece to Select, Tap Destination to Move",
      "summary": "Click or tap pieces to view legal moves and select target square."
    }
  },
  {
    "id": "retro-blocks",
    "title": "Master Blocks",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Tabletop arcade block puzzle powered by authentic 7-bag SRS rotation. Drop, rotate, and hard-drop falling blocks to clear multiple lines and chain back-to-back quad clears.",
    "howToPlay": "Stack and clear falling geometric blocks. Controls: Move with Left/Right arrows or A/D, Soft Drop with Down/S, Hard Drop with Space, Rotate with Up/W/X (or Z counter-clockwise), and Hold Piece with C or Shift. Pro Tip: Set up a 4-line well on the right side for maximum points!",
    "thumbnail": "/thumbs/retro-blocks.webp",
    "screenshots": [
      "/thumbs/retro-blocks.webp"
    ],
    "tags": [
      "puzzle",
      "arcade",
      "casual"
    ],
    "src": "/games/active/retro-blocks/index.html",
    "mobile": true,
    "orientation": "portrait",
    "aspectRatio": "9 / 14",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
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
          "label": "Shift Block Left / Right"
        },
        {
          "keys": [
            "W",
            "Up",
            "Z"
          ],
          "label": "Rotate Piece"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Hard Drop"
        },
        {
          "keys": [
            "C",
            "Shift"
          ],
          "label": "Hold Piece"
        }
      ],
      "touch": "Swipe Left/Right to Move, Tap to Rotate, Swipe Down to Drop",
      "summary": "Move blocks with A/D, rotate with W/Up/X or Z, hard drop with Spacebar, and hold with C/Shift."
    }
  },
  {
    "id": "laser-path",
    "title": "Prism Logic",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Optical glass puzzle lab. Drag and position reflective mirrors and prisms to refract pure laser beams into target energy cores across intricate optical circuits.",
    "howToPlay": "Route laser beams into destination prisms. Controls: Click and drag mirrors with Mouse or Touch to redirect the beam at 90-degree angles. Pro Tip: Trace the beam path backward from targets to deduce mirror angles.",
    "thumbnail": "/thumbs/laser-path.webp",
    "screenshots": [
      "/thumbs/laser-path.webp"
    ],
    "tags": [
      "puzzle",
      "physics",
      "casual"
    ],
    "src": "/games/active/laser-path/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "4 / 3",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Drag & Rotate Mirrors"
        },
        {
          "keys": [
            "Click"
          ],
          "label": "Select Prism Slot"
        }
      ],
      "touch": "Touch & Drag Mirror Nodes",
      "summary": "Drag reflective mirrors to bend laser beams into target cores."
    }
  },
  {
    "id": "cyber-rogue",
    "title": "Hex Phalanx",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Turn-based tactical hex-grid dungeon crawler. Command a bronze-armored warrior on a hexagonal grid, chaining spear thrusts, shield bashes, and leaping strikes past mythical beasts.",
    "howToPlay": "Navigate turn-based hex tactical dungeons. Controls: Click adjacent hex tiles to move or strike with your spear. Use number keys or action buttons for special leap and shield abilities. Pro Tip: Line up enemies along straight hex axes to impale multiple foes with a single lunge.",
    "thumbnail": "/thumbs/cyber-rogue.webp",
    "screenshots": [
      "/thumbs/cyber-rogue.webp"
    ],
    "tags": [
      "action",
      "strategy",
      "arcade"
    ],
    "src": "/games/active/cyber-rogue/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space"
      ],
      "keybindings": [
        {
          "keys": [
            "W",
            "A",
            "S",
            "D"
          ],
          "label": "Turn-Based Movement"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Wait / Skip Turn"
        }
      ],
      "touch": "Tap Adjacent Tile to Move or Attack",
      "summary": "Move in grid steps with WASD. Walk into rogue drones to strike them."
    }
  },
  {
    "id": "glitch-dungeon",
    "title": "Trick Dungeon",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Deceptive retro dungeon trap platformer built on razor-sharp timing. Survive shifting floor spikes, collapsing stone bridges, fake exit doors, and hilarious surprise booby traps.",
    "howToPlay": "Reach the dungeon exit door alive. Controls: Move with A/D or Left/Right arrows, Jump with Space, W, or Up Arrow. Pro Tip: Never trust an innocent-looking floor tile—expect platforms to crumble, invert, or vanish!",
    "thumbnail": "/thumbs/glitch-dungeon.webp",
    "screenshots": [
      "/thumbs/glitch-dungeon.webp"
    ],
    "tags": [
      "action",
      "arcade",
      "runner"
    ],
    "src": "/games/active/glitch-dungeon/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows",
        "Space"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Move Left / Right"
        },
        {
          "keys": [
            "W",
            "Space"
          ],
          "label": "Jump Over Traps"
        },
        {
          "keys": [
            "R"
          ],
          "label": "Quick Retry Room"
        }
      ],
      "touch": "On-Screen Left / Right / Jump Buttons",
      "summary": "Move with A/D or Left/Right arrows, jump across deceptive traps with Space, W, or Up Arrow."
    }
  },
  {
    "id": "grid-overload",
    "title": "Swarm Survivor",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Sunlit coral-reef bathysphere survival. Glide across sandy ocean floors past jellyfish, crabs, and manta bosses, vacuum up pearlescent XP orbs, and evolve deep-sea gear to withstand massive swarms.",
    "howToPlay": "Survive ever-growing deep-sea swarms. Controls: Move with WASD, Arrow keys, or Touch joystick. Firing is automatic. Pro Tip: Circle tightly around dense swarms to concentrate weapon damage.",
    "thumbnail": "/thumbs/grid-overload.webp",
    "screenshots": [
      "/thumbs/grid-overload.webp"
    ],
    "tags": [
      "shooter",
      "action",
      "arcade"
    ],
    "src": "/games/active/grid-overload/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Mouse",
        "Click",
        "Space"
      ],
      "keybindings": [
        {
          "keys": [
            "W",
            "A",
            "S",
            "D"
          ],
          "label": "Twin-Stick Movement"
        },
        {
          "keys": [
            "Click"
          ],
          "label": "Aim & Fire Weapons"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Dash / Dodge"
        }
      ],
      "touch": "Dual Virtual Thumbsticks (Move & Aim)",
      "summary": "Move with WASD. Aim and shoot with Mouse Cursor. Dash with Spacebar."
    }
  },
  {
    "id": "synthwave-tennis",
    "title": "Grand Slam Tennis",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Sunlit clay stadium tennis court. Slice volleys, hit parabolic lobs, and time topspin winners in single-player or 2-Player local Desk-Mate matches.",
    "howToPlay": "Play fast-paced arcade tennis. Controls: Player 1 moves left/right with A/D (or Mouse/Touch drag) and sets Topspin/Slice with W/S; in 2P Desk-Mate mode, Player 2 moves with Left/Right Arrows and spins with Up/Down Arrows. Press Space or Enter to start/rematch. Pro Tip: Apply topspin on deep shots to curve fast winners past your opponent.",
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
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "A/D",
        "W/S",
        "Arrows",
        "Space"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D"
          ],
          "label": "Move P1 Left / Right"
        },
        {
          "keys": [
            "W",
            "S"
          ],
          "label": "Topspin / Slice Shot"
        },
        {
          "keys": [
            "Left",
            "Right"
          ],
          "label": "Move P2 Left / Right (2P)"
        }
      ],
      "touch": "Drag Finger Horizontally to Guide Racket",
      "summary": "Move left/right with A/D (or touch drag), apply spin with W/S, and use Arrow keys for P2."
    }
  },
  {
    "id": "cyber-drifter-2099",
    "title": "Sunset Micro-Drift",
    "category": "racing",
    "creator": "NexoraPlay",
    "description": "Cruise along golden California coastal highways at twilight. Drift through sweeping turns, catch slipstream speed boosts, and beat your best lap times under blazing sunset skies.",
    "howToPlay": "Navigate sunset coastal highway turns. Controls: Steer with Left/Right or A/D, Accelerate with Up/W, Brake with Down/S, Space to drift. Pro Tip: Tap drift right as you enter sharp turns to build nitro without clipping roadside barriers.",
    "thumbnail": "/thumbs/cyber-drifter-2099.webp",
    "screenshots": [
      "/thumbs/cyber-drifter-2099.webp"
    ],
    "tags": [
      "racing",
      "arcade",
      "runner"
    ],
    "src": "/games/active/cyber-drifter-2099/index.html",
    "mobile": true,
    "orientation": "landscape",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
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
          "label": "Steer / Drive"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Power Drift"
        },
        {
          "keys": [
            "Shift"
          ],
          "label": "Nitro Boost"
        }
      ],
      "touch": "Virtual Steering Wheel + Drift Button",
      "summary": "Steer with WASD or Arrow Keys. Drift on curves with Space and Boost with Shift."
    }
  },
  {
    "id": "quantum-pinball",
    "title": "Grand Pinball",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Retro cobalt-enamel and brushed-brass arcade pinball cabinet with flipper impulse reflection, pop bumpers, ruby drop targets, A/B/C rollover lamps, and mechanical chime audio.",
    "howToPlay": "Keep the pinball in play and rack up bumper scores. Controls: Left Flipper with A or Left Arrow; Right Flipper with D or Right Arrow. Ball launches automatically. Pro Tip: Cradle the ball on your flipper to aim deliberate shots up the multiplier ramps!",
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
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "WASD",
        "Arrows"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "Left"
          ],
          "label": "Left Flipper"
        },
        {
          "keys": [
            "D",
            "Right"
          ],
          "label": "Right Flipper"
        }
      ],
      "touch": "Left / Right Screen Tap Zones",
      "summary": "Tap left side for left flipper, right side for right flipper."
    }
  },
  {
    "id": "stickman-rope",
    "title": "Grapple Wire",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Madbox Stickman Hook style pendulum acrobat physics game in an industrial shipyard. Fire steel cables to yellow gantry cranes, swing past hazard girders, and bounce off trampoline safety nets.",
    "howToPlay": "Swing across construction crane anchors. Controls: Click, Tap, or hold Spacebar to hook onto nearest gantry anchor, release to launch forward. Pro Tip: Release at the lowest point of your swing arc to convert pendulum momentum into maximum horizontal speed.",
    "thumbnail": "/thumbs/stickman-rope.webp",
    "screenshots": [
      "/thumbs/stickman-rope.webp"
    ],
    "tags": [
      "physics",
      "action",
      "arcade"
    ],
    "src": "/games/active/stickman-rope/index.html",
    "mobile": true,
    "orientation": "any",
    "aspectRatio": "16 / 9",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click",
        "Space"
      ],
      "keybindings": [
        {
          "keys": [
            "Click",
            "Space"
          ],
          "label": "Hold to Grapple & Swing, Release to Fly"
        }
      ],
      "touch": "Touch & Hold to Grapple Anchor, Release to Launch",
      "summary": "Click and hold to grapple nearest glowing anchor. Release to launch forward."
    }
  },
  {
    "id": "water-sort",
    "title": "Color Fluid Lab",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Modern apothecary liquid sorting puzzle. Transfer vibrant watercolor inks between glass test tubes until every vial is filled with a single pure color solution.",
    "howToPlay": "Sort watercolor inks into matching vials. Controls: Click or tap a test tube to pick it up, then click another tube to pour. You can only pour if the receiving tube has room and matching top color. Pro Tip: Keep at least one empty test tube reserved as temporary overflow buffer.",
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
    "aspectRatio": "9 / 16",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click"
      ],
      "keybindings": [
        {
          "keys": [
            "Click"
          ],
          "label": "Select Source Tube, Then Destination Tube"
        }
      ],
      "touch": "Tap Source Tube, Then Tap Target Tube to Pour",
      "summary": "Pour matching watercolor inks between glass test tubes until each tube holds one pure color."
    }
  },
  {
    "id": "word-block",
    "title": "Cipher Blocks",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Vintage Scrabble tabletop word puzzle with polished maple letter tiles and brass point values. Trace continuous paths across adjacent letter blocks to spell verified English dictionary words.",
    "howToPlay": "Spell words by connecting adjacent letter tiles. Controls: Click and drag (or touch and drag) across neighboring letter tiles horizontally, vertically, or diagonally. Release to submit word. Pro Tip: Look for common prefixes like RE-, UN-, and suffixes like -ING or -ED to chain longer words.",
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
    "aspectRatio": "9 / 16",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2025-02-15",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Click",
        "Drag"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Drag Across Adjacent Letters"
        }
      ],
      "touch": "Trace Finger Across Connected Letter Cubes",
      "summary": "Trace across letters to form words. Valid words dissolve, shifting the grid."
    }
  }
];

export function getCategoryDetails(id) {
  const cats = {
    'action': { title: 'Action & Adventure', description: 'High-octane platformers, shooters, and fast-paced survival.' },
    'racing': { title: 'Racing & Driving', description: 'High-speed drifts, open highways, and vehicle physics challenges.' },
    'puzzle': { title: 'Puzzle & Strategy', description: 'Brain-bending logic, matching, and tactical challenges.' },
    'arcade': { title: 'Classic Arcade', description: 'Score attacks, wave defense, and retro reimaginings.' },
    'offline-ready': { title: 'Offline Ready (No WiFi Needed)', description: 'Play studio-crafted games 100% offline with zero lag and zero data usage.' },
    'Offline Ready': { title: 'Offline Ready (No WiFi Needed)', description: 'Play studio-crafted games 100% offline with zero lag and zero data usage.' }
  };
  return cats[id] || { title: id.toUpperCase(), description: 'Explore ' + id + ' games.' };
}

export const TAGS_METADATA = {
  "2-player": {
    "title": "2 Player Games",
    "description": "Play head-to-head with friends on one device! Challenge your rivals in local multiplayer board, sports, and reflex duels with no downloads needed."
  },
  "arcade": {
    "title": "Arcade Games",
    "description": "High-score chasing, coin-op nostalgia, and instant pick-up-and-play thrills. Test your lightning reflexes in classic arcade challenges."
  },
  "runner": {
    "title": "Endless Runner Games",
    "description": "Dash, jump, and weave through fast-paced obstacle courses. Survive as long as you can in intense 3D and side-scrolling endless runners."
  },
  "shooter": {
    "title": "Shooter Games",
    "description": "Lock and load! Blast through incoming alien swarms, dodge bullet storms, and unleash smart bombs in high-octane space and arena shooters."
  },
  "strategy": {
    "title": "Strategy & Tower Defense Games",
    "description": "Deploy defensive turrets, manage resources, and outwit smart opponents in tactical tower defense and grid conquest games."
  },
  "board": {
    "title": "Board Games",
    "description": "Timeless strategy favorites reimagined with sleek modern visuals. Play classic chess, four-in-a-row, and grid tactics online."
  },
  "puzzle": {
    "title": "Brain & Puzzle Games",
    "description": "Exercise your mind with spatial logic puzzles, beam reflection, liquid sorting, and chain reactions designed to test your problem-solving skills."
  },
  "merge": {
    "title": "Merge Games",
    "description": "Drop, combine, and match matching energy spheres and number tiles to create larger combos. Relaxing physics-based merge puzzles."
  },
  "physics": {
    "title": "Physics Games",
    "description": "Experiment with momentum, gravity, ragdoll swings, and bouncing trajectories in interactive physics sandbox games."
  },
  "racing": {
    "title": "Racing & Drifting Games",
    "description": "Burn rubber and hit top speeds! Master hairpin drifts, boost past rival cars, and set record lap times across bespoke tracks."
  },
  "rhythm": {
    "title": "Rhythm & Music Games",
    "description": "Feel the beat! Tap and groove along with synthwave soundtracks to land perfect tempo streaks and master melodic flow."
  },
  "word": {
    "title": "Word & Typing Games",
    "description": "Expand your vocabulary and speed up your typing speed with fast-action cipher blocks and keyboard typing challenges."
  },
  "casual": {
    "title": "Casual & Relaxing Games",
    "description": "Easy to pick up, satisfying to play, and stress-free. Enjoy quick gaming sessions anytime with soothing mechanics and smooth controls."
  },
  "sports": {
    "title": "Sports Games",
    "description": "Compete in high-energy retro football, arcade tennis, and motor sports showdowns with fast physics and quick matches."
  },
  "action": {
    "title": "Action & Adventure Games",
    "description": "Engage in fast-paced sword battles, stealth chases, and dynamic survival encounters where quick thinking keeps you alive."
  }
};

export function getTagDetails(tagSlug) {
  const normalized = (tagSlug || '').toLowerCase().trim();
  return TAGS_METADATA[normalized] || {
    title: `${tagSlug.charAt(0).toUpperCase() + tagSlug.slice(1)} Games`,
    description: `Play free ${tagSlug} games online instantly at NexoraPlay. No downloads, zero pop-ups, and smooth performance on all devices.`
  };
}
