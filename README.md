# RED RIDING DOOM

A 1990s-inspired **2.5D Gothic Fairy-Tale First-Person Shooter** built in pure HTML5 Canvas, vanilla ES modules, and Web Audio—no frameworks, no build step.

**Play Live:** https://szabadkai.github.io/red-riding-doom/

## Features
- **True 2.5D Multi-Elevation Raycaster (`640×400`)**: Per-tile variable floor heights (stairs, raised overlooks, sunken pits), **real-time moving stone lifts**, **DOOM vertical-rising iron gates**, **Wolfenstein 3D sliding/lowering secret pushwalls**, variable ceiling heights (cozy cabins to soaring vaulted cathedrals), **dynamic DOOM sector lighting specials** (flickering torches, pulsing shrines, crypt strobes, crimson ambush alarms), 3D mouse pitch look, DOOM momentum + strafe-running + corner-bevel wall sliding, jumping, crouching behind low stone parapets, classic **1993 DOOM column screen-melt wipes**, and pixel-accurate `pixelOccZ` depth sorting.
- **Old-School 32×32 Retro VGA Aesthetic**: Chunky `32×32` Bayer-quantized textures, biome-specific `320×64` dithered skyboxes (Darkwood Blood Moon storm + **Episode 2 Emerald-Violet Witch's Mire Moon**) with forked pixel lightning, real-time 4×4 Bayer VGA lighting dithering, animated portals & flickering windows, wet puddle reflections, pixel-snapped 3D wall bullet holes & arterial blood splatters, bouncing 3D gore gibs, and 3D volumetric god-rays.
- **5-Episode Saga Architecture (EP1 & EP2 Live — 18 Campaign Chapters + Horde Arena)**:
  - **Episode 1: Grimm Woods (`E1M1–E1M9`)** — Woods, Mill, Chapel, Ruins, Crypts, Asylum, Citadel, Estate, and Grandma's Manor (2-phase Big Bad Wolf boss).
  - **Episode 2: The Witch's Mire (`E2M1–E2M9`)** — Cauldron Bog, Gingerbread Row, Shattered Mirror Hall, Crushing Millworks, Toadstool Fen, Bone Pantry, Sugar-Glass Cathedral, Oven Gauntlet, and Baba Yaga's Oven (2-phase Candy Witch boss).
  - **Episodes 3–5 (`Frozen Spire`, `Cloud Keep`, `Ashen Hell`)** — Biome texture packs pre-baked & episode tabs queued for the next rollout!
- **Hexen Tactical Artifact Belt & Heretic Tome of Power**: Carry and cycle 5 dark-fantasy artifacts (`[` / `]` to cycle, `Z` / `Enter` to use, `H` quick-heal): **Quartz Picnic Flask** (`+35 HP`), **Silver Repulsion Bell** (360° shockwave blasting monsters into walls/acid/crushers & reflecting all projectiles at 2.6×!), **Brimstone Flechette** (lobbed toxic-ember gas bomb), **Ironbark Warding Boots** (28s Acid & Lava immunity + 25% damage ward), and **Tome of the Blood Moon** (14s supercharged arcane alt-modes for **ALL 8 weapons**!).
- **DOOM × Wolfenstein 3D Combat & Exploration Systems**: Vision-cone patrolling monsters with **3× Stealth Hatchet Backstabs**, smart corner pursuit & unlocked door opening, **18 handcrafted DOOM key-pickup ambush traps**, **Soul Sphere Overcharge (200% HP)** & **Berserk Blood Elixir (4× melee)**, **42 Wolf3D Royal Treasures & Arcade Score**, **37 destructible Hexen Crypt Urns**, **Par Times** with animated **ticking intermission tally**, and **DOOM elevation-contour Automap** with switch-to-gate wiring!
- **Interactive Dungeon Mechanics**: Bubbling toxic acid bogs, molten oven lava channels, glowing teleport rune pads with classic DOOM telefragging, shootable/push wall lever switches unlocking iron barricade gates, and real-time oscillating spiked iron crushing ceilings.
- **8-Weapon Arsenal (`1–8`)**: Woodsman's Hatchet (with Quick-Melee, **2.5× Projectile Parry**, and **Barrel-Bowling Launch**), Silver Flintlock (`2.0×` Headshot bonus), Huntsman's Double-Barrel Shotgun, Piercing Crimson Crossbow (`IMPALED!`), Sunfire Lantern (lingering fire pools), **Silver Rotary Crank-Gun (`[6]`)**, **Bouncing Alchemical Brimstone Mortar (`[7]`)**, and **Blood Moon Grimoire BFG (`[8]` chain-lightning superweapon)**!
- **12-Monster Bestiary & 2-Phase Bosses**: Bramble Wolf, Hollow Huntsman, Briar Imp, Briar Reaper, Werewolf Brute, **Briar Witch** (shadow-blinking & splitting hexes), **Gingerbread Bone Golem** (heavy armored juggernaut), **Frost Wraith** (ice banshee), **Shadow Stalker** (leaping briar-arachnid), **Cinder Knight** (frontal shield defender), **The Big Bad Wolf**, and **The Candy Witch (Baba Yaga)**.
- **Dark-Humor Voice Pack (63 Baked ElevenLabs Clips!)**: 63 gallows-humor fairy-tale quips with shuffle-bag non-repetition & anti-spam pacing, live captions, animated talking portrait, dedicated **Taunt (`T`)** key, and automatic music ducking.
- **Punchy Studio Web Audio Soundtrack & 3D Spatial SFX**: Master DynamicsCompressor, stereo cathedral convolution reverb, tube-overdriven Drop-D gothic metal soundtrack, formant-filtered beast roars, and 3D stereo-panned effects.

## Controls
| Input | Action |
| --- | --- |
| `W A S D` / Arrows | Move / Strafe |
| `Mouse` (or `U`/`J`, `PageUp`/`PageDown`, `Home`) | 3D Look (Yaw + Pitch) |
| `Left-Click` / `F` | Fire Weapon |
| `Right-Click` / `V` | Quick-Melee Hatchet Chop / 2.5× Parry / 3× Stealth Backstab / Launch Barrels |
| `Z` / `Enter` | Use Selected Hexen Artifact (Repulsion Bell, Flechette, Tome, Boots, Flask) |
| `[` / `]` | Cycle Hexen Artifact Belt |
| `H` | Quick-Drink Quartz Picnic Flask (`+35 HP`) |
| `Q` / `Middle-Click` | Unleash Blood Moon Overdrive (when Fury is full) |
| `T` | Duke-Style Taunt (+8 Fury when monsters hear you) |
| `Space` | Jump |
| `Shift` / `X` | Crimson Cloak Dash (hold `Shift` to Sprint) |
| `C` / `Left Ctrl` | Crouch behind low cover |
| `E` | Open Doors / Push Secret Walls / Exit |
| `1–8` / Scroll | Switch Weapons (Hatchet → Blood Moon Grimoire) |
| `Tab` / `R` | Automap / Corner Radar |
| `Esc` / `P` | Pause (Sensitivity, VGA Dither, CRT & Music toggles) |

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
