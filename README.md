# RED RIDING DOOM

A 1990s-inspired **2.5D Gothic Fairy-Tale First-Person Shooter** built in pure HTML5 Canvas, vanilla ES modules, and Web Audio—no frameworks, no build step.

**Play Live:** https://szabadkai.github.io/red-riding-doom/

## Features
- **True 2.5D Multi-Elevation Raycaster (`640×400`)**: Per-tile variable floor heights (stairs, raised overlooks, sunken pits, and **deep multi-meter subterranean basements down to `-1.92m` with underground ceilings below ground level**), **weird bioluminescent root-cavern tunnels**, flooded black-water cisterns, **0.64m crouch-crawl drainage ducts**, **real-time moving stone lifts**, **DOOM vertical-rising iron gates**, **Wolfenstein 3D sliding/lowering secret pushwalls**, variable ceiling heights (cozy cabins to soaring vaulted cathedrals), **dynamic DOOM sector lighting specials** (flickering torches, pulsing shrines, crypt strobes, crimson ambush alarms), 3D mouse pitch look, DOOM momentum + strafe-running + corner-bevel wall sliding, jumping, crouching behind low stone parapets, classic **1993 DOOM column screen-melt wipes**, and pixel-accurate `pixelOccZ` depth sorting.
- **Old-School 32×32 Retro VGA Aesthetic**: Chunky `32×32` Bayer-quantized textures, **5 biome-specific `320×64` dithered skyboxes** (Darkwood Blood Moon storm, Emerald-Violet Witch's Mire, **Frozen Spire Aurora Borealis**, **Cloud Keep Golden Storm**, and **Molten Blood-Eclipse Inferno**) with forked pixel lightning, real-time 4×4 Bayer VGA lighting dithering, animated portals & flickering windows, reflective wet puddles / slick glacier ice / polished sky-marble, falling rain/blizzard snow & rising volcanic embers, pixel-snapped 3D wall bullet holes & arterial blood splatters, bouncing 3D gore gibs, and 3D volumetric god-rays.
- **Complete 5-Episode Saga (All 45 Campaign Chapters + Endless Horde Arena)**:
  - **Episode 1: Grimm Woods (`E1M1–E1M9`)** — Woods, Mill, Chapel, Ruins, Crypts, Asylum, Citadel, Estate, and Grandma's Manor (2-phase **Big Bad Wolf** boss).
  - **Episode 2: The Witch's Mire (`E2M1–E2M9`)** — Cauldron Bog, Gingerbread Row, Shattered Mirror Hall, Crushing Millworks, Toadstool Fen, Bone Pantry, Sugar-Glass Cathedral, Oven Gauntlet, and Baba Yaga's Oven (2-phase **Candy Witch** boss).
  - **Episode 3: The Frozen Spire (`E3M1–E3M9`)** — Glacier Approach, Frostkeep Outpost, Abyssal Crevasse (`-1.68m` deep ice-root tunnel + crouch-crawl!), Hall of Rime Mirrors, Permafrost Crypts, Avalanche Ridge, Borealis Cathedral, Blizzard Gauntlet, and the Snow Queen's Throne (slick glacier ice traction physics + 2-phase **Snow Queen** boss).
  - **Episode 4: The Cloud Keep (`E4M1–E4M9`)** — Beanstalk Landing, Skybridge Span, Hall of Golden Echoes, Thunderlift Spire, Wind-Cistern Crypts (`-1.80m` deep cloud-cistern + crouch-crawl!), Harpy Spire, Stormbastion Basilica, Titan Gate, and the Sky Giant's Throne (2-phase **Sky Giant** boss).
  - **Episode 5: Ashen Hell (`E5M1–E5M9`)** — Brimstone Shores, Magma Keep, Abyssal Undercrypt (`-1.92m` lava-root undercrypt + crouch-crawl!), Iron Forge, Blood River, Soul Furnace, Obsidian Citadel, Hellgate Crucible, and Throne of the Ashen King (2-phase **Ashen King** final boss).
- **4-Tier Behavioral Difficulty System (`Storybook` / `Grimm Woods` / `Blood Moon` / `NIGHTMARE!`)**: Scales far beyond HP/damage — tunes projectile velocity, fire rates, predictive aim-leading, stagger pain chance, squad alert radius, heal & ammo scarcity, Blood Moon (`+1`) & Nightmare (`+2`) ambush elite reinforcements, and **classic 1993 DOOM Nightmare corpse resurrection** after 42 seconds!
- **Full Persistence (`Continue Campaign` + `F5`/`F9` Quick-Save/Load)**: Automatically saves your campaign checkpoint (stage, difficulty, weapons, ammo, Hexen artifact belt, permanent secret relics & score) for 1-click `CONTINUE CAMPAIGN` from the Title Screen, remembers per-chapter medals (Rank, fastest time, Par `★`, highest difficulty, Arena wave) and player settings, plus full mid-level **`F5` Quick-Save / `F9` Quick-Load** preserving exact coordinates, live enemies, doors, switches, pushwalls, keys, barrels & fog-of-war!
- **Hexen Tactical Artifact Belt & Heretic Tome of Power**: Carry and cycle 5 dark-fantasy artifacts (`[` / `]` to cycle, `Z` / `Enter` to use, `H` quick-heal): **Quartz Picnic Flask** (`+35 HP`), **Silver Repulsion Bell** (360° shockwave blasting monsters into walls/acid/crushers & reflecting all projectiles at 2.6×!), **Brimstone Flechette** (lobbed toxic-ember gas bomb), **Ironbark Warding Boots** (28s Acid & Lava immunity + 25% damage ward), and **Tome of the Blood Moon** (14s supercharged arcane alt-modes for **ALL 8 weapons**!).
- **DOOM × Wolfenstein 3D Combat & Exploration Systems**: Vision-cone patrolling monsters with **3× Stealth Hatchet Backstabs**, smart corner pursuit & unlocked door opening, **18 handcrafted DOOM key-pickup ambush traps**, **Soul Sphere Overcharge (200% HP)** & **Berserk Blood Elixir (4× melee)**, **42 Wolf3D Royal Treasures & Arcade Score**, **37 destructible Hexen Crypt Urns**, **Par Times** with animated **ticking intermission tally**, and **DOOM elevation-contour Automap** with switch-to-gate wiring!
- **Interactive Dungeon Mechanics**: Bubbling toxic acid bogs, molten oven lava channels, glowing teleport rune pads with classic DOOM telefragging, shootable/push wall lever switches unlocking iron barricade gates, and real-time oscillating spiked iron crushing ceilings.
- **8-Weapon Zero-Overlap Arsenal (`1–8`)**:
  - `[1]` **Woodsman's Hatchet** — Heavy wide-arc cleave (`48 dmg`), `+8` Fury/hit, `+4 HP` melee kill bloodlust, `2.5×` Projectile Parry, Barrel Bowling, `3×` Stealth Backstab, `4×` Berserk.
  - `[2]` **Silver Flintlock** — Precision `1.75×` skull-crit marksman pistol with **Silver Armor-Pierce** (punches straight through Cinder Knight shields, helms & Golem armor!).
  - `[3]` **Huntsman's Shotgun** — Punchy `112 dmg` close-quarters buckshot burst with range falloff.
  - `[4]` **Crimson Crossbow** — **100% Silent** stealth stake-bow that pierces through entire corridors (`IMPALED!`).
  - `[5]` **Sunfire Lantern** — Fast corridor-safe incendiary orb (**zero self-damage**), ignites enemies (`35` burn DoT, `1.5×` vs. Frost Wraiths!), doubles as warm handheld torchlight.
  - `[6]` **Silver Crank-Gun** — Spin-up rotary hitscan suppression machine.
  - `[7]` **Brimstone Mortar** — 3-bounce indirect-fire siege artillery (`135 dmg`, huge knockback, `1.4×` vs. armored Golems!).
  - `[8]` **Blood Moon Grimoire** — BFG-style chain-lightning room clearer!
- **15-Monster Bestiary & 5 Two-Phase Episode Bosses**: Bramble Wolf, Hollow Huntsman, Briar Imp, Briar Reaper, Werewolf Brute, **Briar Witch**, **Gingerbread Bone Golem**, **Frost Wraith**, **Shadow Stalker**, **Cinder Knight**, plus **The Big Bad Wolf**, **The Candy Witch**, **The Snow Queen**, **The Sky Giant**, and **The Ashen King**.
- **Dark-Humor Voice Pack (63 Baked ElevenLabs Clips!)**: 63 gallows-humor fairy-tale quips with shuffle-bag non-repetition & anti-spam pacing, live captions, animated talking portrait, tactical **Taunt / Provoke (`T`)** key, and automatic music ducking.
- **Punchy Studio Web Audio Soundtrack (14 Tracks!) & 3D Spatial SFX**: Master DynamicsCompressor, stereo cathedral convolution reverb, 14 tube-overdriven gothic metal, glacial synth-metal, storm citadel & hell-furnace tracks, ice footsteps, blizzard/hell ambients, bespoke boss growls, and 3D stereo-panned effects.

## Controls
| Input | Action |
| --- | --- |
| `W A S D` / Arrows | Always-Run Move / Strafe (hold `Alt` to slow-walk) |
| `Mouse` (or `U`/`J`, `PageUp`/`PageDown`, `Home`) | 3D Look (Yaw + Pitch) |
| `Left-Click` / `F` | Fire Weapon |
| `Right-Click` / `V` | Quick-Parry (`2.5×` reflect) / Barrel Launch / Fast Shove |
| `Z` / `Enter` | Use Selected Hexen Artifact (Repulsion Bell, Flechette, Tome, Boots, Flask) |
| `[` / `]` | Cycle Hexen Artifact Belt |
| `H` | Quick-Drink Quartz Picnic Flask (`+35 HP`) |
| `Q` / `Middle-Click` | Unleash Bloodlust Overdrive (Life Siphon + Rapid Fire + Free Ammo + Speed) |
| `T` | Tactical Taunt — Lures foes, **Provokes** (`+25%` dmg & breaks Knight shields), `+12` Fury |
| `Space` | Jump |
| `Shift` / `X` | Crimson Cloak Dash (instantly shatters Frost Chill!) |
| `C` / `Left Ctrl` | Crouch behind low cover / silent stealth approach |
| `E` | Open Doors / Push Secret Walls / Flip Switches / Exit |
| `1–8` / Scroll | Switch Weapons (Hatchet → Blood Moon Grimoire) |
| `Tab` / `R` | Automap / Corner Radar |
| `F5` / `F9` | Mid-Level Quick-Save / Quick-Load |
| `Esc` / `P` | Pause (Save/Load, Sensitivity, Arsenal Guide, VGA Dither, CRT & Music toggles) |

## Run Locally
```bash
python3 -m http.server 8765
# Open http://localhost:8765/
```

## Bake ElevenLabs Voice Clips (Optional)
All 63 Red Riding Hood lines are defined in `src/game/voiceLines.js` and pre-baked in `assets/voices/`. To regenerate with another ElevenLabs voice:
```bash
ELEVENLABS_API_KEY="your_key" node scripts/generate_voices.mjs
```
The game automatically detects `assets/voices/manifest.json` and switches from Web Speech fallback to your ElevenLabs MP3 voice clips with zero code changes.
