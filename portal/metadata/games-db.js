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
    "howToPlay": "Race down mountain switchbacks in 3D. Controls: Steer with A/D or Left/Right Arrows, Accelerate with W/Up, Brake with S/Down, hold Shift or Z to swing into corners, and press Space for 3-tier Nitro Overdrive. Choose between Touring, Touge Sprint, and Grand Prix modes or craft custom circuits in the Tour Builder. Pro Tip: Initiate your drift before turning into the apex to stay clear of the guardrails.",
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
    "updatedAt": "2026-12-08",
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
    "description": "Defend towering gothic castle ramparts under a moonlit sky. Leap onto stone battlements, guard the Castle Gate, slay soaring gargoyles, and unleash sword shockwaves against enemy hordes.",
    "howToPlay": "Battle castle invaders and guard the left Castle Gate across rampart waves. Controls: Move with A/D or Arrow Keys, Jump with W/Up/Space, Drop through battlements with S/Down, Sword Attack with J, Z, or Left Click, Dash with K, X, or Shift, and Shield Parry with L or C, or Right Click. Pro Tip: Dash through projectile barrages for i-frames and heal at the between-wave Shrine.",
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
    "updatedAt": "2026-12-08",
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
          "label": "Move Left / Right (S Drops from Ledge)"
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
            "Z",
            "Click"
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
            "C",
            "Right-Click"
          ],
          "label": "Shield Parry"
        }
      ],
      "touch": "Virtual D-Pad + Jump / Sword / Dash / Parry Buttons",
      "summary": "Move with A/D (S drops down), jump with Space/W, slash with J/Z/Left-Click, dash with K/Shift, and parry with L/C/Right-Click."
    }
  },
  {
    "id": "draw-to-smash",
    "title": "Draw & Smash",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Sunlit architect's sketchbook physics puzzle on warm drafting vellum. Sketch heavy graphite shapes; once released, gravity drops your creation to shatter sneaky bad eggs across 15 contraption stages.",
    "howToPlay": "Sketch physics shapes to crack every bad egg on the vellum blueprint. Controls: Click and drag (or use Arrow keys + Space/Enter, or 1/2/3 preset shapes) to draw heavy shapes. World hazards freeze in position until your ink drops. Earn 3 stars by spending minimal ink or share custom stages via the Builder!",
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
    "updatedAt": "2026-12-08",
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
          "label": "Sketch Ink Shapes & Contraptions"
        },
        {
          "keys": [
            "Arrows",
            "Space"
          ],
          "label": "Move Stylus Reticle & Draw"
        },
        {
          "keys": [
            "1-3"
          ],
          "label": "Stamp Bar / Block / Wedge Ink Preset"
        }
      ],
      "touch": "Draw Freehand Ink Shapes on Blueprint",
      "summary": "Draw physics shapes in mid-air via mouse, touch, or keyboard reticle; release to drop and smash every egg."
    }
  },
  {
    "id": "pixel-gridiron",
    "title": "Gridiron Blitz",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Classic 8-bit arcade football action on emerald stadium turf. Read defensive coverage, bullet passes to wide receivers on slant routes, and juke past linebackers for touchdowns.",
    "howToPlay": "Drive down the field and score touchdowns across 4 drives. Controls: Choose Slant (1), Post (2), Out (3), or Fly (4) routes and press Space to snap. Tap or drag anywhere on the field to aim a pass (long drags loft a high touch-pass lob, or press 1/2 in pocket to quick-pass). Steer runners with A/D, Arrows, thumb drag, or L/R buttons, Space to spin-break tackles, and Shift/F for a Diving Surge!",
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
    "updatedAt": "2026-12-08",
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
        "1-4"
      ],
      "keybindings": [
        {
          "keys": [
            "A",
            "D",
            "Left",
            "Right"
          ],
          "label": "Juke Runner Left / Right"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Snap / Spin / Field Goal Kick"
        },
        {
          "keys": [
            "Shift",
            "F"
          ],
          "label": "Diving Forward Surge"
        },
        {
          "keys": [
            "1-3",
            "4"
          ],
          "label": "Select Playbook Route / Quick Pass"
        }
      ],
      "touch": "Tap or Drag Downfield to Throw, L/R/Spin/Dive & Thumb Steer to Juke",
      "summary": "Tap or drag downfield to aim passes, juke with A/D or touch buttons, Space to snap/spin/kick, and Shift for a Diving Surge."
    }
  },
  {
    "id": "neon-chess",
    "title": "Zen Chess Masters",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Tabletop chess masterclass in a serene Scandinavian studio. Challenge an adaptive Web-Worker AI, duel locally in 2-Player Desk-Mate, or solve 28 verified Mate-in-1 tactical puzzles with full USCF/FIDE rules.",
    "howToPlay": "Play full-rule chess against computer opponents, 2P Desk-Mate, or solve tactical puzzles. Controls: Click a piece (or use Arrow keys + Space/Enter) to highlight valid moves, then select the destination square. Press U to undo, F to flip the board, and R for rematch (press M twice during an active game to switch modes).",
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
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2026-12-08",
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
          "label": "Select Piece & Target Square"
        },
        {
          "keys": [
            "Arrows"
          ],
          "label": "Move Board Cursor"
        },
        {
          "keys": [
            "U",
            "F"
          ],
          "label": "Undo Move / Flip Board"
        }
      ],
      "touch": "Tap Piece to Select, Tap Destination to Move",
      "summary": "Click, tap, or navigate with Arrows + Space to view legal moves, castle, promote, and master AI or 2P Desk-Mate matches."
    }
  },
  {
    "id": "retro-blocks",
    "title": "Master Blocks",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Tabletop arcade block puzzle powered by authentic 7-bag SRS rotation. Drop, rotate, and hard-drop falling blocks to clear multiple lines and chain back-to-back quad clears.",
    "howToPlay": "Stack and clear falling geometric blocks with SRS 3-corner T-Spins. Controls: Move with Left/Right arrows or A/D, Soft Drop with Down/S, Hard Drop with Space, Rotate Clockwise with Up/W/X (or Z counter-clockwise), and Hold Piece with C or Shift. Pro Tip: Tuck T-pieces into overhangs for bonus T-Spin multipliers!",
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
    "updatedAt": "2026-12-08",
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
    "description": "Optical glass puzzle lab. Place mirrors, RGB splitters, filters, and wormhole portals across 8 chromatic circuit levels, then fire pure laser beams into matching optical receiver cores.",
    "howToPlay": "Align optics before firing! Select a Mirror, Prism, Splitter, or Portal from the bench tray and click, tap, or drag onto an open grid cell to place it. Click/drag an optical node (or press R) to rotate its angle, press Space or click Fire Laser to test the live beam path, and charge every receiver core to solve the stage.",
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
    "updatedAt": "2026-12-08",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Space",
        "R"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Place, Drag & Rotate Optical Nodes"
        },
        {
          "keys": [
            "R"
          ],
          "label": "Rotate Selected Mirror / Prism 45°"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Toggle / Fire Laser Emitter"
        }
      ],
      "touch": "Tap Part -> Tap Tile to Place, Drag / Spin Dial to Rotate",
      "summary": "Place mirrors, prisms, splitters, and portals via drag or tap-to-place, press R to rotate 45°, and Space to fire the laser."
    }
  },
  {
    "id": "cyber-rogue",
    "title": "Hex Phalanx",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Turn-based tactical hex-grid dungeon crawler. Command a bronze-armored warrior across axial sandstone hexagons, chaining spear thrusts, shield bashes, and heroic leaps past mythical beasts to defeat the Obsidian Overlord.",
    "howToPlay": "Navigate turn-based hex tactical dungeons down to Floor 10's Obsidian Overlord. Controls: Tap/click adjacent hex tiles (or use WASD/Arrows) to move or strike beasts with your bronze spear. Spend Energy pips on 1/Q Shield Bash, 2/E Spear Lunge, or 3/R Heroic Leap, and press Space to Wait Turn (+1 Energy). Pro Tip: Knock foes into volcanic lava hexes or defeat the Floor 10 Boss to unlock victory!",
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
    "updatedAt": "2026-12-08",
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
          "label": "Turn-Based Hex Movement"
        },
        {
          "keys": [
            "Space"
          ],
          "label": "Wait / Skip Turn (+1 Energy)"
        },
        {
          "keys": [
            "1",
            "2",
            "3"
          ],
          "label": "Shield Bash / Spear Lunge / Heroic Leap"
        }
      ],
      "touch": "Tap Adjacent Hex Tile to Move or Attack, Action Pills for Skills",
      "summary": "Move along axial hex tiles with WASD/Arrows or taps, strike mythical beasts, spend Energy on 1-3 phalanx skills, and press Space to wait."
    }
  },
  {
    "id": "glitch-dungeon",
    "title": "Trick Dungeon",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Deceptive retro dungeon trap platformer built on razor-sharp timing. Survive shifting floor spikes, collapsing stone bridges, fake exit doors, and hilarious surprise booby traps.",
    "howToPlay": "Reach the dungeon exit door alive across 15 cursed crypt chambers. Controls: Move with A/D or Left/Right Arrows, Jump with Space, W, or Up Arrow, and press R for instant quick retry. Watch for crumbling bridges, flipping gravity past x=250 in Room 6, and sneaky shy doors!",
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
    "orientation": "landscape",
    "aspectRatio": "16 / 10",
    "supportsVirtualPad": false,
    "kidSafe": true,
    "ageRating": "Everyone",
    "releaseDate": "2024-03-01",
    "updatedAt": "2026-12-08",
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
      "touch": "Docked Below-Stage Left / Right / Jump Buttons",
      "summary": "Move with A/D or Left/Right arrows, jump traps with Space/W/Up, and press R to retry."
    }
  },
  {
    "id": "grid-overload",
    "title": "Swarm Survivor",
    "category": "action",
    "creator": "NexoraPlay",
    "description": "Sunlit coral-reef bathysphere survival. Glide across sandy ocean floors past jellyfish, crabs, and Leviathan bosses, vacuum up pearlescent XP orbs, and evolve deep-sea weapons to withstand relentless swarms.",
    "howToPlay": "Survive ever-growing deep-sea swarms. Controls: Move with WASD, Arrow keys, or Touch drag virtual joystick. Firing is automatic as weapons track nearby enemies! Press 1/2/3 on Level-Up to evolve deep-sea gear or trigger Endless Overdrive.",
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
    "updatedAt": "2026-12-08",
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
          "label": "Steer Bathysphere (Auto-Fire Active)"
        },
        {
          "keys": [
            "1",
            "2",
            "3"
          ],
          "label": "Select Mutation / Evolution Upgrade"
        }
      ],
      "touch": "Drag Anywhere for Virtual Steering Joystick",
      "summary": "Steer with WASD, Arrows, or Touch Joystick. Weapons auto-fire and lock onto swarms."
    }
  },
  {
    "id": "synthwave-tennis",
    "title": "Grand Slam Tennis",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Sunlit clay stadium tennis court. Slice volleys, hit parabolic lobs, and time topspin winners in single-player or 2-Player local Desk-Mate matches.",
    "howToPlay": "Play fast-paced arcade tennis. Controls: Player 1 moves left/right with A/D (or Mouse/Touch drag), sets Topspin/Slice with W/S, and lobs with Q; in 2P Desk-Mate mode, Player 2 moves with Left/Right Arrows and spins with Up/Down Arrows. Press Space or Enter to serve or rematch.",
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
    "updatedAt": "2026-12-08",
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
    "description": "Cruise across 3 selectable sunset coastal circuits (Canyon Loops, Alpine Switchbacks, Harbor Chicane). Hold drifts with slip-angle car physics to recharge your Nitro meter and outrun rival rally cars.",
    "howToPlay": "Race rivals across winding coastal loops. Controls: Steer with Left/Right or A/D, Throttle with Up/W, Brake with Down/S, hold Space to kick the rear out into a slip-angle drift (charges Nitro!), and hold Shift to trigger Nitro Boost. Pro Tip: Hit apex turbo pads and chain wide drifts without clipping off-road gravel.",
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
    "updatedAt": "2026-12-08",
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
      "touch": "Steer Left / Right Buttons + Drift & Nitro Buttons",
      "summary": "Steer with WASD or Arrow Keys. Drift on curves with Space and Boost with Shift."
    }
  },
  {
    "id": "quantum-pinball",
    "title": "Grand Pinball",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Retro cobalt-enamel and brushed-brass arcade pinball cabinet with flipper impulse reflection, pop bumpers, ruby drop targets, A/B/C rollover lamps, and mechanical chime audio.",
    "howToPlay": "Launch the brass plunger and keep the steel ball soaring across bumper orbits! Controls: Hold Space, Down Arrow, or S (or drag down on the plunger lane) to pull back and launch the ball. Flip Left with A / Left Arrow / left-screen tap and Right with D / Right Arrow / right-screen tap. Nudge the table carefully with Shift or N (4 strikes triggers TILT!).",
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
    "updatedAt": "2026-12-08",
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
          "label": "Pull & Launch Plunger"
        },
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
        },
        {
          "keys": [
            "Shift",
            "N"
          ],
          "label": "Nudge Table (Max 3 Before Tilt)"
        }
      ],
      "touch": "Left / Right Screen Zones to Flip, Drag Plunger Lane to Launch",
      "summary": "Hold Space/S/Down to pull plunger, tap/press A/Left & D/Right to flip, and Shift/N to nudge."
    }
  },
  {
    "id": "stickman-rope",
    "title": "Grapple Wire",
    "category": "arcade",
    "creator": "NexoraPlay",
    "description": "Golden canyon twilight pendulum acrobatics. Fire braided tether wires onto cliff stone anchors, ride soaring thermal updrafts, chain multi-ring speed combos, avoid spinning saws, and unlock 10 hero cloaks.",
    "howToPlay": "Swing across golden canyon arches and perform aerial flips! Controls: Hold Click, Touch, Space, W, or Up Arrow to grapple the nearest cliff anchor ring and swing on tension physics; release to vault into ballistic flight. Hit golden Wind Rings in succession for combo speed multipliers and visit the Skin Wardrobe to equip unlocked cloaks.",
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
    "updatedAt": "2026-12-08",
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
          "label": "Hold to Grapple & Swing Canyon Pillars, Release to Launch"
        }
      ],
      "touch": "Touch & Hold to Grapple Anchor, Release to Soar & Flip",
      "summary": "Hold Click, Touch, or Space to latch onto glowing canyon anchors and swing; release at the arc peak to fly."
    }
  },
  {
    "id": "water-sort",
    "title": "Color Fluid Lab",
    "category": "puzzle",
    "creator": "NexoraPlay",
    "description": "Modern apothecary liquid sorting puzzle. Transfer vibrant watercolor inks between glass test tubes until every vial is filled with a single pure color solution.",
    "howToPlay": "Sort watercolor inks into matching vials across handcrafted levels (including Blindfold Mystery stages!). Controls: Click or tap a test tube (or use Left/Right Arrows + Space/Enter, or keys 1-9/0) to select and pour matching liquid segments. Press Z/U to Undo or R to reset the exact starting layout.",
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
    "updatedAt": "2026-12-08",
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
          "label": "Select Source Tube & Pour into Target Tube"
        },
        {
          "keys": [
            "Arrows",
            "1-9"
          ],
          "label": "Select Tube Cursor / Quick Slot"
        },
        {
          "keys": [
            "Z",
            "U",
            "R"
          ],
          "label": "Undo Move / Reset Exact Deal"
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
    "howToPlay": "Spell words by linking letter tiles that touch. Drag across neighbouring letters, or tap them one by one and tap the word strip to play it. Keyboard: arrow keys to move, Space to pick a letter, Enter to play the word. Play against a move limit or a 60-second clock; Shuffle costs one move.",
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
    "updatedAt": "2026-12-08",
    "languages": [
      "en"
    ],
    "slugAliases": [],
    "controls": {
      "keyboard": [
        "Mouse",
        "Arrows",
        "Space",
        "Enter"
      ],
      "keybindings": [
        {
          "keys": [
            "Mouse"
          ],
          "label": "Drag or Tap Adjacent Letter Tiles"
        },
        {
          "keys": [
            "Arrows",
            "Space",
            "Enter"
          ],
          "label": "Navigate Grid, Chain Letters & Submit Word"
        }
      ],
      "touch": "Drag or Tap Connected Letter Tiles, Tap Last Tile / Submit to Score",
      "summary": "Trace across letters to form words. Valid words dissolve, shifting the grid."
    }
  }
];

export function getCategoryDetails(id) {
  const cats = {
    'action': { title: 'Action & Adventure', description: 'Hold the wall, clear the swarm and outfight the hex grid. Short rounds that get harder every level.' },
    'racing': { title: 'Racing & Driving', description: 'Drift mountain passes and tight city corners. Every track has its own lines to learn.' },
    'puzzle': { title: 'Puzzle & Strategy', description: 'Chess, falling blocks, light beams, colour sorting and word grids. Think it through at your own pace.' },
    'arcade': { title: 'Classic Arcade', description: 'Pinball, tennis, football, rope swings and dungeon runs. Easy to start, hard to put down.' },
    '2-player': { title: '2 Player', description: 'Games you can play against a friend on the same screen, like chess and tennis.' },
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
