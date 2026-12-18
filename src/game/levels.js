// 5-Episode Dark Fairy-Tale Campaign Architecture (EP1: Grimm Woods E1M1–E1M9,
// EP2: The Witch's Mire E2M1–E2M9, plus EP3–EP5 queued & Endless Blood Moon Horde Arena!)
// Features per-tile variable floor elevation, real-time moving stone lifts, oscillating iron crushers,
// toxic acid bogs, molten oven lava, glowing teleport rune pads, shootable/push switches, and multi-key secrets!

import { EP2_RAW_LEVELS } from './levels_ep2.js?v=saga5';
import { EP3_RAW_LEVELS } from './levels_ep3.js?v=saga5';
import { EP4_RAW_LEVELS } from './levels_ep4.js?v=saga5';
import { EP5_RAW_LEVELS } from './levels_ep5.js?v=saga5';

export const EPISODES = [
  { id: 1, code: 'EP1', name: 'GRIMM WOODS', subtitle: 'The Big Bad Wolf', startIndex: 0, count: 9, unlocked: true },
  { id: 2, code: 'EP2', name: 'WITCH\'S MIRE', subtitle: 'The Candy Witch', startIndex: 9, count: 9, unlocked: true },
  { id: 3, code: 'EP3', name: 'FROZEN SPIRE', subtitle: 'The Snow Queen', startIndex: 18, count: 9, unlocked: true },
  { id: 4, code: 'EP4', name: 'CLOUD KEEP', subtitle: 'The Sky Giant', startIndex: 27, count: 9, unlocked: true },
  { id: 5, code: 'EP5', name: 'ASHEN HELL', subtitle: 'The Ashen King', startIndex: 36, count: 9, unlocked: true },
];

const WALL_CHAR_MAP = {
  '.': 0,
  '#': 1, // Ancient Pine Forest Bark
  'S': 2, // Carved Mossy Gothic Stone
  'C': 3, // Timber-Framed Cottage Wall
  'W': 4, // Candlelit Leaded Cottage Window
  'B': 5, // Blood-Clawed Forest Bark
  'G': 6, // Stained-Glass Blood-Moon Shrine
  'K': 7, // Dark Gothic Crypt Flagstone
  'M': 8, // Manor Crimson Damask Wallpaper
  'L': 9, // Manor Antique Bookshelf
  'D': 10, // Iron-Bound Oak Door
  '1': 11, // Brass-Locked Gate
  '2': 12, // Silver-Locked Gate
  '3': 13, // Ruby-Locked Manor Gate
  'X': 14, // Glowing Sanctuary Exit Portal
  '?': 15, // Secret Cracked Push-Wall
  'I': 16, // See-Through Wrought-Iron Portcullis Grate
  '^': 17, // Low Mossy Stone Garden Parapet Wall (see, shoot & jump/crouch behind!)
  'H': 18, // Witch's Mire Gingercobble / Swamp Cottage Wall
  'P': 19, // Witch's Mire Mossy Bog-Stone Masonry
  'O': 20, // Glowing Witch's Oven / Molten Obsidian Brick (animated!)
  'A': 21, // Snow Queen's Carved Glacier Ice Wall
  'U': 22, // Giant's Cloud-Keep Marble & Gold Wall
  '$': 23, // Interactive Lever Switch Wall (press E OR shoot to flip!)
  '=': 25, // Switch-Locked Iron Barricade Gate
  '_': 27, // Weird Bioluminescent Root-Cavern Subterranean Tunnel Wall!
};

const ENTITY_CHARS = {
  'w': { kind: 'enemy', type: 'wolf' },
  'h': { kind: 'enemy', type: 'huntsman' },
  'i': { kind: 'enemy', type: 'imp' },
  'R': { kind: 'enemy', type: 'reaper' },
  'v': { kind: 'enemy', type: 'werewolf' },
  'Z': { kind: 'enemy', type: 'boss' },
  'z': { kind: 'enemy', type: 'witch' },
  'E': { kind: 'enemy', type: 'golem' },
  'F': { kind: 'enemy', type: 'wraith' },
  'd': { kind: 'enemy', type: 'stalker' },
  'N': { kind: 'enemy', type: 'knight' },
  'Q': { kind: 'enemy', type: 'boss_witch' },
  '!': { kind: 'enemy', type: 'boss_queen' },
  '+': { kind: 'enemy', type: 'boss_giant' },
  '~': { kind: 'enemy', type: 'boss_king' },
  's': { kind: 'pickup', type: 'weapon_shotgun' },
  'c': { kind: 'pickup', type: 'weapon_crossbow' },
  'f': { kind: 'pickup', type: 'weapon_lantern' },
  'n': { kind: 'pickup', type: 'weapon_crankgun' },
  'l': { kind: 'pickup', type: 'weapon_mortar' },
  'x': { kind: 'pickup', type: 'weapon_grimoire' },
  'b': { kind: 'pickup', type: 'key_brass' },
  'y': { kind: 'pickup', type: 'key_silver' },
  'r': { kind: 'pickup', type: 'key_ruby' },
  'm': { kind: 'pickup', type: 'medkit_basket' },
  'a': { kind: 'pickup', type: 'apple_potion' },
  'k': { kind: 'pickup', type: 'armor_cloak' },
  'p': { kind: 'pickup', type: 'ammo_shells' },
  'q': { kind: 'pickup', type: 'ammo_bolts' },
  'e': { kind: 'pickup', type: 'ammo_embers' },
  't': { kind: 'prop', type: 'torch', light: true },
  'j': { kind: 'prop', type: 'pumpkin', light: true },
  'T': { kind: 'prop', type: 'pine_tree', solid: true },
  'u': { kind: 'prop', type: 'mushroom', solid: false },
  'o': { kind: 'barrel', type: 'barrel', solid: true },
  'g': { kind: 'prop', type: 'grandma_npc', solid: true },
  'V': { kind: 'prop', type: 'urn', solid: true },
  'Y': { kind: 'pickup', type: 'treasure' },
  'J': { kind: 'pickup', type: 'soulsphere' },
  '4': { kind: 'pickup', type: 'berserk' },
  '5': { kind: 'pickup', type: 'art_flask' },
  '6': { kind: 'pickup', type: 'art_repulsion' },
  '7': { kind: 'pickup', type: 'art_flechette' },
  '8': { kind: 'pickup', type: 'art_ward' },
  '9': { kind: 'pickup', type: 'art_tome' },
  '&': { kind: 'pickup', type: 'upgrade_bandolier' },
  '%': { kind: 'pickup', type: 'upgrade_vitality' },
  '*': { kind: 'pickup', type: 'upgrade_fury' },
};

const LIGHT_SPECIAL_MAP = { flicker: 1, pulse: 2, strobe: 3, dark: 4 };

function buildSectorGrids(w, h, defaultCeilCode, defaultCeilH, zones = []) {
  const floorGrid = Array.from({ length: h }, () => new Uint8Array(w));
  const ceilGrid = Array.from({ length: h }, () => {
    const row = new Uint8Array(w);
    row.fill(defaultCeilCode);
    return row;
  });
  const floorHGrid = Array.from({ length: h }, () => new Float32Array(w));
  const ceilHGrid = Array.from({ length: h }, () => {
    const row = new Float32Array(w);
    row.fill(defaultCeilH);
    return row;
  });
  const lightSpecialGrid = Array.from({ length: h }, () => new Uint8Array(w));

  for (const z of zones) {
    const lsCode = z.lightSpecial ? (LIGHT_SPECIAL_MAP[z.lightSpecial] || 0) : null;
    for (let y = z.y0; y <= z.y1; y++) {
      if (y < 0 || y >= h) continue;
      for (let x = z.x0; x <= z.x1; x++) {
        if (x < 0 || x >= w) continue;
        if (z.floor !== undefined) floorGrid[y][x] = z.floor;
        if (z.ceil !== undefined) ceilGrid[y][x] = z.ceil;
        if (z.floorH !== undefined) floorHGrid[y][x] = z.floorH;
        if (z.ceilH !== undefined) ceilHGrid[y][x] = z.ceilH;
        if (lsCode !== null) lightSpecialGrid[y][x] = lsCode;
      }
    }
  }
  return { floorGrid, ceilGrid, floorHGrid, ceilHGrid, lightSpecialGrid };
}

