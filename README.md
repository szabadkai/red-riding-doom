# RED RIDING DOOM

A 1990s-inspired **2.5D Gothic Fairy-Tale First-Person Shooter** built in pure HTML5 Canvas, vanilla ES modules, and Web Audio—no frameworks, no build step.

**Play Live:** https://szabadkai.github.io/red-riding-doom/

## Features
- **True 2.5D Multi-Elevation Raycaster (`640×400`)**: Per-tile variable floor heights (stairs, raised overlooks, sunken pits), **real-time moving stone lifts**, variable ceiling heights (cozy cabins to soaring vaulted cathedrals), 3D mouse pitch look, jumping, crouching behind low stone parapets, classic **1993 DOOM column screen-melt wipes**, and pixel-accurate `pixelOccZ` depth sorting.
- **Old-School 32×32 Retro VGA Aesthetic**: Chunky `32×32` Bayer-quantized textures, `320×64` dithered Blood Moon storm skybox with forked pixel lightning, real-time 4×4 Bayer VGA lighting dithering, animated portals & flickering windows, wet puddle reflections, pixel-snapped 3D wall bullet holes & arterial blood splatters, bouncing 3D gore gibs, and 3D volumetric god-rays.
- **9-Chapter Episode (`E1M1–E1M9`) + Endless Blood Moon Horde Arena**: *E1M1: The Whispering Woods*, *E1M2: The Huntsman's Mill*, *E1M3: The Tollbridge Chapel*, *E1M4: Ruins of the Blood Moon*, *E1M5: Catacombs of the Briar*, *E1M6: The Abandoned Orphanage*, *E1M7: The Briarwatch Fortress*, *E1M8: The Moonlit Estate*, and *E1M9: Grandma's Manor* (2-phase Big Bad Wolf boss & bespoke painted Grandma NPC)—plus a multi-tiered **Horde Arena** with rising altar lift, escalating waves, weapon drops, and persistent best-wave & `S/A/B/C` stage ranks.
- **100% Bespoke Painted VGA Sprites**: Hand-shaded 1994 Heretic/Hexen-style dark-fantasy sprites for every monster, weapon, pickup (medkit basket, heart apple, silver cloak armor, buckshot ammo crate, bolt quiver, ember flask, ornate brass/silver/ruby keys, floor weapons), explosive pitch barrel, forest mushrooms, and Grandma NPC.
- **5 Weapons + Combat Systems**: Woodsman's Hatchet (with Quick-Melee, **2.5× Projectile Parry**, and **Barrel-Bowling Launch**!), Silver Flintlock (`2.0×` Headshot marksman bonus), Huntsman's Double-Barrel Shotgun, Piercing Crimson Crossbow (`IMPALED!`), and Sunfire Lantern (lingering fire pools)—plus **Blood Moon Overdrive (`Q`)**, Cloak Dash, killstreak combos with HP siphon, and classic DOOM monster infighting.
- **Dark-Humor Voice Pack (63 Baked ElevenLabs Clips!)**: 63 gallows-humor fairy-tale quips with shuffle-bag non-repetition & anti-spam pacing, live captions, animated talking portrait, dedicated **Taunt (`T`)** key, and automatic music ducking.
- **Punchy Studio Web Audio Soundtrack & 3D Spatial SFX**: Master DynamicsCompressor, stereo cathedral convolution reverb, tube-overdriven Drop-D gothic metal soundtrack, formant-filtered beast roars, and 3D stereo-panned effects.

## Controls
| Input | Action |
| --- | --- |
| `W A S D` / Arrows | Move / Strafe |
| `Mouse` (or `U`/`J`, `PageUp`/`PageDown`, `Home`) | 3D Look (Yaw + Pitch) |
| `Left-Click` / `F` | Fire Weapon |
| `Right-Click` / `V` | Quick-Melee Hatchet Chop / Parry / Launch Barrels |
| `Q` / `Middle-Click` | Unleash Blood Moon Overdrive (when Fury is full) |
| `T` | Duke-Style Taunt (+8 Fury when monsters hear you) |
| `Space` | Jump |
| `Shift` / `X` | Crimson Cloak Dash (hold `Shift` to Sprint) |
| `C` / `Left Ctrl` | Crouch behind low cover |
| `E` | Open Doors / Push Secret Walls / Exit |
| `1–5` / Scroll | Switch Weapons |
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
