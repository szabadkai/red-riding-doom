// EPISODE 2: THE WITCH'S MIRE (E2M1–E2M9 — 9 Handcrafted Dark Fairy-Tale Chapters!)
// Introduces: Toxic Acid Bogs (floor: 4), Molten Oven Lava (floor: 5), Glowing Teleport Rune Pads (floor: 9),
// Shootable/Push Lever Switches ($) unlocking Switch Gates (=), Real-Time Iron Crusher Traps (crushers),
// New Arsenal (Crank-Gun 'n', Brimstone Mortar 'l', Blood Moon Grimoire 'x'),
// New Bestiary (Briar Witch 'z', Gingerbread Golem 'E', Frost Wraith 'F', Shadow Stalker 'd', Cinder Knight 'N'),
// and Episode 2 Final Boss: THE CANDY WITCH / BABA YAGA ('Q')!

export const EP2_RAW_LEVELS = [
  // ==========================================================================
  // E2M1: THE CAULDRON BOG (24x19 — Acid Marsh, Switch Gate & Silver Crank-Gun!)
  // ==========================================================================
  {
    id: 'E2M1',
    episode: 2,
    shortName: 'BOG',
    name: 'E2M1: THE CAULDRON BOG',
    story: 'You skipped across the bubbling cauldron bog and gunned down the swamp coven. Ahead smoke curls from Gingerbread Row.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e2m1',
    floorTex: 'forest',
    ceilTex: 'wood',
    ambient: [0.46, 0.56, 0.48],
    fog: [10, 18, 12],
    fogDist: 14.5,
    startAngle: 0,
    parTime: 115,
    secretName: 'BOG-RUNNER\'S DRY FLANK & WARD BOOTS!',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'brass',
        message: 'THE CAULDRON BOG BUBBLES — SWAMP COVEN PINCER!',
        spawns: [{ type: 'stalker', x: 16.5, y: 4.5 }, { type: 'witch', x: 18.5, y: 5.5 }, { type: 'wraith', x: 15.5, y: 2.5 }],
      },
    ],
    zones: [
      // Base bubbling toxic acid marsh (-0.22m, open storm sky!)
      { x0: 1, y0: 1, x1: 22, y1: 17, floor: 4, ceil: 0, floorH: -0.22, ceilH: 0 },
      // West Spawn Causeway & Dry Stepping Stones (0.0m)
      { x0: 1, y0: 6, x1: 6, y1: 12, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 7, y0: 8, x1: 16, y1: 10, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 10, y0: 4, x1: 12, y1: 14, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      // NW Raised Witch Hut (+0.22m, cozy 1.78m rafters, Crank-Gun inside!)
      { x0: 1, y0: 1, x1: 8, y1: 5, floor: 2, ceil: 1, floorH: 0.22, ceilH: 1.78, lightSpecial: 'flicker' },
      { x0: 4, y0: 5, x1: 5, y1: 6, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      // SW Dry Bog Isle (+0.22m, Switch Alcove!)
      { x0: 1, y0: 13, x1: 7, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 3, y0: 12, x1: 5, y1: 13, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // NE Brass Shrine Platform (+0.22m, 2.20m vaulted swamp-stone roof)
      { x0: 14, y0: 1, x1: 22, y1: 7, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.20, lightSpecial: 'pulse' },
      { x0: 13, y0: 4, x1: 14, y1: 7, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // SE Switch-Locked Swamp Exit Sanctum (+0.22m -> +0.44m Exit Altar)
      { x0: 16, y0: 8, x1: 22, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 19, y0: 13, x1: 22, y1: 16, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
    ],
    lifts: [
      { x0: 10, y0: 8, x1: 12, y1: 10, lowH: 0.0, highH: 0.34, speed: 0.32, autoCycle: true, dwell: 3.0 },
    ],
    rows: [
      '########################',
      '#HHHHHHH#....#PPPPPPPPP#',
      '#H.n.q.H#..t.#P.b..t..P#',
      '#H..z..H#....#P..d..z.P#',
      '#H.m.p.H#....D......F.P#',
      '#HHHDHHH#....#P.q..m.VP#',
      '#...t...#....#PPP?PPPPP#',
      '#..u..8.#..t.DDY6.8e..P#',
      '#..@....#....#PPPPPPPPP#',
      '#..p..6..^o.^...=..t..P#',
      '#..j............P.d.z.P#',
      '#.......#....#..P.....P#',
      '#..t....#..u.#..P.m.p.P#',
      '#P.....P#....#..PP1PPPP#',
      '#P.d.z.P#....#..P..tF7P#',
      '#P..N..$#....#..P..v.XP#',
      '#PDPPPPP#....#..P.a.q.P#',
      '#Pk.a5pP#....#..PPPPPPP#',
      '########################',
    ],
  },

  // ==========================================================================
  // E2M2: GINGERBREAD ROW (26x21 — Candy-Bone Village, Teleporter & Golems!)
  // ==========================================================================
  {
    id: 'E2M2',
    episode: 2,
    shortName: 'VILLAGE',
    name: 'E2M2: GINGERBREAD ROW',
    story: 'You crumbled the Gingerbread Golems and crossed the witch village. Ahead shimmers the Shattered Mirror Hall.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e2m1',
    floorTex: 'cobble',
    ceilTex: 'wood',
    ambient: [0.50, 0.46, 0.56],
    fog: [16, 12, 18],
    fogDist: 15.0,
    startAngle: 0,
    parTime: 130,
    secretName: 'WITCH-HUNTER\'S SILVER BANDOLIER (+50% MAX AMMO!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'silver',
        message: 'THE OVEN HOUSE ROARS — GOLEM & COVEN REINFORCEMENTS WARP IN!',
        spawns: [{ type: 'golem', x: 18.5, y: 5.5 }, { type: 'stalker', x: 21.5, y: 4.5 }, { type: 'wraith', x: 20.5, y: 2.5 }],
      },
    ],
    zones: [
      // Base cobblestone village street (0.0m)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // Central Sunken Toxic Sugar-Canal (-0.22m, acid!) with timber bridges (0.0m)
      { x0: 10, y0: 1, x1: 14, y1: 19, floor: 4, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 10, y0: 9, x1: 14, y1: 11, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      // NW Gingerbread Bakery (+0.22m -> +0.44m loft, 2.25m ceiling)
      { x0: 1, y0: 1, x1: 9, y1: 7, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.25, lightSpecial: 'flicker' },
      { x0: 1, y0: 1, x1: 5, y1: 4, floor: 2, ceil: 1, floorH: 0.44, ceilH: 2.25 },
      // SW Witch Butcher Shop (+0.22m, 1.80m timber rafters)
      { x0: 1, y0: 13, x1: 9, y1: 19, floor: 2, ceil: 1, floorH: 0.22, ceilH: 1.80, lightSpecial: 'dark' },
      // NE Oven House (+0.22m, 2.20m vaulted stone)
      { x0: 15, y0: 1, x1: 24, y1: 8, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.20, lightSpecial: 'pulse' },
      // SE Raised Confectionery Keep (+0.22m -> +0.46m Exit!)
      { x0: 15, y0: 12, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.30 },
      { x0: 20, y0: 15, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.30 },
      // Teleport Rune Pad A (Bakery Loft) & Pad B (NE Oven House Courtyard!)
      { x0: 2, y0: 2, x1: 2, y1: 2, floor: 9, ceil: 1, floorH: 0.44, ceilH: 2.25 },
      { x0: 17, y0: 3, x1: 17, y1: 3, floor: 9, ceil: 2, floorH: 0.22, ceilH: 2.20 },
      // WITCH'S SUNKEN ROOT-SEWER TUNNELS (-0.24m plunging to -1.68m beneath Gingerbread Row!)
      { x0: 1, y0: 20, x1: 24, y1: 25, floor: 10, ceil: 2, floorH: -1.68, ceilH: -0.24, lightSpecial: 'dark' },
      { x0: 8, y0: 17, x1: 8, y1: 17, floor: 3, ceil: 2, floorH: 0.00, ceilH: 1.48 },
      { x0: 8, y0: 18, x1: 8, y1: 18, floor: 3, ceil: 2, floorH: -0.24, ceilH: 1.24 },
      { x0: 8, y0: 19, x1: 8, y1: 19, floor: 3, ceil: 2, floorH: -0.48, ceilH: 1.00 },
      { x0: 8, y0: 20, x1: 8, y1: 20, floor: 3, ceil: 2, floorH: -0.72, ceilH: 0.76 },
      { x0: 9, y0: 20, x1: 9, y1: 20, floor: 3, ceil: 2, floorH: -0.96, ceilH: 0.52 },
      { x0: 9, y0: 21, x1: 9, y1: 21, floor: 3, ceil: 2, floorH: -1.20, ceilH: 0.28 },
      { x0: 10, y0: 21, x1: 10, y1: 21, floor: 3, ceil: 2, floorH: -1.44, ceilH: 0.04 },
      // Weird 0.64m Crouch-Crawl Fungal Drain Pipe into Sunken Tome Vault!
      { x0: 4, y0: 23, x1: 4, y1: 23, floor: 3, ceil: 2, floorH: -1.68, ceilH: -1.04, lightSpecial: 'dark' },
      { x0: 2, y0: 21, x1: 5, y1: 22, floor: 10, ceil: 2, floorH: -1.68, ceilH: -0.24, lightSpecial: 'pulse' },
      { x0: 19, y0: 21, x1: 23, y1: 25, floor: 10, ceil: 2, floorH: -1.68, ceilH: -0.20, lightSpecial: 'pulse' },
    ],
    lifts: [
      { x0: 6, y0: 3, x1: 7, y1: 4, lowH: 0.22, highH: 0.44, speed: 0.36, autoCycle: true, dwell: 3.0 },
    ],
    teleporters: [
      { x: 2, y: 2, destX: 17.5, destY: 3.5, destAngle: 0 },
      { x: 17, y: 3, destX: 3.5, destY: 2.5, destAngle: 0 },
    ],
    rows: [
      '##########################',
      '#HHWHHHHHH#....#PPOPPPPPP#',
      '#H..q.z..H#....#P.t..y..P#',
      '#H.m.F...H#..t.#P....E..P#',
      '#H.....d.H#....#P..N..z.P#',
      '#H.p..n..H#....#P.m..q.VP#',
      '#H...Vt..H#....#PPPDPPPPP#',
      '#HHHHDDHHH#....#P.k.e.p.P#',
      '#..t....8.#....#PP1PPPPPP#',
      '#.@..p............d..t...#',
      '#..j.....^^o.^^......z...#',
      '#..a..7..............h...#',
      '#HHWHDHHHH#....#PPPP2PPPP#',
      '#H.t..d..H#....#P..t..6.P#',
      '#H.b..E..H#..t.#P.z..E..P#',
      '#H....Fp.H#....#P.......P#',
      '#H.m..q..H#....#P.m..N..P#',
      '#HH?HHHH.H#....#P.q..tFXP#',
      '#H.&Y.HH.H#....#P..V....P#',
      '#HHHHHHHDH#....#PPPPPPPPP#',
      '#KKKKKKK.._______________#',
      '#_9.5._KK....t.u.._..u.._#',
      '#_.u.._K__..I..d.._..z.._#',
      '#___.___....o..u.......V_#',
      '#_t......__...N...___..k_#',
      '#________...u.7.e....td._#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E2M3: THE SHATTERED MIRROR HALL (26x21 — 3 Teleporters, 2 Switches & Mortar!)
  // ==========================================================================
  {
    id: 'E2M3',
    episode: 2,
    shortName: 'MIRRORS',
    name: 'E2M3: THE SHATTERED MIRROR HALL',
    story: 'You warped through every cursed mirror and blew the vault doors off their hinges. Ahead grind the chains of the Crushing Millworks.',
    outdoor: false,
    hasLightning: false,
    musicMode: 'e2m2',
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.46, 0.44, 0.64],
    fog: [14, 9, 24],
    fogDist: 14.5,
    startAngle: 0,
    parTime: 140,
    secretName: 'HIDDEN SANCTUM MIRROR WARP!',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'silver',
        message: 'THE MIRRORS SHATTER — FROST WRAITHS & KNIGHTS POUR THROUGH!',
        spawns: [{ type: 'wraith', x: 12.5, y: 8.5 }, { type: 'witch', x: 15.5, y: 11.5 }, { type: 'knight', x: 12.5, y: 11.5 }],
      },
    ],
    zones: [
      // Base vaulted hall (0.0m, 2.25m stone vault)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.25 },
      // Central Soaring Mirror Rotunda (+0.0m, 2.65m cathedral ceiling!)
      { x0: 8, y0: 6, x1: 17, y1: 14, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.65, lightSpecial: 'pulse' },
      // Acid Moat Ring around Central Island (-0.22m, acid!) with North/South/West/East Bridges (0.0m)
      { x0: 9, y0: 7, x1: 16, y1: 13, floor: 4, ceil: 2, floorH: -0.22, ceilH: 2.65 },
      { x0: 11, y0: 9, x1: 14, y1: 11, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.65 },
      { x0: 8, y0: 10, x1: 17, y1: 10, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.65 },
      { x0: 12, y0: 6, x1: 13, y1: 14, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.65 },
      // NW Frost-Mirror Sanctum (+0.22m, 2.10m, glacier ice accents!)
      { x0: 1, y0: 1, x1: 7, y1: 6, floor: 6, ceil: 2, floorH: 0.22, ceilH: 2.10, lightSpecial: 'pulse' },
      // NE Switch-Locked Mortar Chamber (+0.24m, 2.25m)
      { x0: 18, y0: 1, x1: 24, y1: 6, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.25 },
      // SW Witch Cloister (+0.22m, 2.00m)
      { x0: 1, y0: 14, x1: 7, y1: 19, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.00, lightSpecial: 'flicker' },
      // SE Exit Mirror Vault (+0.24m -> +0.46m)
      { x0: 18, y0: 14, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.35 },
      // 2 Paired Glowing Teleport Rune Pads!
      { x0: 3, y0: 3, x1: 3, y1: 3, floor: 9, ceil: 2, floorH: 0.22, ceilH: 2.10 },
      { x0: 21, y0: 3, x1: 21, y1: 3, floor: 9, ceil: 2, floorH: 0.24, ceilH: 2.25 },
      { x0: 3, y0: 17, x1: 3, y1: 17, floor: 9, ceil: 1, floorH: 0.22, ceilH: 2.00 },
      { x0: 12, y0: 10, x1: 12, y1: 10, floor: 9, ceil: 2, floorH: 0.0, ceilH: 2.65 },
      // Secret Mirror Chamber Warp Pad (flanks straight into the south nave!)
      { x0: 2, y0: 12, x1: 2, y1: 12, floor: 9, ceil: 2, floorH: 0.0, ceilH: 2.25 },
    ],
    lifts: [
      { x0: 13, y0: 10, x1: 14, y1: 10, lowH: 0.0, highH: 0.38, speed: 0.34, autoCycle: true, dwell: 3.0 },
    ],
    teleporters: [
      { x: 3, y: 3, destX: 20.5, destY: 3.5, destAngle: 0 },
      { x: 21, y: 3, destX: 4.5, destY: 3.5, destAngle: 0 },
      { x: 3, y: 17, destX: 13.5, destY: 10.5, destAngle: 0 },
      { x: 12, y: 10, destX: 4.5, destY: 17.5, destAngle: 0 },
      { x: 2, y: 12, destX: 12.5, destY: 16.5, destAngle: 0 },
    ],
    rows: [
      '##########################',
      '#AAAGGAA#PPPPPPPP#PPGGPPP#',
      '#A.t..FA#P.b..t.P#P.l.e.P#',
      '#A.....A#P..z..dP#P..F..P#',
      '#A.mN.qA#P.....VP#P.y.t.P#',
      '#A.$..6A#PPPDDPPP#PPP=PPP#',
      '#AAADAAA#P......P#P..8..P#',
      '#P.....P#P.t..t.P#P..t..P#',
      '#P.@.t.D...F..z..D..d...P#',
      '#P..p..D..o......D..E...P#',
      '#P.a..7P#P...k..P#P..m..P#',
      '#PP?PPPP#P.d..z.P#P..q.VP#',
      '#P..Y9.P#P.t..t.P#PPDPPPP#',
      '#PPPPPPP#PPP11PPP#P.n.e.P#',
      '#HHHHHHH#P......P#PPPPPPP#',
      '#H.t..zH#P..E...P#P..t..P#',
      '#H.....D...z..F.2...F..zP#',
      '#H...NmH#P..o..$P#P..N.XP#',
      '#H.p.5qH#P.m..a.P#P.m.e.P#',
      '#HHHHHHH#PPPPPPPP#PPPPPPP#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E2M4: THE CRUSHING MILLWORKS (26x21 — 3 Real-Time Iron Crushers & Cinder Knights!)
  // ==========================================================================
  {
    id: 'E2M4',
    episode: 2,
    shortName: 'CRUSHER',
    name: 'E2M4: THE CRUSHING MILLWORKS',
    story: 'You dodged the iron crushers and turned the Cinder Knights into scrap. Beyond the sluice spreads the Toadstool Fen.',
    outdoor: false,
    hasLightning: false,
    musicMode: 'e2m2',
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.48, 0.40, 0.44],
    fog: [18, 9, 12],
    fogDist: 14.0,
    startAngle: 0,
    parTime: 150,
    secretName: 'FORBIDDEN GRIMOIRE VAULT (EARLY BFG [8]!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'THE CRUSHER GEARS SCREAM — CINDER KNIGHTS & WRAITHS MARCH!',
        spawns: [{ type: 'knight', x: 12.5, y: 8.5 }, { type: 'stalker', x: 13.5, y: 12.5 }, { type: 'wraith', x: 11.5, y: 7.5 }],
      },
    ],
    zones: [
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.15 },
      // Central Iron Crusher Foundry Spine (0.0m, 2.35m vaulted iron hall!)
      { x0: 7, y0: 7, x1: 18, y1: 13, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.35, lightSpecial: 'strobe' },
      // Crusher Pits have molten lava drainage gutters beside them!
      { x0: 10, y0: 8, x1: 10, y1: 8, floor: 5, ceil: 2, floorH: -0.18, ceilH: 2.35 },
      { x0: 15, y0: 12, x1: 15, y1: 12, floor: 5, ceil: 2, floorH: -0.18, ceilH: 2.35 },
      // North Brass Control Gallery (+0.22m, 2.05m)
      { x0: 1, y0: 1, x1: 17, y1: 5, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      // South Smelter Vaults (-0.22m, 1.85m)
      { x0: 1, y0: 15, x1: 17, y1: 19, floor: 8, ceil: 2, floorH: -0.22, ceilH: 1.85, lightSpecial: 'dark' },
      // East Furnace Sanctum (+0.24m -> +0.46m Exit!)
      { x0: 19, y0: 1, x1: 24, y1: 19, floor: 8, ceil: 2, floorH: 0.24, ceilH: 2.45, lightSpecial: 'pulse' },
      { x0: 21, y0: 8, x1: 24, y1: 12, floor: 8, ceil: 2, floorH: 0.46, ceilH: 2.45 },
    ],
    lifts: [
      { x0: 12, y0: 9, x1: 13, y1: 11, lowH: 0.0, highH: 0.36, speed: 0.34, autoCycle: true, dwell: 2.8 },
    ],
    crushers: [
      // 3 Real-Time Oscillating Spiked Iron Crushing Ceilings!
      { x0: 9, y0: 9, x1: 10, y1: 10, highH: 2.25, lowH: 0.22, speed: 1.35, dwell: 1.2 },
      { x0: 15, y0: 9, x1: 16, y1: 10, highH: 2.25, lowH: 0.22, speed: 1.55, dwell: 1.0 },
      { x0: 12, y0: 16, x1: 13, y1: 18, highH: 1.85, lowH: 0.02, speed: 1.25, dwell: 1.4 },
    ],
    rows: [
      '##########################',
      '#OOOOOOO#OOOOOOOO#OOGGOOO#',
      '#Ob.q.lO#O.t..N.O#O.t..XO#',
      '#O..d..D...E..z.O#O..N..O#',
      '#O.m.VtO#O...F..O#O.m.e.O#',
      '#OOOOOOO#OOODDDOO#OO3OOOO#',
      '#OOOOOOO#O......O#O..7..O#',
      '#OOOOOOO#O.t..t.O#O..t..O#',
      '#O...t.O#O......O#O.E..zO#',
      '#O.@...D...d..E..2......O#',
      '#O..p6.D....k....2..N.r.O#',
      '#O..n..O#O..o...O#O..V.FO#',
      '#O...8.O#O.t..t.O#O..t..O#',
      '#OOOOOOO#OOO11OOO#O.m.p.O#',
      '#O.xYN.O#O......O#OOOOOOO#',
      '#OO?OOOO#O.t..t.O#O4k.e.O#',
      '#O.y..ND...d..z.O#O..N..O#',
      '#O.t...O#O......D...qYa.O#',
      '#O.m5p.O#O.t..q.O#O.p.m.O#',
      '#OOOOOOO#OOOOOOOO#OOOOOOO#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E2M5: THE TOADSTOOL FEN (26x21 — Open Acid Swamp Boardwalks & Parapet Isles!)
  // ==========================================================================
  {
    id: 'E2M5',
    episode: 2,
    shortName: 'FEN',
    name: 'E2M5: THE TOADSTOOL FEN',
    story: 'The swamp mist clears over a mountain of felled witches and stalkers. Ahead yawns the iron gate of the Bone Pantry.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e2m1',
    floorTex: 'forest',
    ceilTex: 'wood',
    ambient: [0.46, 0.56, 0.50],
    fog: [10, 19, 14],
    fogDist: 15.5,
    startAngle: -Math.PI / 2,
    parTime: 150,
    secretName: 'CRIMSON VELVET LINING (+25 MAX HP & ARMOR!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'SWAMP LIGHTNING STRIKES — WRAITHS & STALKERS SWOOP OVER THE FEN!',
        spawns: [{ type: 'wraith', x: 12.5, y: 12.5 }, { type: 'witch', x: 13.5, y: 7.5 }, { type: 'stalker', x: 11.5, y: 10.5 }],
      },
    ],
    zones: [
      // Vast bubbling toxic acid marsh (-0.22m, open storm sky!)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 4, ceil: 0, floorH: -0.22, ceilH: 0 },
      // South Spawn Timber Dock (+0.22m) + Central Boardwalk Spine (0.0m)
      { x0: 9, y0: 15, x1: 16, y1: 19, floor: 2, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 11, y0: 5, x1: 14, y1: 15, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 5, y0: 9, x1: 20, y1: 11, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      // West Witch Island (+0.22m, timber roof hut!)
      { x0: 1, y0: 6, x1: 6, y1: 14, floor: 1, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 1, x1: 7, y1: 5, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.00, lightSpecial: 'flicker' },
      // East Fen Shrine (+0.22m, vaulted swamp-stone!)
      { x0: 19, y0: 6, x1: 24, y1: 14, floor: 1, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 18, y0: 1, x1: 24, y1: 5, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.25, lightSpecial: 'pulse' },
      // North Ruby Causeway & Raised Exit Altar (+0.22m -> +0.46m!)
      { x0: 9, y0: 1, x1: 16, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 11, y0: 1, x1: 14, y1: 3, floor: 3, ceil: 0, floorH: 0.46, ceilH: 0 },
      // Teleport Shortcut from East Shrine back to Central Boardwalk!
      { x0: 22, y0: 2, x1: 22, y1: 2, floor: 9, ceil: 2, floorH: 0.22, ceilH: 2.25 },
      { x0: 12, y0: 10, x1: 12, y1: 10, floor: 9, ceil: 0, floorH: 0.0, ceilH: 0 },
    ],
    lifts: [
      { x0: 12, y0: 9, x1: 13, y1: 9, lowH: 0.0, highH: 0.36, speed: 0.34, autoCycle: true, dwell: 3.2 },
    ],
    teleporters: [
      { x: 22, y: 2, destX: 12.5, destY: 11.5, destAngle: -Math.PI / 2 },
    ],
    rows: [
      '##########################',
      '#HHHHHHH#PPGGXGGP#PPPPPPP#',
      '#Hy.e.FH#P.t...tP#P.r..tP#',
      '#H..E..H#P..N.E.P#P..z..P#',
      '#H.m.q.H#P...o..P#P.mFeVP#',
      '#HHH1HHH#PPP33PPP#PPP2PPP#',
      '#..t..u.#...t....#..t..u.#',
      '#..d..z.^^......^^..F..d.#',
      '#.......#..z..z..#.......#',
      '#..b..E..6..k.......N..q.#',
      '#..m..p.#........#..m..a.#',
      '#..u..t.^^......^^..u..t.#',
      '#HHH?HHH#..d..d..#PPDPPPP#',
      '#H.%Yl.H#...to...#P.k.n.P#',
      '#HHHHHHH#...8....#PPPPPPP#',
      '#########^^....^^#########',
      '##########.j..j.##########',
      '##########.p.7q.##########',
      '##########.5@...##########',
      '##########.t..t.##########',
      '##########################',
    ],
  },

  // ==========================================================================
  // E2M6: THE BONE PANTRY (26x21 — Crushers, Switch-Gate & Secret Grimoire!)
  // ==========================================================================
  {
    id: 'E2M6',
    episode: 2,
    shortName: 'PANTRY',
    name: 'E2M6: THE BONE PANTRY',
    story: 'You wrecked the Bone Pantry and raided the witch\'s forbidden larder. Ahead rise the stained-glass spires of the Sugar-Glass Cathedral.',
    outdoor: false,
    hasLightning: false,
    musicMode: 'e2m2',
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.46, 0.38, 0.44],
    fog: [16, 8, 14],
    fogDist: 14.0,
    startAngle: 0,
    parTime: 160,
    secretName: 'BUTCHER\'S CURSED RELIQUARY (GUARDED!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'THE LARDER HOOKS CLANG — BUTCHER GOLEMS & WRAITHS BREAK LOOSE!',
        spawns: [{ type: 'golem', x: 12.5, y: 7.5 }, { type: 'knight', x: 12.5, y: 12.5 }, { type: 'wraith', x: 14.5, y: 10.5 }],
      },
    ],
    zones: [
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.05 },
      // West Entry Larder (0.0m, claustrophobic 1.65m ceiling!)
      { x0: 1, y0: 7, x1: 6, y1: 13, floor: 2, ceil: 1, floorH: 0.0, ceilH: 1.65, lightSpecial: 'flicker' },
      // Central Hanging-Hook Hall (0.0m, soaring 2.55m rafters!)
      { x0: 7, y0: 6, x1: 18, y1: 14, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.55, lightSpecial: 'strobe' },
      // North Switch Vault & Brass Crypt (+0.22m, 2.05m)
      { x0: 1, y0: 1, x1: 24, y1: 5, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05 },
      // South Sunken Brine Vat (-0.22m, 1.80m)
      { x0: 1, y0: 15, x1: 18, y1: 19, floor: 3, ceil: 2, floorH: -0.22, ceilH: 1.80, lightSpecial: 'dark' },
      // East Ruby Meat-Sanctum (+0.24m, 2.35m)
      { x0: 19, y0: 6, x1: 24, y1: 19, floor: 8, ceil: 2, floorH: 0.24, ceilH: 2.35, lightSpecial: 'pulse' },
    ],
    lifts: [
      { x0: 12, y0: 9, x1: 13, y1: 11, lowH: 0.0, highH: 0.42, speed: 0.35, autoCycle: true, dwell: 3.0 },
    ],
    crushers: [
      { x0: 9, y0: 9, x1: 10, y1: 10, highH: 2.45, lowH: 0.22, speed: 1.4, dwell: 1.2 },
      { x0: 15, y0: 9, x1: 16, y1: 10, highH: 2.45, lowH: 0.22, speed: 1.6, dwell: 1.1 },
    ],
    rows: [
      '##########################',
      '#KKKKKKK#PPPPPPPP#OOOGOOO#',
      '#Kb.q.eK#P.t..N.P#O.r..tO#',
      '#K..z..D...d..E.P#O..E..O#',
      '#K.m.V$K#P......P#O.m.e.O#',
      '#KKKKKKK#PPPDDPPP#OO=OOOO#',
      '#KKKKKKK#P......P#O..7..O#',
      '#KKKKKKK#P.t..t.P#O..t..O#',
      '#H...t.H#P.z..F.P#O.N..zO#',
      '#H.@...D....o....2......O#',
      '#H..p6.D....k....2..d..XO#',
      '#H..n..H#P.d..E.P#O..F..O#',
      '#H....VH#P.t..t.P#O.m.q.O#',
      '#HHHHHHH#PPP11PPP#OO3OOOO#',
      '#HJ9E..H#P......P#O.t..VO#',
      '#HH?HHHH#P.t..t.P#O.F..EO#',
      '#H.y..ND...z..d.P#O..o..O#',
      '#H.t...H#P..E...P#Oxk.e.O#',
      '#H.m.p.H#P.m..q.P#O4aYp.O#',
      '#HHHHHHH#PPPPPPPP#OOOOOOO#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E2M7: THE SUGAR-GLASS CATHEDRAL (28x23 — Massive Basilica, Magma, Grimoire!)
  // ==========================================================================
  {
    id: 'E2M7',
    episode: 2,
    shortName: 'BASILICA',
    name: 'E2M7: THE SUGAR-GLASS CATHEDRAL',
    story: 'You shattered the stained sugar-glass and claimed the Blood Moon Grimoire. Ahead roars the Oven Gauntlet.',
    outdoor: true,
    hasLightning: false,
    skyTex: 'inferno',
    musicMode: 'e2_oven',
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.50, 0.42, 0.56],
    fog: [18, 9, 20],
    fogDist: 16.0,
    startAngle: -Math.PI / 2,
    parTime: 175,
    secretName: 'BLOOD-MOON FURY IDOL (+50% FURY & FAST DASH!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'THE CATHEDRAL ORGAN THUNDERS — COVEN INQUISITORS DESCEND!',
        spawns: [{ type: 'knight', x: 13.5, y: 10.5 }, { type: 'wraith', x: 14.5, y: 14.5 }, { type: 'witch', x: 12.5, y: 13.5 }],
      },
    ],
    zones: [
      { x0: 1, y0: 1, x1: 26, y1: 21, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.35 },
      // South Narthex Entry (+0.44m -> +0.22m -> 0.0m)
      { x0: 8, y0: 18, x1: 19, y1: 21, floor: 3, ceil: 2, floorH: 0.44, ceilH: 2.35 },
      { x0: 8, y0: 17, x1: 19, y1: 17, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.35 },
      // Central Open-Air Ruined Cathedral Nave under Blazing Blood-Eclipse Sky, flanked by Molten Magma Trenches!
      { x0: 8, y0: 8, x1: 19, y1: 16, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0, lightSpecial: 'pulse' },
      { x0: 9, y0: 9, x1: 10, y1: 15, floor: 5, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 17, y0: 9, x1: 18, y1: 15, floor: 5, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 8, y0: 11, x1: 19, y1: 12, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // SW Cloister (+0.22m) & SE Sacristy (+0.22m)
      { x0: 1, y0: 16, x1: 7, y1: 21, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      { x0: 20, y0: 16, x1: 26, y1: 21, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      // West Brass Transept (+0.24m, 2.50m)
      { x0: 1, y0: 1, x1: 6, y1: 14, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.50 },
      // East Silver Transept (+0.24m, 2.50m)
      { x0: 21, y0: 1, x1: 26, y1: 14, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.50 },
      // North Ruby High Altar (+0.24m -> +0.48m, 2.70m!)
      { x0: 9, y0: 1, x1: 18, y1: 7, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.70 },
      { x0: 11, y0: 1, x1: 16, y1: 4, floor: 3, ceil: 2, floorH: 0.48, ceilH: 2.70 },
      // Paired Balcony Teleporters!
      { x0: 2, y0: 20, x1: 2, y1: 20, floor: 9, ceil: 1, floorH: 0.22, ceilH: 2.05 },
      { x0: 25, y0: 20, x1: 25, y1: 20, floor: 9, ceil: 1, floorH: 0.22, ceilH: 2.05 },
    ],
    lifts: [
      { x0: 13, y0: 11, x1: 14, y1: 12, lowH: 0.0, highH: 0.44, speed: 0.34, autoCycle: true, dwell: 3.4 },
    ],
    crushers: [
      { x0: 13, y0: 5, x1: 14, y1: 6, highH: 2.65, lowH: 0.45, speed: 1.45, dwell: 1.2 },
    ],
    teleporters: [
      { x: 2, y: 20, destX: 24.5, destY: 20.5, destAngle: Math.PI },
      { x: 25, y: 20, destX: 3.5, destY: 20.5, destAngle: 0 },
    ],
    rows: [
      '############################',
      '#GGGGGG##GGGGXGGGG##GGGGGG##',
      '#Gy.e.G##G.t...t.G##G.t.rG##',
      '#G..E.G##G..N..E.G##G.N..G##',
      '#G.m.qG##G.......G##G....G##',
      '#G....G##G.p....qG##G.z..G##',
      '#G.F..G##G..t.VF.G##G.m.eG##',
      '#G.z..G##GGGG33GGG##G..F.G##',
      '#G..p.G#..t......t..#G..t.G#',
      '#G.t..1....z....z....2.d..G#',
      '#G..d.G#.....o......#G..E.G#',
      '#GGG?GG#.....x......#GGGDGG#',
      '#G.*YlG#.....k......#G.e.kG#',
      '#G.e.qG#..F......F..#G.a.qG#',
      '#GGGGGG#..t..o...t..#GGGGGG#',
      '#HHHHHH#....8.6.....#HHHHHH#',
      '#H..t.H#^^........^^#H.t..H#',
      '#H.d..H#..j......j..#H..z.H#',
      '#H....H#............#H....H#',
      '#H.z..D......p......D..N..H#',
      '#H..b.H#..q..@..m...#H5mV.H#',
      '#HHHHHH#....t..t....#HHHHHH#',
      '############################',
    ],
  },

  // ==========================================================================
  // E2M8: THE OVEN GAUNTLET (26x21 — Lava Channels, Crushers & Switch Bulkhead!)
  // ==========================================================================
  {
    id: 'E2M8',
    episode: 2,
    shortName: 'GAUNTLET',
    name: 'E2M8: THE OVEN GAUNTLET',
    story: 'You tore through the furnace bulkhead and silenced the iron guard. Beyond the glowing archway waits Baba Yaga\'s Oven.',
    outdoor: true,
    hasLightning: false,
    skyTex: 'inferno',
    musicMode: 'e2_oven',
    floorTex: 'basalt',
    ceilTex: 'stone',
    ambient: [0.56, 0.36, 0.34],
    fog: [24, 9, 10],
    fogDist: 14.5,
    startAngle: 0,
    parTime: 170,
    secretName: 'FURNACE MAINTENANCE CRUSHER-BYPASS!',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'FURNACE VALVES BLOW — MAGMA KNIGHTS & WRAITHS AMBUSH THE CATWALKS!',
        spawns: [{ type: 'knight', x: 12.5, y: 10.5 }, { type: 'golem', x: 21.5, y: 9.5 }, { type: 'wraith', x: 12.5, y: 7.5 }],
      },
    ],
    zones: [
      // Base molten lava chasm open to the Blazing Blood-Eclipse Sky (-0.22m, lava!) with raised basalt catwalks!
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 5, ceil: 0, floorH: -0.22, ceilH: 0 },
      // West Entry Bastion (0.0m)
      { x0: 1, y0: 7, x1: 6, y1: 13, floor: 8, ceil: 2, floorH: 0.0, ceilH: 2.15 },
      // Central Basalt Cross-Walkways (0.0m) over Lava!
      { x0: 7, y0: 9, x1: 18, y1: 11, floor: 8, ceil: 2, floorH: 0.0, ceilH: 2.50, lightSpecial: 'strobe' },
      { x0: 11, y0: 5, x1: 14, y1: 15, floor: 8, ceil: 2, floorH: 0.0, ceilH: 2.50 },
      // North Furnace Control Wing (+0.22m, 2.05m) + Secret Crusher-Bypass Tunnel (0.0m dry basalt!)
      { x0: 1, y0: 1, x1: 18, y1: 5, floor: 8, ceil: 2, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      { x0: 1, y0: 6, x1: 15, y1: 7, floor: 8, ceil: 2, floorH: 0.0, ceilH: 2.05 },
      // South Smelter Vault (+0.22m, 2.05m) + smooth secret room threshold (0.0m)
      { x0: 1, y0: 15, x1: 18, y1: 19, floor: 8, ceil: 2, floorH: 0.22, ceilH: 2.05 },
      { x0: 1, y0: 14, x1: 6, y1: 14, floor: 8, ceil: 2, floorH: 0.0, ceilH: 1.95 },
      // East Switch & Ruby Exit Crucible (+0.24m -> +0.46m!)
      { x0: 19, y0: 1, x1: 24, y1: 19, floor: 8, ceil: 2, floorH: 0.24, ceilH: 2.55, lightSpecial: 'pulse' },
      { x0: 21, y0: 8, x1: 24, y1: 12, floor: 8, ceil: 2, floorH: 0.46, ceilH: 2.55 },
    ],
    lifts: [
      { x0: 12, y0: 9, x1: 13, y1: 11, lowH: 0.0, highH: 0.36, speed: 0.35, autoCycle: true, dwell: 3.0 },
    ],
    crushers: [
      { x0: 9, y0: 9, x1: 10, y1: 10, highH: 2.45, lowH: 0.22, speed: 1.5, dwell: 1.1 },
      { x0: 15, y0: 9, x1: 16, y1: 10, highH: 2.45, lowH: 0.22, speed: 1.65, dwell: 1.0 },
    ],
    rows: [
      '##########################',
      '#OOOOOOO#OOOOOOOO#OOGGOOO#',
      '#Ob.q.eO#O.t..N.O#O.r..tO#',
      '#O..z..D...E..F.O#O..N..O#',
      '#O.m.V$O#O......O#O.m.e.O#',
      '#OOOOOOO#OOODDDOO#OO=OOOO#',
      '#O.8Ye..........O#O..6..O#',
      '#OOO?OOO#O.t..t.O#O..t..O#',
      '#O...t.O#O......O#O.E..FO#',
      '#O.@...D...d..N..2......O#',
      '#O..p8.D....k....2..E...O#',
      '#O..l..O#O..o...O#O..V..O#',
      '#O..7..O#O.t..t.O#O..t..O#',
      '#OOOOOOO#OOO11OOO#O.m.q.O#',
      '#OOOOOOO#O......O#OO3OOOO#',
      '#OOOOOOO#O.t..t.O#O4k.e.O#',
      '#O.y..ED...z..d.O#O..N..O#',
      '#O.t...O#O..N...O#O5q.a.O#',
      '#O.m.p.O#O.t.xq.O#O.p.mXO#',
      '#OOOOOOO#OOOOOOOO#OOOOOOO#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E2M9: BABA YAGA'S OVEN — EPISODE 2 GRAND FINALE! (26x21 — Candy Witch Boss!)
  // ==========================================================================
  {
    id: 'E2M9',
    episode: 2,
    shortName: 'OVEN',
    name: 'E2M9: BABA YAGA\'S OVEN',
    story: 'You shoved the Candy Witch straight into her own furnace and shattered the hex over the Witch\'s Mire! Ahead gleam the icy peaks of Episode 3: The Snow Queen\'s Spire.',
    outdoor: false,
    hasLightning: false,
    skyTex: 'inferno',
    musicMode: 'e2_oven',
    floorTex: 'basalt',
    ceilTex: 'stone',
    ambient: [0.56, 0.44, 0.42],
    fog: [22, 10, 14],
    fogDist: 15.0,
    startAngle: 0,
    parTime: 195,
    secretName: 'BABA YAGA\'S HIDDEN CAULDRON VAULT!',
    bossRequired: true,
    bossDoor: '19,18',
    ambushes: [
      {
        trigger: 'ruby',
        message: 'BABA YAGA\'S WARD SHATTERS — HER COVEN GUARD WARPS IN!',
        spawns: [{ type: 'knight', x: 12.5, y: 10.5 }, { type: 'witch', x: 15.5, y: 9.5 }, { type: 'wraith', x: 10.5, y: 8.5 }],
      },
    ],
    zones: [
      // Grand Entry Nave (0.0m, soaring 2.50m!)
      { x0: 7, y0: 1, x1: 18, y1: 12, floor: 8, ceil: 2, floorH: 0.0, ceilH: 2.50, lightSpecial: 'flicker' },
      // West Entry Vestibule & Witch Pantry (+0.22m, 2.05m)
      { x0: 1, y0: 1, x1: 6, y1: 11, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.05 },
      // SW Sunken Cauldron Flank Cellar (-0.24m, 1.65m)
      { x0: 1, y0: 12, x1: 6, y1: 19, floor: 3, ceil: 2, floorH: -0.24, ceilH: 1.65, lightSpecial: 'dark' },
      { x0: 1, y0: 12, x1: 6, y1: 12, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.85 },
      { x0: 6, y0: 16, x1: 6, y1: 16, floor: 3, ceil: 2, floorH: -0.12, ceilH: 1.95 },
      // East Raised Hex Library (+0.24m -> +0.46m, 2.25m)
      { x0: 19, y0: 1, x1: 24, y1: 13, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.25 },
      { x0: 21, y0: 6, x1: 24, y1: 11, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.25 },
      // BABA YAGA'S GRAND OVEN BOSS SANCTUM (Soaring 2.75m vault + raised +0.28m cauldron dais!)
      { x0: 7, y0: 13, x1: 18, y1: 19, floor: 8, ceil: 2, floorH: 0.0, ceilH: 2.75, lightSpecial: 'pulse' },
      { x0: 11, y0: 15, x1: 14, y1: 18, floor: 8, ceil: 2, floorH: 0.28, ceilH: 2.75 },
      // Paired Boss-Arena Escape Teleport Pads (NW & SE corners of Boss Arena!)
      { x0: 8, y0: 14, x1: 8, y1: 14, floor: 9, ceil: 2, floorH: 0.0, ceilH: 2.75 },
      { x0: 17, y0: 19, x1: 17, y1: 19, floor: 9, ceil: 2, floorH: 0.0, ceilH: 2.75 },
      // East Episode 2 Victory Portal Chamber (+0.24m)
      { x0: 19, y0: 14, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.25 },
    ],
    lifts: [
      { x0: 12, y0: 5, x1: 13, y1: 5, lowH: 0.0, highH: 0.42, speed: 0.36, autoCycle: true, dwell: 3.2 },
    ],
    teleporters: [
      { x: 8, y: 14, destX: 17.5, destY: 18.5, destAngle: Math.PI },
      { x: 17, y: 19, destX: 9.5, destY: 14.5, destAngle: 0 },
    ],
    rows: [
      '##########################',
      '#OOGOOOGOOOOOOOOOOGOOOGOO#',
      '#O.@t.D....z..F....1..t.O#',
      '#O.p..O..t......t..O.F..O#',
      '#O.q..O.....o......O..e.O#',
      '#OODOOO.....k......OOODOO#',
      '#H....D.....E......D...HO#',
      '#H..N.O..m......p..O.N.HO#',
      '#H.b..O.....t......O..rHO#',
      '#H..n.O..z......d..O.l.HO#',
      '#HO?OOO............OODOHO#',
      '#O9kJFO............O.x.eO#',
      '#O..a.OOOOOO33OOOOOO.m.pO#',
      '#OODOOO.t........t.OOOOOO#',
      '#O.m..O..m..p..q...O....O#',
      '#O....O.....Q......O.t..O#',
      '#O.d..D.....6...o..O....O#',
      '#O.p.VO.....t......I..t.O#',
      '#O.q.4O.t...7....t.D..tXO#',
      '#O5a.eO..m..p..e...O..Y.O#',
      '#OOGOOOOOOOOOOOOOOOOOOGOO#',
    ],
  },
];