const RAW_LEVELS = [
  // ==========================================================================
  // E1M1: THE WHISPERING WOODS (20x17)
  // ==========================================================================
  {
    id: 'E1M1',
    shortName: 'WOODS',
    name: 'E1M1: THE WHISPERING WOODS',
    story: 'You left a trail of pelts, brass casings, and deeply traumatized squirrels across the Whispering Woods. Ahead creaks the Huntsman\'s Timber Mill.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e1m1',
    floorTex: 'forest',
    ceilTex: 'wood',
    ambient: [0.54, 0.56, 0.72],
    fog: [10, 9, 20],
    fogDist: 14.5,
    startAngle: Math.PI / 2,
    parTime: 95,
    secretName: 'POACHER\'S CROSSBOW CACHE (EARLY [4]!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'brass',
        message: 'AMBUSH! WOLVES & STALKERS SPRING FROM THE SHRINE SHADOWS!',
        spawns: [{ type: 'wolf', x: 13.5, y: 10.5 }, { type: 'stalker', x: 10.5, y: 11.5 }, { type: 'imp', x: 17.5, y: 11.5 }],
      },
    ],
    zones: [
      { x0: 1, y0: 6, x1: 11, y1: 13, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 1, y0: 1, x1: 4, y1: 5, floor: 1, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 1, y0: 6, x1: 4, y1: 6, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 14, x1: 11, y1: 15, floor: 0, ceil: 0, floorH: -0.22, ceilH: 0, lightSpecial: 'dark' },
      { x0: 1, y0: 10, x1: 3, y1: 14, floor: 2, ceil: 1, floorH: 0.24, ceilH: 1.48, lightSpecial: 'flicker' },
      { x0: 6, y0: 1, x1: 11, y1: 6, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05 },
      { x0: 6, y0: 1, x1: 11, y1: 4, floor: 3, ceil: 2, floorH: 0.44, ceilH: 2.05, lightSpecial: 'pulse' },
      { x0: 12, y0: 9, x1: 18, y1: 15, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.35, lightSpecial: 'pulse' },
      { x0: 14, y0: 12, x1: 17, y1: 14, floor: 3, ceil: 2, floorH: 0.48, ceilH: 2.35 },
      { x0: 12, y0: 1, x1: 18, y1: 7, floor: 1, ceil: 0, floorH: -0.26, ceilH: 0 },
      { x0: 12, y0: 4, x1: 12, y1: 4, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 13, y0: 4, x1: 13, y1: 4, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 16, y0: 3, x1: 18, y1: 5, floor: 3, ceil: 0, floorH: 0.02, ceilH: 0 },
      { x0: 17, y0: 4, x1: 18, y1: 4, floor: 3, ceil: 0, floorH: 0.26, ceilH: 0 },
      // DEEP SUBTERRANEAN ROOT-CELLAR & WEIRD FUNGAL TUNNELS (-0.24m plunging to -1.68m!)
      { x0: 1, y0: 16, x1: 18, y1: 23, floor: 3, ceil: 2, floorH: -1.68, ceilH: -0.24, lightSpecial: 'dark' },
      // West Cellar Bulkhead Descent Stairs (-0.24m -> -1.44m, ceiling slopes down over your head!)
      { x0: 2, y0: 16, x1: 2, y1: 16, floor: 3, ceil: 2, floorH: -0.24, ceilH: 1.18 },
      { x0: 2, y0: 17, x1: 2, y1: 17, floor: 3, ceil: 2, floorH: -0.48, ceilH: 0.94 },
      { x0: 3, y0: 17, x1: 3, y1: 17, floor: 3, ceil: 2, floorH: -0.72, ceilH: 0.70 },
      { x0: 4, y0: 17, x1: 4, y1: 17, floor: 3, ceil: 2, floorH: -0.96, ceilH: 0.46 },
      { x0: 5, y0: 17, x1: 5, y1: 17, floor: 3, ceil: 2, floorH: -1.20, ceilH: 0.22 },
      { x0: 6, y0: 17, x1: 6, y1: 17, floor: 3, ceil: 2, floorH: -1.44, ceilH: -0.02 },
      // Flooded Subterranean Black-Water Cistern (-1.68m, shimmering eerie water!)
      { x0: 7, y0: 20, x1: 14, y1: 22, floor: 10, ceil: 2, floorH: -1.68, ceilH: -0.18, lightSpecial: 'pulse' },
      // Weird Low 0.64m Crouch-Crawl Root Tunnel (hold C to crawl underneath into Mycelium Shrine!)
      { x0: 4, y0: 21, x1: 4, y1: 21, floor: 3, ceil: 2, floorH: -1.68, ceilH: -1.04, lightSpecial: 'dark' },
      { x0: 2, y0: 19, x1: 5, y1: 20, floor: 10, ceil: 2, floorH: -1.68, ceilH: -0.22, lightSpecial: 'pulse' },
      // East Rear Escape Stairwell rising straight back up behind the Brass Shrine (-1.44m -> -0.04m -> +0.22m!)
      { x0: 15, y0: 21, x1: 15, y1: 22, floor: 3, ceil: 2, floorH: -1.44, ceilH: -0.02 },
      { x0: 16, y0: 22, x1: 16, y1: 22, floor: 3, ceil: 2, floorH: -1.44, ceilH: -0.02 },
      { x0: 16, y0: 21, x1: 16, y1: 21, floor: 3, ceil: 2, floorH: -1.24, ceilH: 0.18 },
      { x0: 16, y0: 20, x1: 16, y1: 20, floor: 3, ceil: 2, floorH: -1.00, ceilH: 0.42 },
      { x0: 16, y0: 19, x1: 16, y1: 19, floor: 3, ceil: 2, floorH: -0.76, ceilH: 0.66 },
      { x0: 16, y0: 18, x1: 16, y1: 18, floor: 3, ceil: 2, floorH: -0.52, ceilH: 0.90 },
      { x0: 16, y0: 17, x1: 16, y1: 17, floor: 3, ceil: 2, floorH: -0.28, ceilH: 1.14 },
      { x0: 16, y0: 16, x1: 16, y1: 16, floor: 3, ceil: 2, floorH: -0.04, ceilH: 1.38 },
    ],
    lifts: [
      { x0: 7, y0: 5, x1: 7, y1: 5, lowH: 0.22, highH: 0.52, speed: 0.42, autoCycle: false },
    ],
    rows: [
      '####################',
      '#....#SSSSSS###...##',
      '#.@t.#S.cYqS#..ti.##',
      '#....#SS?SSS#.....##',
      '#.j..B....i.1....vX#',
      '#....#S.w.hS#.....##',
      '^^..^^SSDDSS#.w.t.##',
      '#u......t...#p..V###',
      '#..T......T.####..##',
      '#....w....h.B.j..d##',
      '#CWC..o..a..#.....##',
      '#CpD..p.....D.....##',
      '#CsC.....u..#.G.G.##',
      '#ChC..t...7.#.VbR.##',
      '#CWC###...###.a.p.##',
      '#5.u.m..w.j.B..4..##',
      '##D#############D###',
      '#K......_______K.K##',
      '#KKKKKK..u.t.._K.K##',
      '#_k.5._.___I___K.K##',
      '#_.u.._...u..d_K.K##',
      '#___.___..o..._..K##',
      '#_t....._..u.....K##',
      '#_____.......d____##',
      '####################',
    ],
  },

  // ==========================================================================
  // E1M2: THE HUNTSMAN'S MILL (26x21 — NEW! Timber Sawmill, Millrace & Barn)
  // ==========================================================================
  {
    id: 'E1M2',
    shortName: 'MILL',
    name: 'E1M2: THE HUNTSMAN\'S MILL',
    story: 'You turned the Huntsman\'s Sawmill into kindling and cleared the floodgate. Ahead spans the fog-choked Tollbridge Chapel.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e1m2',
    floorTex: 'forest',
    ceilTex: 'wood',
    ambient: [0.50, 0.50, 0.68],
    fog: [12, 9, 20],
    fogDist: 15.0,
    startAngle: 0,
    parTime: 120,
    secretName: 'SMUGGLER\'S CANAL FLANK & BERSERK STASH!',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'silver',
        message: 'THE SAWMILL GROANS — HUNTSMEN & STALKERS STORM THE LOFT!',
        spawns: [{ type: 'huntsman', x: 17.5, y: 2.5 }, { type: 'stalker', x: 18.5, y: 6.5 }, { type: 'imp', x: 21.5, y: 5.5 }],
      },
    ],
    zones: [
      // Main Outdoor Logging Courtyard (0.0m, open storm sky)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // NW Elevated Logging Deck (+0.44m) + wide east & south stairs (+0.22m)
      { x0: 1, y0: 1, x1: 6, y1: 6, floor: 2, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 6, y0: 2, x1: 7, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 5, y0: 7, x1: 6, y1: 7, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      // Central Sunken Millrace Canal (-0.24m) with cobblestone bridges (0.0m)!
      { x0: 8, y0: 1, x1: 14, y1: 19, floor: 3, ceil: 0, floorH: -0.24, ceilH: 0, lightSpecial: 'dark' },
      { x0: 8, y0: 4, x1: 14, y1: 5, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 8, y0: 13, x1: 14, y1: 14, floor: 2, ceil: 0, floorH: 0.0, ceilH: 0 },
      // SW Huntsman's Bunkhouse & Ambush Barn (+0.22m, cozy 1.56m oak rafters)
      { x0: 1, y0: 9, x1: 7, y1: 19, floor: 2, ceil: 1, floorH: 0.22, ceilH: 1.56, lightSpecial: 'flicker' },
      { x0: 1, y0: 16, x1: 6, y1: 19, floor: 2, ceil: 1, floorH: 0.44, ceilH: 1.75 },
      // NE Two-Story Sawmill Workshop (+0.22m -> +0.46m raised loft, soaring 2.25m rafters!)
      { x0: 15, y0: 1, x1: 24, y1: 10, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.25 },
      { x0: 19, y0: 1, x1: 24, y1: 6, floor: 2, ceil: 1, floorH: 0.46, ceilH: 2.25, lightSpecial: 'flicker' },
      // SE Floodgate Courtyard & Raised Dam Exit Altar (+0.24m)
      { x0: 15, y0: 11, x1: 24, y1: 19, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 21, y0: 14, x1: 24, y1: 18, floor: 3, ceil: 0, floorH: 0.24, ceilH: 0 },
    ],
    lifts: [
      // Sawmill mechanical timber hoist (auto-cycles +0.22m <-> +0.48m!)
      { x0: 17, y0: 4, x1: 18, y1: 4, lowH: 0.22, highH: 0.48, speed: 0.36, autoCycle: true, dwell: 3.0 },
    ],
    rows: [
      '##########################',
      '#....t^...t...#CCWCCCCWCC#',
      '#.@..p^.......#C..p..ht.C#',
      '#.....^..w....#C.....R..C#',
      '#...j.........1........iC#',
      '#.....^....h..#C.w.....yC#',
      '#..a..^.......#C.m.V.h..C#',
      '#####..###....#CCDCCCCCCC#',
      '#..T.....#....#C.k..q.c.C#',
      '#CCWCCC..#.to.#CCCCCCCCCC#',
      '#Chp..C..#....#...j..t..##',
      '#C....C..#.w..#..w......##',
      '#C....D..#....#..o7.....##',
      '#C..w.D.......2.........##',
      '#C.m.VC..#.i..#..th.....##',
      '#CCDDCC..#....#.......v.##',
      '#C.b.NC..#.td.#..m..a...##',
      '#C.6p.C..#....#.....Yp.X##',
      '#C?CCCC..#.u..#...t..i..##',
      '#C4Ys.D..#.m..#...j.....##',
      '##########################',
    ],
  },

  // ==========================================================================
  // E1M3: THE TOLLBRIDGE CHAPEL (26x21 — NEW! Foggy Ford, Tollhouse & Belfry)
  // ==========================================================================
  {
    id: 'E1M3',
    shortName: 'CHAPEL',
    name: 'E1M3: THE TOLLBRIDGE CHAPEL',
    story: 'You paid the bridge toll in silver buckshot and left the belfry ringing. Beyond the cemetery gates lie the Ruins of the Blood Moon.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e1m2',
    floorTex: 'cobble',
    ceilTex: 'stone',
    ambient: [0.48, 0.48, 0.68],
    fog: [12, 10, 22],
    fogDist: 15.0,
    startAngle: 0,
    parTime: 125,
    secretName: 'CHAPEL SUNFIRE RELIQUARY (EARLY [5]!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'silver',
        message: 'THE CHAPEL BELLS TOLL — REAPERS & WRAITHS MATERIALIZE IN THE NAVE!',
        spawns: [{ type: 'reaper', x: 17.5, y: 10.5 }, { type: 'wraith', x: 21.5, y: 8.5 }, { type: 'stalker', x: 18.5, y: 12.5 }],
      },
    ],
    zones: [
      // Base outdoor canyon & banks (0.0m)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // West Approach & Tollhouse (+0.22m, bank x=7 steps smoothly at 0.0m)
      { x0: 1, y0: 8, x1: 6, y1: 11, floor: 1, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 1, x1: 6, y1: 7, floor: 2, ceil: 1, floorH: 0.22, ceilH: 1.95, lightSpecial: 'flicker' },
      // SW Guard Shed (+0.22m, cozy 1.72m timber roof) & Secret Smuggler Cache (0.0m, 1.68m)
      { x0: 1, y0: 12, x1: 6, y1: 14, floor: 2, ceil: 1, floorH: 0.22, ceilH: 1.72 },
      { x0: 1, y0: 15, x1: 6, y1: 19, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.68, lightSpecial: 'dark' },
      // Central Sunken Cobble River Ford (-0.22m) + Raised Bridge Deck (0.0m)!
      { x0: 8, y0: 1, x1: 13, y1: 19, floor: 3, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 8, y0: 9, x1: 13, y1: 11, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // East Soaring Stained-Glass Roadside Chapel (+0.22m, 2.65m cathedral vault!)
      { x0: 15, y0: 1, x1: 24, y1: 13, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.65, lightSpecial: 'pulse' },
      // Raised Chancel Altar (+0.46m, 2.65m vault!)
      { x0: 20, y0: 1, x1: 24, y1: 6, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.65, lightSpecial: 'pulse' },
      // SE Cemetery Courtyard (0.0m, open storm sky) & Raised Crypt Exit (+0.24m)
      { x0: 15, y0: 14, x1: 24, y1: 19, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 21, y0: 17, x1: 24, y1: 19, floor: 3, ceil: 0, floorH: 0.24, ceilH: 0 },
    ],
    lifts: [
      // Rising Belfry Chancel Platform (+0.22m <-> +0.48m!)
      { x0: 18, y0: 8, x1: 19, y1: 9, lowH: 0.22, highH: 0.48, speed: 0.34, autoCycle: true, dwell: 3.0 },
    ],
    rows: [
      '##########################',
      '#SSSSSS#......#SGGSGGGGGG#',
      '#Sb.q.S#..t...#SYeS..t..G#',
      '#S....S#...w..#S.fS.vR.yG#',
      '#S....S#...F..#S?SS.....G#',
      '#S.mhpS#......#S.VS....FG#',
      '#S.t..S#......#S.t....p.S#',
      '#SSSDSS#......#S..6.....S#',
      '#......^^^..^^^S..t.....G#',
      '#..t...........1........G#',
      '#.@..p.....o...1..Nk..h.G#',
      '#..j...........S..toV...G#',
      '#CCWCCC^^^..^^^S..m.a...S#',
      '#C.ph.D...w...#S....w...S#',
      '#C.m..C#..t...#SSSSS2SSSS#',
      '#CCDCCC#......#..t...j.i.#',
      '#C.k.sC#...d..#..d.....5.#',
      '#C.a.pC#......#..........#',
      '#C...7C#..m.p.#..p.m..vtX#',
      '#CCCCCC#......#..........#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E1M4: RUINS OF THE BLOOD MOON (22x17 — Classic Vaulted Crypt & Cloister)
  // ==========================================================================
  {
    id: 'E1M4',
    shortName: 'RUINS',
    name: 'E1M4: RUINS OF THE BLOOD MOON',
    story: 'The Blood Moon Crypt is now 100% monster-free and 400% more flammable. Ahead yawns the entrance to the Catacombs of the Briar.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e1m2',
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.46, 0.44, 0.64],
    fog: [14, 8, 24],
    fogDist: 14.0,
    startAngle: Math.PI / 2,
    parTime: 130,
    secretName: 'GRANDMA\'S SILVER BANDOLIER (+50% MAX AMMO!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'THE BLOOD MOON FLASHES — A PINCER AMBUSH SPRINGS IN THE CLOISTER!',
        spawns: [{ type: 'werewolf', x: 9.5, y: 7.5 }, { type: 'reaper', x: 16.5, y: 6.5 }, { type: 'stalker', x: 16.5, y: 4.5 }],
      },
    ],
    zones: [
      { x0: 1, y0: 1, x1: 5, y1: 4, floor: 3, ceil: 0, floorH: 0.48, ceilH: 0 },
      { x0: 1, y0: 5, x1: 5, y1: 5, floor: 3, ceil: 0, floorH: 0.24, ceilH: 0 },
      { x0: 6, y0: 1, x1: 13, y1: 4, floor: 3, ceil: 2, floorH: 0.48, ceilH: 1.9, lightSpecial: 'pulse' },
      { x0: 1, y0: 6, x1: 13, y1: 9, floor: 1, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 2, y0: 6, x1: 5, y1: 6, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 6, y0: 6, x1: 11, y1: 7, floor: 3, ceil: 0, floorH: 0.04, ceilH: 0 },
      { x0: 1, y0: 10, x1: 5, y1: 14, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 6, y0: 9, x1: 13, y1: 15, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.95, lightSpecial: 'flicker' },
      { x0: 8, y0: 11, x1: 11, y1: 13, floor: 3, ceil: 2, floorH: -0.28, ceilH: 1.95, lightSpecial: 'strobe' },
      { x0: 8, y0: 14, x1: 11, y1: 14, floor: 3, ceil: 2, floorH: 0.04, ceilH: 1.95 },
      { x0: 14, y0: 1, x1: 20, y1: 8, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.25, lightSpecial: 'pulse' },
      { x0: 16, y0: 2, x1: 19, y1: 4, floor: 3, ceil: 2, floorH: 0.50, ceilH: 2.25 },
      { x0: 14, y0: 9, x1: 20, y1: 15, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 18, y0: 9, x1: 20, y1: 11, floor: 3, ceil: 0, floorH: 0.26, ceilH: 0 },
    ],
    lifts: [
      { x0: 9, y0: 12, x1: 10, y1: 12, lowH: -0.28, highH: 0.16, speed: 0.34, autoCycle: true, dwell: 3.2 },
    ],
    rows: [
      '######################',
      '#SSSSSSKKKKKKKSSSSSSS#',
      '#S.@t.SK.&Yf.KS.t.v.S#',
      '#S....?...q..KS.....S#',
      '#S.j..SKKKKKKKS..r.VS#',
      '#^^..^^...t...2...R.S#',
      '#S..w...G.F.G.S.F.p.S#',
      '#S.....o......S.m.6.S#',
      '#Sd.....t..w..SS3SSSS#',
      '#SS..SSSSDDSSSS..t..S#',
      '#S..p.SK.q.VKS....NXS#',
      '#S..h.D..cN.KS..t...S#',
      '#S..a.SK....KS..7...S#',
      '#Si.5.SK...RKS..md..S#',
      '#S.m..SKv.YyKS..p.qeS#',
      '#SSSSSSKKKKKKKSSSSSSS#',
      '######################',
    ],
  },

  // ==========================================================================
  // E1M5: CATACOMBS OF THE BRIAR (26x21 — Subterranean 3-Key Mega-Crypt)
  // ==========================================================================
  {
    id: 'E1M5',
    shortName: 'CRYPTS',
    name: 'E1M5: CATACOMBS OF THE BRIAR',
    story: 'You blasted your way out of the sunken bone-pits and surfaced beneath the rotting eaves of the Abandoned Orphanage.',
    outdoor: false,
    hasLightning: false,
    musicMode: 'e1m3',
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.44, 0.42, 0.60],
    fog: [12, 7, 19],
    fogDist: 14.0,
    startAngle: 0,
    parTime: 150,
    secretName: 'BLOOD-MOON FURY IDOL (+50% FURY & FAST DASH!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'CATACOMB SEAL BROKEN — THE OSSUARY HONOR GUARD AWAKENS!',
        spawns: [{ type: 'werewolf', x: 12.5, y: 8.5 }, { type: 'knight', x: 12.5, y: 12.5 }, { type: 'wraith', x: 15.5, y: 10.5 }],
      },
    ],
    zones: [
      // Default vaulted crypt (0.0m, 2.05m stone ceiling)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.05 },
      // West Entry Hall (+0.24m)
      { x0: 1, y0: 7, x1: 6, y1: 13, floor: 3, ceil: 2, floorH: 0.24, ceilH: 1.95, lightSpecial: 'flicker' },
      // Central Soaring Ossuary Nave (-0.24m sunken floor, soaring 2.55m cathedral ceiling!)
      { x0: 7, y0: 6, x1: 17, y1: 14, floor: 3, ceil: 2, floorH: -0.24, ceilH: 2.55, lightSpecial: 'pulse' },
      // Raised Ossuary Entry & East/North/South Bridge Steps (0.0m)
      { x0: 7, y0: 9, x1: 8, y1: 11, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.55 },
      { x0: 16, y0: 9, x1: 17, y1: 11, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.55 },
      { x0: 11, y0: 6, x1: 13, y1: 7, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.55 },
      { x0: 11, y0: 13, x1: 13, y1: 14, floor: 3, ceil: 2, floorH: 0.0, ceilH: 2.55 },
      // North Brass Tomb Wing (+0.22m, 1.85m vault)
      { x0: 1, y0: 1, x1: 17, y1: 5, floor: 3, ceil: 2, floorH: 0.22, ceilH: 1.85, lightSpecial: 'dark' },
      // South Abyssal Bone-Warren & Deep Flooded Torture Tunnels (plunges -0.24m -> -1.44m underground!)
      { x0: 1, y0: 14, x1: 17, y1: 19, floor: 10, ceil: 2, floorH: -1.20, ceilH: 0.24, lightSpecial: 'strobe' },
      { x0: 8, y0: 14, x1: 16, y1: 14, floor: 3, ceil: 2, floorH: -0.24, ceilH: 1.56 },
      { x0: 8, y0: 15, x1: 16, y1: 15, floor: 3, ceil: 2, floorH: -0.56, ceilH: 1.12 },
      { x0: 8, y0: 16, x1: 16, y1: 16, floor: 3, ceil: 2, floorH: -0.88, ceilH: 0.72 },
      // East High Stained-Glass Reliquary (+0.24m -> +0.48m altar, 2.50m cathedral ceiling!)
      { x0: 18, y0: 7, x1: 24, y1: 16, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.50, lightSpecial: 'pulse' },
      { x0: 21, y0: 11, x1: 24, y1: 15, floor: 3, ceil: 2, floorH: 0.48, ceilH: 2.50 },
      // Deep Sunken SE Switch Blood-Vault (-1.44m deep, below ground zero!)
      { x0: 17, y0: 17, x1: 24, y1: 19, floor: 10, ceil: 2, floorH: -1.44, ceilH: -0.04, lightSpecial: 'pulse' },
      { x0: 17, y0: 18, x1: 17, y1: 18, floor: 3, ceil: 2, floorH: -1.32, ceilH: 0.14 },
      // NE Ruby Ascent Exit Crypt (+0.24m -> +0.46m)
      { x0: 18, y0: 1, x1: 24, y1: 6, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.15 },
      { x0: 22, y0: 1, x1: 24, y1: 4, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.15 },
    ],
    lifts: [
      // Central Ossuary twin rising burial platforms (-0.24m <-> +0.20m)
      { x0: 11, y0: 9, x1: 13, y1: 11, lowH: -0.24, highH: 0.20, speed: 0.34, autoCycle: true, dwell: 3.0 },
    ],
    rows: [
      '##########################',
      '#KKKKKKK#KKKKKKKK#KKGGKKK#',
      '#Kb.q.cK#K.t..h.K#K.t.N.X#',
      '#K..N..D..d.....K#K.....K#',
      '#K.m.VtK#K....iVK#K.mdp.K#',
      '#KKKK$KK#KKKDDKKK#KK3KKKK#',
      '#KKKKKKK#K..t...K#K..5..K#',
      '#KKKKKKK#K.G..G.K#K..t..K#',
      '#K...t.K#K.F..i.K#K.R...K#',
      '#K.@...D.........2..N...K#',
      '#K..p..D...ok....2......G#',
      '#K.a.t.K#K.R..h.K#K.....G#',
      '#K..6..K#K.G..G.K#K..v.rG#',
      '#KKKKKKK#K..t...K#K..t..G#',
      '#_.*YR._#KKK11KKK#K.p.qFK#',
      '#__?____#K..u...K#K.m.V.K#',
      '#_.y..vD.....d.._#_______#',
      '#_.t..._#_..o..7_#_4e.k._#',
      '#_.m.p._#_.t.Rq.=...aYz._#',
      '#_______#________#_______#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E1M6: THE ABANDONED ORPHANAGE (26x21 — NEW! Gothic Asylum & Coal Cellar)
  // ==========================================================================
  {
    id: 'E1M6',
    shortName: 'ASYLUM',
    name: 'E1M6: THE ABANDONED ORPHANAGE',
    story: 'Every haunted ward is cleared and the coal cellar is smoking. Ahead rises the iron curtain of the Briarwatch Fortress.',
    outdoor: false,
    hasLightning: false,
    musicMode: 'e1_fortress',
    floorTex: 'wood',
    ceilTex: 'wood',
    ambient: [0.46, 0.40, 0.54],
    fog: [15, 7, 16],
    fogDist: 14.0,
    startAngle: 0,
    parTime: 150,
    secretName: 'MATRON\'S CONFISCATED ARMORY (EARLY CRANK-GUN [6]!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'THE BOILER ROOM SCREAMS — NIGHTMARES SURGE INTO THE WARD!',
        spawns: [{ type: 'werewolf', x: 10.5, y: 15.5 }, { type: 'wraith', x: 14.5, y: 15.5 }, { type: 'stalker', x: 12.5, y: 14.5 }],
      },
    ],
    zones: [
      // Default ward interior (0.0m, 2.20m timber ceiling)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.20 },
      // West Reception Lobby (0.0m, 2.10m)
      { x0: 1, y0: 8, x1: 6, y1: 12, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.10 },
      // Grand Central Ward Spine (0.0m, soaring 2.50m rafters!)
      { x0: 7, y0: 7, x1: 18, y1: 13, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.50, lightSpecial: 'flicker' },
      // NW Matron's Study & Library (+0.22m, 2.00m)
      { x0: 1, y0: 1, x1: 11, y1: 6, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.00 },
      // NE Stained-Glass Infirmary Chapel (+0.24m -> +0.46m altar, soaring 2.55m!)
      { x0: 13, y0: 1, x1: 24, y1: 6, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.55, lightSpecial: 'pulse' },
      { x0: 20, y0: 1, x1: 24, y1: 5, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.55 },
      // SW Secret Linen Storeroom (+0.22m, 1.85m)
      { x0: 1, y0: 14, x1: 5, y1: 19, floor: 2, ceil: 1, floorH: 0.22, ceilH: 1.85 },
      // South Sunken Coal Cellar & Boiler Vault (-0.24m, low 1.56m stone vault!)
      { x0: 7, y0: 14, x1: 17, y1: 19, floor: 3, ceil: 2, floorH: -0.24, ceilH: 1.56, lightSpecial: 'strobe' },
      // SE Secret Reliquary Cache (0.0m, 1.85m)
      { x0: 19, y0: 14, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.85 },
      // East Ruby Exit Cloister (+0.24m, 2.35m)
      { x0: 19, y0: 8, x1: 24, y1: 12, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.35 },
    ],
    lifts: [
      // Central Ward Dumbwaiter / Coal Lift (0.0m <-> +0.42m!)
      { x0: 12, y0: 9, x1: 13, y1: 11, lowH: 0.0, highH: 0.42, speed: 0.34, autoCycle: true, dwell: 3.0 },
    ],
    rows: [
      '##########################',
      '#LLWLLLLLLLL#GGGGGGGGGGGG#',
      '#Lb.q..h..tL#G.t...R..v.yG',
      '#L.....w...L#G..........G#',
      '#L.m.dp..V.L#G.m..pF.t..G#',
      '#L....t..i.L#G..N..V....G#',
      '#LLLLLLLLL.L#GGG.GGGGGGGG#',
      '#MMMMMMMMMDMMMMM1MMMMMMMM#',
      '#M...tM..t........tM..tFM#',
      '#M.@..D..d...k..w..3....M#',
      '#M..p.D.....o......3..N.X#',
      '#M.a..M..h...6...h.M..m.M#',
      '#MMDMMM..t........tMMM?MM#',
      '#M.k..MKKKKK22KKKKKM9n.qM#',
      '#M..c.MK..t....t..KM.a.qM#',
      '#M.p.mMK..N..z....KM..p.M#',
      '#M..5.MK....o.....KMv...M#',
      '#M.t..MK..R...v...KM..t.M#',
      '#M.q..MK.r.m..p.t.KM.eY.M#',
      '#MMMMMMKKKKKKKKKKKKMMMMMM#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E1M7: THE BRIARWATCH FORTRESS (28x23 — NEW! Massive 3-Key Stone Citadel!)
  // ==========================================================================
  {
    id: 'E1M7',
    shortName: 'CITADEL',
    name: 'E1M7: THE BRIARWATCH FORTRESS',
    story: 'You shattered the Briarwatch garrison and raised the inner portcullis. Ahead sprawl the storm-swept grounds of the Moonlit Estate.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e1_fortress',
    floorTex: 'cobble',
    ceilTex: 'stone',
    ambient: [0.48, 0.46, 0.68],
    fog: [12, 8, 22],
    fogDist: 16.0,
    startAngle: -Math.PI / 2,
    parTime: 165,
    secretName: 'CRIMSON VELVET LINING (+25 MAX HP & ARMOR!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'ruby',
        message: 'CITADEL WAR HORNS BLARE — GARRISON REINFORCEMENTS SURGE IN!',
        spawns: [{ type: 'knight', x: 13.5, y: 11.5 }, { type: 'reaper', x: 11.5, y: 13.5 }, { type: 'wraith', x: 16.5, y: 11.5 }],
      },
    ],
    zones: [
      // Base Outer Bailey Courtyard (0.0m, open storm sky)
      { x0: 1, y0: 1, x1: 26, y1: 21, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // South Barbican Spawn Rampart (+0.44m) + Grand Steps (+0.22m -> 0.0m)
      { x0: 8, y0: 18, x1: 19, y1: 21, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 8, y0: 17, x1: 19, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      // Central Sunken Keep Moat & War Courtyard (-0.24m) with north/south landings (0.0m)
      { x0: 9, y0: 9, x1: 18, y1: 15, floor: 3, ceil: 0, floorH: -0.24, ceilH: 0, lightSpecial: 'dark' },
      { x0: 12, y0: 8, x1: 15, y1: 9, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 12, y0: 15, x1: 15, y1: 16, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // SW Bastion Tower (+0.22m, 2.05m stone roof) + smooth door step (+0.22m)
      { x0: 1, y0: 16, x1: 7, y1: 21, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      // SW Secret Armory Cache (+0.22m, 1.85m)
      { x0: 1, y0: 12, x1: 6, y1: 15, floor: 3, ceil: 2, floorH: 0.22, ceilH: 1.85 },
      // SE Garrison Barracks (+0.22m, 2.05m stone roof)
      { x0: 20, y0: 16, x1: 26, y1: 21, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      // West Brass-Locked Citadel Armory (+0.24m -> +0.46m loft, 2.25m ceiling)
      { x0: 1, y0: 1, x1: 6, y1: 10, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.25 },
      { x0: 1, y0: 1, x1: 5, y1: 4, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.25 },
      // East Silver-Locked Stained-Glass War Hall (+0.24m -> +0.46m dais, soaring 2.55m!)
      { x0: 21, y0: 1, x1: 26, y1: 14, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.55, lightSpecial: 'pulse' },
      { x0: 22, y0: 1, x1: 26, y1: 4, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.55 },
      // North Ruby-Locked Inner Keep & Citadel Exit (+0.24m -> +0.48m altar, soaring 2.65m!)
      { x0: 9, y0: 1, x1: 18, y1: 7, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.65, lightSpecial: 'pulse' },
      { x0: 11, y0: 1, x1: 16, y1: 4, floor: 3, ceil: 2, floorH: 0.48, ceilH: 2.65 },
    ],
    lifts: [
      // Central War Courtyard Twin Hydraulic Bridge Lift (-0.24m <-> +0.24m!)
      { x0: 13, y0: 11, x1: 14, y1: 12, lowH: -0.24, highH: 0.24, speed: 0.34, autoCycle: true, dwell: 3.2 },
    ],
    crushers: [
      // Inner Keep Spiked Iron Gatehouse Crusher!
      { x0: 12, y0: 5, x1: 15, y1: 5, highH: 2.55, lowH: 0.44, speed: 1.38, dwell: 1.3 },
    ],
    rows: [
      '############################',
      '#SSSSSS##SSGGGGGSSS##GGGGG##',
      '#Sy.e.S##S.t.X..t.S##G.t.rG#',
      '#S..v.S##S..N..v..S##G.E..G#',
      '#S.m.nS##S........S##G....G#',
      '#S....S##S.p....q.S##G.R..G#',
      '#S.R..S##S..t.VF..S##G.mopG#',
      '#S..N.S##SSSS33SSSS##G..h.G#',
      '#S..p.S#..d......d..#G..t.G#',
      '#S.t..1...t......t...2.i..G#',
      '#SSSSSS#..w..o...w..#G..w.G#',
      '#SSSSSS#.....k......#GGGDGG#',
      '#SY.%RS#..F......F..#G.e.kG#',
      '#S.e.qS#..t..o...t..#G.a.qG#',
      '#S.a.6S#..h......h..#GGGGGG#',
      '#SSS?SS#.....7......#SSSSSS#',
      '#S..t.S#^^........^^#S.t..S#',
      '#S.w..S#..j......j..#S..h.S#',
      '#S....S#............#S....S#',
      '#S.h..D......p......D..N..S#',
      '#Sb.m.S#..q..@..m...#S5mVpS#',
      '#SSSSSS#....t..t....#SSSSSS#',
      '############################',
    ],
  },

  // ==========================================================================
  // E1M8: THE MOONLIT ESTATE (26x21 — Manor Gardens, Hedge Maze & Gatehouse)
  // ==========================================================================
  {
    id: 'E1M8',
    shortName: 'ESTATE',
    name: 'E1M8: THE MOONLIT ESTATE',
    story: 'The hedge maze is mulched and the outer estate gates stand wide open. Only Grandma\'s Manor—and whatever is wearing her nightgown—remains.',
    outdoor: true,
    hasLightning: true,
    musicMode: 'e1_fortress',
    floorTex: 'forest',
    ceilTex: 'stone',
    ambient: [0.50, 0.48, 0.70],
    fog: [12, 8, 22],
    fogDist: 15.5,
    startAngle: -Math.PI / 2,
    parTime: 160,
    secretName: 'ESTATE SIEGE VAULT (EARLY MORTAR [7]!)',
    bossRequired: false,
    ambushes: [
      {
        trigger: 'brass',
        message: 'THE HEDGE MAZE CLOSES IN — STALKER & PACK PINCER!',
        spawns: [{ type: 'stalker', x: 6.5, y: 11.5 }, { type: 'huntsman', x: 6.5, y: 8.5 }, { type: 'wolf', x: 4.5, y: 12.5 }],
      },
    ],
    zones: [
      // Main Outdoor Manor Grounds (0.0m, open storm sky)
      { x0: 1, y0: 1, x1: 24, y1: 19, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // South Raised Carriage Overlook (+0.44m) + steps (+0.22m)
      { x0: 8, y0: 15, x1: 17, y1: 19, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 10, y0: 14, x1: 15, y1: 14, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      // Central Sunken Moonlit Fountain Plaza (-0.22m) with central dais & north/south landings (0.0m)
      { x0: 8, y0: 6, x1: 17, y1: 13, floor: 1, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 11, y0: 8, x1: 14, y1: 11, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 11, y0: 6, x1: 14, y1: 7, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 10, y0: 13, x1: 15, y1: 13, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // West Claw-Marked Hedge Maze (0.0m, mossy forest floor!) + smooth threshold step to South Overlook (+0.22m)
      { x0: 1, y0: 7, x1: 7, y1: 19, floor: 0, ceil: 0, floorH: 0.0, ceilH: 0, lightSpecial: 'dark' },
      { x0: 7, y0: 16, x1: 7, y1: 16, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      // NW Stone Guardhouse Armory (+0.22m -> +0.46m, 2.05m vaulted roof)
      { x0: 1, y0: 1, x1: 7, y1: 6, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05, lightSpecial: 'flicker' },
      { x0: 1, y0: 1, x1: 4, y1: 4, floor: 3, ceil: 2, floorH: 0.46, ceilH: 2.05 },
      // East Stained-Glass Conservatory (+0.24m, soaring 2.35m roof!) + east plaza step (0.0m)
      { x0: 18, y0: 7, x1: 24, y1: 19, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.35, lightSpecial: 'pulse' },
      { x0: 17, y0: 6, x1: 18, y1: 6, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // NE Manor Approach Gatehouse (+0.22m -> +0.46m Exit Steps)
      { x0: 8, y0: 1, x1: 24, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 19, y0: 6, x1: 24, y1: 6, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 11, y0: 1, x1: 14, y1: 3, floor: 3, ceil: 0, floorH: 0.46, ceilH: 0 },
      // Paired Blood-Moon Estate Flanking Teleport Runes (Conservatory <-> Hedge Maze!)
      { x0: 20, y0: 18, x1: 20, y1: 18, floor: 9, ceil: 2, floorH: 0.24, ceilH: 2.35 },
      { x0: 6, y0: 8, x1: 6, y1: 8, floor: 9, ceil: 0, floorH: 0.0, ceilH: 0 },
    ],
    lifts: [
      // Central Moonlit Fountain Hydraulic Platform (0.0m <-> +0.42m!)
      { x0: 12, y0: 9, x1: 13, y1: 10, lowH: 0.0, highH: 0.42, speed: 0.34, autoCycle: true, dwell: 3.4 },
    ],
    teleporters: [
      { x: 20, y: 18, destX: 6.5, destY: 9.5, destAngle: 0 },
      { x: 6, y: 8, destX: 21.5, destY: 18.5, destAngle: -Math.PI / 2 },
    ],
    rows: [
      '##########################',
      '#SSSSSSS#SSGGXGGSS#SSSSSS#',
      '#Sr.e.ES#S.t...t.S#SYl9kS#',
      '#S.....S#S..v.R..S#S..q.S#',
      '#SNm.p.S#S...o...S#S?SSSS#',
      '#SS2SSSS#SSS33SSSS#S..5.S#',
      '#..t.z..#....t.......h..S#',
      '#BB#BB..#..d...d..#SS1SSS#',
      '#..w.#..#.t.....t.#G.t..G#',
      '#.#..#..#...F.i...#G..R.G#',
      '#.#b.#.......k....#G....G#',
      '#.##B#..#..h.o.h..#G..F.G#',
      '#..p.#..#.t.....t.#G.d.yG#',
      '#..T.#..#..w...w..#G.mVpG#',
      '###..###^^.......^^GGGGGG#',
      '#..j.m.#..j.....j.#C.a.qC#',
      '#..d...D.....@....D..N..C#',
      '#..a.p.#..p..t..q.#C6p.mC#',
      '#D#BB###....7.....#C..V.C#',
      '#k..e.m#...t...t..#CCCCCC#',
      '##########################',
    ],
  },

  // ==========================================================================
  // E1M9: GRANDMA'S MANOR — GRAND FINALE (26x21 — Expanded 2-Key Boss Manor!)
  // ==========================================================================
  {
    id: 'E1M9',
    shortName: 'MANOR',
    name: 'E1M9: GRANDMA\'S MANOR',
    story: 'Grandma is safe and the Big Bad Wolf is now a tasteful centerpiece rug!',
    outdoor: false,
    hasLightning: false,
    musicMode: 'e1m3',
    floorTex: 'wood',
    ceilTex: 'wood',
    ambient: [0.56, 0.44, 0.48],
    fog: [18, 7, 13],
    fogDist: 14.0,
    startAngle: 0,
    parTime: 180,
    secretName: 'GRANDMA\'S WINE-CELLAR BOSS ARSENAL!',
    bossRequired: true,
    bossDoor: '19,18',
    ambushes: [
      {
        trigger: 'ruby',
        message: 'THE MANOR LIGHTS FLICKER — THE WOLF\'S ROYAL HONOR GUARD APPEARS!',
        spawns: [{ type: 'werewolf', x: 12.5, y: 10.5 }, { type: 'reaper', x: 15.5, y: 9.5 }, { type: 'knight', x: 10.5, y: 7.5 }],
      },
    ],
    zones: [
      // Soaring 2.45m Grand Central Foyer (x=7..18)
      { x0: 7, y0: 1, x1: 18, y1: 12, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.45, lightSpecial: 'flicker' },
      // West Entry Vestibule & Formal Dining Hall (+0.22m, 2.05m ceiling)
      { x0: 1, y0: 1, x1: 6, y1: 11, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.05 },
      // Sunken Stone Wine Cellar & Secret Armory (-0.26m, low 1.56m stone vault!)
      { x0: 1, y0: 12, x1: 6, y1: 19, floor: 3, ceil: 2, floorH: -0.26, ceilH: 1.56, lightSpecial: 'dark' },
      { x0: 1, y0: 12, x1: 6, y1: 12, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.80 },
      { x0: 6, y0: 16, x1: 6, y1: 16, floor: 3, ceil: 2, floorH: -0.12, ceilH: 1.95 },
      // East Raised Library & Two-Tier Gallery (+0.24m -> +0.46m, 2.25m ceiling)
      { x0: 19, y0: 1, x1: 24, y1: 13, floor: 2, ceil: 1, floorH: 0.24, ceilH: 2.25 },
      { x0: 21, y0: 6, x1: 24, y1: 11, floor: 2, ceil: 1, floorH: 0.46, ceilH: 2.25 },
      // GRANDMA'S GRAND PARLOR BOSS ARENA (Soaring 2.70m rafters + raised +0.28m boss dais!)
      { x0: 7, y0: 13, x1: 18, y1: 19, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.70, lightSpecial: 'pulse' },
      { x0: 11, y0: 15, x1: 14, y1: 18, floor: 2, ceil: 1, floorH: 0.28, ceilH: 2.70 },
      // Grandma's Raised Sanctuary Alcove (+0.24m)
      { x0: 19, y0: 14, x1: 24, y1: 19, floor: 2, ceil: 1, floorH: 0.24, ceilH: 2.15 },
      // GRANDMA'S FORBIDDEN DEEP SUB-CELLAR TUNNELS (-0.36m plunging to -1.92m below the Manor!)
      { x0: 1, y0: 20, x1: 24, y1: 26, floor: 3, ceil: 2, floorH: -1.92, ceilH: -0.46, lightSpecial: 'dark' },
      { x0: 3, y0: 20, x1: 3, y1: 20, floor: 3, ceil: 2, floorH: -0.36, ceilH: 1.08 },
      { x0: 3, y0: 21, x1: 3, y1: 21, floor: 3, ceil: 2, floorH: -0.60, ceilH: 0.84 },
      { x0: 4, y0: 21, x1: 4, y1: 21, floor: 3, ceil: 2, floorH: -0.84, ceilH: 0.60 },
      { x0: 5, y0: 21, x1: 5, y1: 21, floor: 3, ceil: 2, floorH: -1.08, ceilH: 0.36 },
      { x0: 6, y0: 21, x1: 6, y1: 21, floor: 3, ceil: 2, floorH: -1.32, ceilH: 0.12 },
      { x0: 7, y0: 21, x1: 7, y1: 21, floor: 3, ceil: 2, floorH: -1.56, ceilH: -0.12 },
      { x0: 8, y0: 21, x1: 8, y1: 21, floor: 3, ceil: 2, floorH: -1.80, ceilH: -0.36 },
      // Flooded Subterranean Manor Cistern (-1.92m, shimmering black water!)
      { x0: 7, y0: 24, x1: 15, y1: 25, floor: 10, ceil: 2, floorH: -1.92, ceilH: -0.42, lightSpecial: 'pulse' },
      // Weird 0.64m Crouch-Crawl Root Pipe into Alchemist's Sub-Cellar Vault!
      { x0: 4, y0: 25, x1: 4, y1: 25, floor: 3, ceil: 2, floorH: -1.92, ceilH: -1.28, lightSpecial: 'dark' },
      { x0: 2, y0: 23, x1: 5, y1: 24, floor: 10, ceil: 2, floorH: -1.92, ceilH: -0.48, lightSpecial: 'pulse' },
      { x0: 17, y0: 22, x1: 23, y1: 25, floor: 10, ceil: 2, floorH: -1.92, ceilH: -0.42, lightSpecial: 'pulse' },
    ],
    lifts: [
      // Foyer Grand Service Lift (auto-cycles 0.0m <-> +0.42m overlooking the foyer!)
      { x0: 12, y0: 5, x1: 13, y1: 5, lowH: 0.0, highH: 0.42, speed: 0.36, autoCycle: true, dwell: 3.2 },
    ],
    rows: [
      '##########################',
      '#MMWMMMWMMMMMMMMMMWMMMWMM#',
      '#M.@t.D....h..F....1..t.M#',
      '#M.p..M..t......t..M.i..M#',
      '#M.q..M.....o......M..e.M#',
      '#MMDMMM.....k......MMMDMM#',
      '#L....D.....N......D...LM#',
      '#L..N.M..m......p..M.R.LM#',
      '#L.b..M.....t......M..rLM#',
      '#L..p.M..R......d..M.avLM#',
      '#LM?MMM............MMDMLM#',
      '#M9kJeM............M.f.eM#',
      '#M..a.MMMMMM33MMMMMM.m.pM#',
      '#MMDMMM.t........t.MMMMMM#',
      '#M.m..M..m..p..q...M....M#',
      '#M....M.....Z......M.t..M#',
      '#M.d..D.....6...o..M....M#',
      '#M.p.VM.....t......I..g.M#',
      '#M.q.4M.t........t.D..tXM#',
      '#M5a.eM..m..p..e...M..Y.M#',
      '#MMDMMMMMMMMMMMMMMMMMMWMM#',
      '#KK.......______________##',
      '#KKKKKKKK..u..t..d.._u.._#',
      '#_6.7._._.I______..._..k_#',
      '#_.u.._...u..o.._...N.V._#',
      '#___.___...u...z.....t.._#',
      '#_t......_______________##',
      '##########################',
    ],
  },

  // ==========================================================================
  // EPISODES 2–5: WITCH'S MIRE, FROZEN SPIRE, CLOUD KEEP & ASHEN HELL!
  // ==========================================================================
  ...EP2_RAW_LEVELS,
  ...EP3_RAW_LEVELS,
  ...EP4_RAW_LEVELS,
  ...EP5_RAW_LEVELS,

  // ==========================================================================
  // ARENA: BLOOD MOON HORDE COLOSSEUM (19x19 — Endless Wave Survival!)
  // ==========================================================================
  {
    id: 'ARENA',
    shortName: 'ARENA',
    name: 'BLOOD MOON HORDE ARENA',
    story: 'How long can Red hold the Blood Moon Colosseum?',
    outdoor: true,
    hasLightning: true,
    isArena: true,
    skyTex: 'inferno',
    musicMode: 'e2_oven',
    floorTex: 'cobble',
    ceilTex: 'stone',
    ambient: [0.52, 0.46, 0.68],
    fog: [16, 8, 22],
    fogDist: 16.0,
    startAngle: -Math.PI / 2,
    bossRequired: false,
    zones: [
      { x0: 1, y0: 1, x1: 17, y1: 17, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 1, y0: 1, x1: 5, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 1, x1: 4, y1: 4, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 13, y0: 1, x1: 17, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 14, y0: 1, x1: 17, y1: 4, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 1, y0: 13, x1: 5, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 14, x1: 4, y1: 17, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 13, y0: 13, x1: 17, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 14, y0: 14, x1: 17, y1: 17, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 6, y0: 6, x1: 12, y1: 12, floor: 3, ceil: 0, floorH: -0.20, ceilH: 0 },
      { x0: 8, y0: 8, x1: 10, y1: 10, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 9, y0: 6, x1: 9, y1: 7, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 9, y0: 11, x1: 9, y1: 12, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 6, y0: 9, x1: 7, y1: 9, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 11, y0: 9, x1: 12, y1: 9, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
    ],
    lifts: [
      { x0: 8, y0: 8, x1: 10, y1: 10, lowH: 0.0, highH: 0.44, speed: 0.3, autoCycle: true, dwell: 3.6 },
    ],
    arenaSpawns: [
      { x: 9.5, y: 2.5 },
      { x: 2.5, y: 9.5 },
      { x: 16.5, y: 9.5 },
      { x: 9.5, y: 16.5 },
      { x: 2.5, y: 2.5 },
      { x: 16.5, y: 2.5 },
      { x: 2.5, y: 16.5 },
      { x: 16.5, y: 16.5 },
    ],
    arenaBarrels: [
      { x: 6.5, y: 6.5 },
      { x: 12.5, y: 6.5 },
      { x: 6.5, y: 12.5 },
      { x: 12.5, y: 12.5 },
    ],
    rows: [
      '####SSGGSSSGGSS####',
      '#....t.......t....#',
      '#.m.............p.#',
      '#...j.........j...#',
      'S..^^.........^^..S',
      'S.....6.....7.....S',
      'G.....o.....o.....G',
      'G..t...........t..G',
      'S.......t.t.......S',
      'S..p.....k.....q..S',
      'S.......t.t.......S',
      'G..t...........t..G',
      'G.....o.....o.....G',
      'S.....V.....V.....S',
      'S..^^.........^^..S',
      '#...j.........j...#',
      '#.p......@......m.#',
      '#....t.......t....#',
      '####SSGGSSSGGSS####',
    ],
  },
];

export function getFloorHeight(level, x, y) {
  const mx = Math.floor(x);
  const my = Math.floor(y);
  if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) return 0;
  return level.floorHGrid[my][mx];
}

export function getCeilHeight(level, x, y) {
  const mx = Math.floor(x);
  const my = Math.floor(y);
  if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) return null;
  if ((level.ceilGrid?.[my]?.[mx] || 0) === 0) return null;
  return level.ceilHGrid[my][mx];
}

export function parseLevel(index) {
  const raw = RAW_LEVELS[index];
  const h = raw.rows.length;
  const w = raw.rows[0].length;
  const grid = [];
  const doors = new Map();
  const secrets = new Set();
  const enemies = [];
  const pickups = [];
  const props = [];
  const barrels = [];
  const staticLights = [];
  let startX = 2.5;
  let startY = 2.5;
  let nextId = 1;

  for (let y = 0; y < h; y++) {
    const rowStr = raw.rows[y];
    const row = [];
    for (let x = 0; x < w; x++) {
      const ch = rowStr[x] || '#';
      if (ch === '@') {
        startX = x + 0.5;
        startY = y + 0.5;
        row.push(0);
      } else if (ch in WALL_CHAR_MAP) {
        const tile = WALL_CHAR_MAP[ch];
        row.push(tile);
        if ((tile >= 10 && tile <= 13) || tile === 25) {
          const lock = tile === 11 ? 'brass' : tile === 12 ? 'silver' : tile === 13 ? 'ruby' : tile === 25 ? 'switch' : null;
          // Authentic DOOM Vertical-Rising Iron Gates for locked/switch portals; Wolf3D horizontal timber doors for 'D'!
          const style = (tile === 11 || tile === 12 || tile === 13 || tile === 25) ? 'vertical' : 'horizontal';
          doors.set(`${x},${y}`, {
            x, y, tile, lock, style, open: 0, state: 'closed', timer: 0,
          });
        } else if (tile === 15) {
          secrets.add(`${x},${y}`);
        } else if (tile === 23) {
          staticLights.push({ x: x + 0.5, y: y + 0.5, r: 1.1, g: 0.28, b: 0.35, radius: 3.0, intensity: 0.65, flicker: 0.1 });
        } else if (tile === 20) {
          staticLights.push({ x: x + 0.5, y: y + 0.5, r: 1.25, g: 0.45, b: 0.18, radius: 3.4, intensity: 0.58, flicker: 0.12 });
        } else if (tile === 4) {
          staticLights.push({ x: x + 0.5, y: y + 0.5, r: 1.15, g: 0.72, b: 0.28, radius: 4.0, intensity: 0.72, flicker: 0.08 });
        } else if (tile === 6) {
          staticLights.push({ x: x + 0.5, y: y + 0.5, r: 1.05, g: 0.35, b: 0.62, radius: 4.2, intensity: 0.7, flicker: 0.05 });
        } else if (tile === 14) {
          staticLights.push({ x: x + 0.5, y: y + 0.5, r: 1.25, g: 0.55, b: 0.38, radius: 4.8, intensity: 0.9, flicker: 0.14 });
        }
      } else if (ch in ENTITY_CHARS) {
        const spec = ENTITY_CHARS[ch];
        row.push(0);
        const ex = x + 0.5;
        const ey = y + 0.5;
        if (spec.kind === 'enemy') {
          enemies.push({ id: nextId++, type: spec.type, x: ex, y: ey });
        } else if (spec.kind === 'pickup') {
          pickups.push({ id: nextId++, type: spec.type, x: ex, y: ey, collected: false });
          if (spec.type.startsWith('key_') || spec.type.startsWith('weapon_')) {
            const col = spec.type === 'key_brass' ? [1.1, 0.85, 0.3]
              : spec.type === 'key_silver' ? [0.75, 0.9, 1.15]
              : spec.type === 'key_ruby' ? [1.2, 0.25, 0.35]
              : [1.0, 0.82, 0.45];
            staticLights.push({ x: ex, y: ey, r: col[0], g: col[1], b: col[2], radius: 2.8, intensity: 0.55, flicker: 0.06, pickupId: nextId - 1 });
          }
        } else if (spec.kind === 'barrel') {
          barrels.push({ id: nextId++, x: ex, y: ey, hp: 45, alive: true });
        } else if (spec.kind === 'prop') {
          props.push({
            id: nextId++,
            type: spec.type,
            x: ex,
            y: ey,
            solid: !!spec.solid,
            light: !!spec.light,
          });
          if (spec.type === 'torch') {
            staticLights.push({ x: ex, y: ey, r: 1.35, g: 0.72, b: 0.24, radius: 5.2, intensity: 1.05, flicker: 0.22 });
          } else if (spec.type === 'pumpkin') {
            staticLights.push({ x: ex, y: ey, r: 1.15, g: 0.58, b: 0.18, radius: 3.6, intensity: 0.72, flicker: 0.14 });
          }
        }
      } else {
        row.push(0);
      }
    }
    grid.push(row);
  }

  for (const door of doors.values()) {
    const { x, y } = door;
    const solidW = x > 0 && grid[y][x - 1] !== 0;
    const solidE = x < w - 1 && grid[y][x + 1] !== 0;
    const solidN = y > 0 && grid[y - 1][x] !== 0;
    const solidS = y < h - 1 && grid[y + 1][x] !== 0;
    door.orient = (solidW || solidE) && !(solidN && solidS) ? 'EW' : 'NS';
    door.slideDir = 1;
    door.partner = null;
    door.everOpened = false;
  }

  for (const door of doors.values()) {
    const rightKey = `${door.x + 1},${door.y}`;
    const downKey = `${door.x},${door.y + 1}`;
    if (door.orient === 'EW' && doors.has(rightKey)) {
      const mate = doors.get(rightKey);
      if (mate.orient === 'EW') {
        door.partner = rightKey;
        mate.partner = `${door.x},${door.y}`;
        door.slideDir = -1;
        mate.slideDir = 1;
      }
    } else if (door.orient === 'NS' && doors.has(downKey)) {
      const mate = doors.get(downKey);
      if (mate.orient === 'NS') {
        door.partner = downKey;
        mate.partner = `${door.x},${door.y}`;
        door.slideDir = -1;
        mate.slideDir = 1;
      }
    }
  }

  const defaultCeilCode = raw.outdoor ? 0 : (raw.ceilTex === 'stone' ? 2 : 1);
  const defaultCeilH = raw.outdoor ? 0 : 2.1;
  const { floorGrid, ceilGrid, floorHGrid, ceilHGrid, lightSpecialGrid } = buildSectorGrids(w, h, defaultCeilCode, defaultCeilH, raw.zones);

  const lifts = (raw.lifts || []).map((lf, idx) => ({
    id: idx + 1,
    x0: lf.x0,
    y0: lf.y0,
    x1: lf.x1,
    y1: lf.y1,
    lowH: lf.lowH,
    highH: lf.highH,
    curH: lf.lowH,
    speed: lf.speed || 0.35,
    autoCycle: !!lf.autoCycle,
    dwell: lf.dwell || 3.0,
    state: lf.autoCycle ? 'rising' : 'low',
    waitTimer: lf.autoCycle ? 1.5 : 0,
  }));

  const crushers = (raw.crushers || []).map((cr, idx) => {
    for (let cy = cr.y0; cy <= cr.y1; cy++) {
      for (let cx = cr.x0; cx <= cr.x1; cx++) {
        if (cy >= 0 && cy < h && cx >= 0 && cx < w) {
          ceilGrid[cy][cx] = 3; // Spiked caution-striped iron crusher ceiling!
          ceilHGrid[cy][cx] = cr.highH;
        }
      }
    }
    return {
      id: idx + 1,
      x0: cr.x0,
      y0: cr.y0,
      x1: cr.x1,
      y1: cr.y1,
      highH: cr.highH,
      lowH: cr.lowH,
      curH: cr.highH,
      speed: cr.speed || 1.35,
      dwell: cr.dwell || 1.2,
      state: 'lowering',
      waitTimer: idx * 0.7,
    };
  });

  const teleporters = (raw.teleporters || []).map((tp, idx) => {
    staticLights.push({ x: tp.x + 0.5, y: tp.y + 0.5, r: 0.95, g: 0.35, b: 1.35, radius: 3.4, intensity: 0.78, flicker: 0.14 });
    return { id: idx + 1, ...tp };
  });

  const switches = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] === 23) switches.push({ x, y, activated: false });
    }
  }

  const requiredKeys = [];
  for (const k of ['brass', 'silver', 'ruby']) {
    if (pickups.some((p) => p.type === `key_${k}`)) requiredKeys.push(k);
  }

  return {
    index,
    episode: raw.episode || (raw.isArena ? 0 : 1),
    id: raw.id,
    shortName: raw.shortName || raw.id,
    name: raw.name,
    story: raw.story,
    outdoor: raw.outdoor,
    hasLightning: !!raw.hasLightning,
    weather: raw.weather || (raw.episode === 3 ? 'snow' : raw.episode === 5 ? 'embers' : raw.outdoor ? 'rain' : null),
    isArena: !!raw.isArena,
    musicMode: raw.musicMode || 'e1m1',
    bossDoor: raw.bossDoor || null,
    requiredKeys,
    arenaSpawns: raw.arenaSpawns || [],
    arenaBarrels: raw.arenaBarrels || [],
    floorTex: raw.floorTex,
    ceilTex: raw.ceilTex,
    skyTex: raw.skyTex || (raw.episode === 5 ? 'inferno' : raw.episode === 4 ? 'cloud' : raw.episode === 3 ? 'frozen' : raw.episode === 2 ? 'witch_mire' : 'storm'),
    parTime: raw.parTime || 140,
    secretName: raw.secretName || null,
    ambushes: (raw.ambushes || []).map((a) => ({ ...a, triggered: false })),
    ambient: raw.ambient,
    fog: raw.fog,
    fogDist: raw.fogDist,
    bossRequired: raw.bossRequired,
    w,
    h,
    grid,
    floorGrid,
    ceilGrid,
    floorHGrid,
    ceilHGrid,
    lightSpecialGrid,
    pushwalls: new Map(),
    lifts,
    crushers,
    teleporters,
    switches,
    doors,
    secrets,
    totalSecrets: secrets.size,
    startX,
    startY,
    startAngle: raw.startAngle,
    enemies,
    pickups,
    props,
    barrels,
    staticLights,
    explored: Array.from({ length: h }, () => new Uint8Array(w)),
  };
}

export function getLevelMeta(index) {
  const raw = RAW_LEVELS[index];
  if (!raw) return null;
  return {
    index,
    id: raw.id,
    shortName: raw.shortName || raw.id,
    name: raw.name || raw.id,
    episode: raw.episode || 1,
    isArena: !!raw.isArena,
  };
}

export const CAMPAIGN_COUNT = RAW_LEVELS.filter((r) => !r.isArena).length;
export const ARENA_INDEX = RAW_LEVELS.findIndex((r) => r.isArena);
export const LEVEL_COUNT = RAW_LEVELS.length;
