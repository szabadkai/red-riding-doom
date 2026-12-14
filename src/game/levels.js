// 3 True 2.5D Multi-Elevation Gothic Fairy-Tale Levels (E1M1, E1M2, E1M3)
// Now with per-tile floor elevation (floorH: stairs, overlooks, balconies, sunken pits!)
// and per-tile variable ceiling height (ceilH: cozy cabins, soaring 2.4x cathedral shrines, open sky!)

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
};

const ENTITY_CHARS = {
  'w': { kind: 'enemy', type: 'wolf' },
  'h': { kind: 'enemy', type: 'huntsman' },
  'i': { kind: 'enemy', type: 'imp' },
  'R': { kind: 'enemy', type: 'reaper' },
  'v': { kind: 'enemy', type: 'werewolf' },
  'Z': { kind: 'enemy', type: 'boss' },
  's': { kind: 'pickup', type: 'weapon_shotgun' },
  'c': { kind: 'pickup', type: 'weapon_crossbow' },
  'f': { kind: 'pickup', type: 'weapon_lantern' },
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
};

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

  for (const z of zones) {
    for (let y = z.y0; y <= z.y1; y++) {
      if (y < 0 || y >= h) continue;
      for (let x = z.x0; x <= z.x1; x++) {
        if (x < 0 || x >= w) continue;
        if (z.floor !== undefined) floorGrid[y][x] = z.floor;
        if (z.ceil !== undefined) ceilGrid[y][x] = z.ceil;
        if (z.floorH !== undefined) floorHGrid[y][x] = z.floorH;
        if (z.ceilH !== undefined) ceilHGrid[y][x] = z.ceilH;
      }
    }
  }
  return { floorGrid, ceilGrid, floorHGrid, ceilHGrid };
}

const RAW_LEVELS = [
  {
    id: 'E1M1',
    name: 'E1M1: THE WHISPERING WOODS',
    story: 'You left a trail of pelts, brass casings, and deeply traumatized squirrels across the Whispering Woods. The forest HOA is gonna be furious.',
    outdoor: true,
    hasLightning: true,
    floorTex: 'forest',
    ceilTex: 'wood',
    ambient: [0.54, 0.56, 0.72],
    fog: [10, 9, 20],
    fogDist: 14.5,
    startAngle: Math.PI / 2,
    bossRequired: false,
    zones: [
      // Main Forest Clearing Cobblestone Courtyard (ground level 0.0, open sky!)
      { x0: 1, y0: 6, x1: 11, y1: 13, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // RAISED TRAILHEAD OVERLOOK (+0.44m!) looking DOWN over the clearing & cottage!
      { x0: 1, y0: 1, x1: 4, y1: 5, floor: 1, ceil: 0, floorH: 0.44, ceilH: 0 },
      // Wide Stone Staircase Step descending from Overlook (+0.22m)
      { x0: 1, y0: 6, x1: 4, y1: 6, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      // SUNKEN MOSSY FOREST HOLLOW behind the cabin (-0.22m)
      { x0: 1, y0: 14, x1: 11, y1: 15, floor: 0, ceil: 0, floorH: -0.22, ceilH: 0 },
      // Raised Timber Porch & Woodsman's Cabin Interior (+0.24m floor, cozy 1.48m oak rafter roof!)
      { x0: 1, y0: 10, x1: 3, y1: 14, floor: 2, ceil: 1, floorH: 0.24, ceilH: 1.48 },
      // North-East Mossy Stone Watchtower (soaring 2.05m vaulted ceiling + tiered stone steps!)
      { x0: 6, y0: 1, x1: 11, y1: 6, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.05 },
      { x0: 6, y0: 1, x1: 11, y1: 4, floor: 3, ceil: 2, floorH: 0.44, ceilH: 2.05 },
      // South-East Stained-Glass Cathedral Shrine (soaring 2.35m roof + stepped Brass Key altar!)
      { x0: 12, y0: 9, x1: 18, y1: 15, floor: 3, ceil: 2, floorH: 0.22, ceilH: 2.35 },
      { x0: 14, y0: 12, x1: 17, y1: 14, floor: 3, ceil: 2, floorH: 0.48, ceilH: 2.35 },
      // Old Bridge Ravine behind Brass Gate (sunken -0.26m ravine -> raised +0.26m Exit Altar!)
      { x0: 12, y0: 1, x1: 18, y1: 7, floor: 1, ceil: 0, floorH: -0.26, ceilH: 0 },
      { x0: 12, y0: 4, x1: 12, y1: 4, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 13, y0: 4, x1: 13, y1: 4, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 16, y0: 3, x1: 18, y1: 5, floor: 3, ceil: 0, floorH: 0.02, ceilH: 0 },
      { x0: 17, y0: 4, x1: 18, y1: 4, floor: 3, ceil: 0, floorH: 0.26, ceilH: 0 },
    ],
    lifts: [
      // Watchtower mechanical stone lift (step on or press E to ride up to +0.52m!)
      { x0: 7, y0: 5, x1: 7, y1: 5, lowH: 0.22, highH: 0.52, speed: 0.42, autoCycle: false },
    ],
    rows: [
      '####################',
      '#....#SSSSSS###...##',
      '#.@t.#Sk..mS#..t..##',
      '#....#SS?SSS#..v..##',
      '#.j..B......1..o..X#',
      '#....#S.h.wS#..w..##',
      '^^..^^SSDDSS#..t..##',
      '#u......t...#p...###',
      '#..T......T.####..##',
      '#....w..w...B.j...##',
      '#CWC.o...a..#..R..##',
      '#CpD..p..h..D.....##',
      '#CsC.....u..#.G.G.##',
      '#ChC..t.....#..b..##',
      '#CWC###...###.a.p.##',
      '#....m.w..j.B.....##',
      '####################',
    ],
  },
  {
    id: 'E1M2',
    name: 'E1M2: RUINS OF THE BLOOD MOON',
    story: 'The Blood Moon Crypt is now 100% monster-free and 400% more flammable. Ahead glow Grandma\'s manor windows—and something smells suspiciously like wet dog.',
    outdoor: true,
    hasLightning: true,
    floorTex: 'stone',
    ceilTex: 'stone',
    ambient: [0.46, 0.44, 0.64],
    fog: [14, 8, 24],
    fogDist: 14.0,
    startAngle: Math.PI / 2,
    bossRequired: false,
    zones: [
      // Elevated Ruin Overlook Start (+0.48m!)
      { x0: 1, y0: 1, x1: 5, y1: 4, floor: 3, ceil: 0, floorH: 0.48, ceilH: 0 },
      { x0: 1, y0: 5, x1: 5, y1: 5, floor: 3, ceil: 0, floorH: 0.24, ceilH: 0 },
      // Secret Sunfire Crypt Vault (+0.48m raised vaulted chamber)
      { x0: 6, y0: 1, x1: 13, y1: 4, floor: 3, ceil: 2, floorH: 0.48, ceilH: 1.9 },
      // Central Sunken Blood-Moon Courtyard (-0.22m sunken battle pit with stepped landings!)
      { x0: 1, y0: 6, x1: 13, y1: 9, floor: 1, ceil: 0, floorH: -0.22, ceilH: 0 },
      { x0: 2, y0: 6, x1: 5, y1: 6, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 6, y0: 6, x1: 11, y1: 7, floor: 3, ceil: 0, floorH: 0.04, ceilH: 0 },
      // West Corridor Stairway up to Crypt Side Door
      { x0: 1, y0: 10, x1: 5, y1: 14, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // Inner Vaulted Crypt Wing (sunken -0.32m central bone pit -> raised +0.25m Silver Key shrine!)
      { x0: 6, y0: 9, x1: 13, y1: 15, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.95 },
      { x0: 8, y0: 11, x1: 11, y1: 13, floor: 3, ceil: 2, floorH: -0.28, ceilH: 1.95 },
      { x0: 8, y0: 14, x1: 11, y1: 14, floor: 3, ceil: 2, floorH: 0.04, ceilH: 1.95 },
      // North-East Raised Ruby Cloister (+0.26m -> +0.52m Ruby Pedestal, soaring 2.25m ceiling!)
      { x0: 14, y0: 1, x1: 20, y1: 8, floor: 3, ceil: 2, floorH: 0.24, ceilH: 2.25 },
      { x0: 16, y0: 2, x1: 19, y1: 4, floor: 3, ceil: 2, floorH: 0.50, ceilH: 2.25 },
      // South-East Manor Approach Courtyard (terraced steps down to Exit!)
      { x0: 14, y0: 9, x1: 20, y1: 15, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 18, y0: 9, x1: 20, y1: 11, floor: 3, ceil: 0, floorH: 0.26, ceilH: 0 },
    ],
    lifts: [
      // Sunken Crypt sacrificial lift (oscillates smoothly from the -0.28m bone pit up to +0.16m!)
      { x0: 9, y0: 12, x1: 10, y1: 12, lowH: -0.28, highH: 0.16, speed: 0.34, autoCycle: true, dwell: 3.2 },
    ],
    rows: [
      '######################',
      '#SSSSSSKKKKKKKSSSSSSS#',
      '#S.@t.SKe.f.eKS.t..vS#',
      '#S....?...q..KS..o..S#',
      '#S.j..SKKKKKKKS..r..S#',
      '#^^..^^...t...2..R..S#',
      '#S..w...G...G.S..p..S#',
      '#S.o..i.......S.m...S#',
      '#S......t..w..SS3SSSS#',
      '#SS..SSSSDDSSSS..t..S#',
      '#S..p.SK.q..KS..w..XS#',
      '#S.h..D..c..KS..t...S#',
      '#S..a.SK.R..KS......S#',
      '#S....SK..o.KS..m.e.S#',
      '#S.m..SK.v.yKS..p.q.S#',
      '#SSSSSSKKKKKKKSSSSSSS#',
      '######################',
    ],
  },
  {
    id: 'E1M3',
    name: 'E1M3: GRANDMA\'S MANOR',
    story: 'Grandma is safe and the Big Bad Wolf is vanquished!',
    outdoor: false,
    hasLightning: false,
    floorTex: 'wood',
    ceilTex: 'wood',
    ambient: [0.56, 0.44, 0.48],
    fog: [18, 7, 13],
    fogDist: 13.5,
    startAngle: 0,
    bossRequired: true,
    zones: [
      // Soaring 2.35m Grand Central Foyer & Hall
      { x0: 6, y0: 1, x1: 14, y1: 11, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.35 },
      // Elevated West & East Vestibules / Library Galleries (+0.24m -> +0.46m!)
      { x0: 1, y0: 1, x1: 5, y1: 8, floor: 2, ceil: 1, floorH: 0.24, ceilH: 2.0 },
      { x0: 15, y0: 1, x1: 20, y1: 8, floor: 2, ceil: 1, floorH: 0.24, ceilH: 2.0 },
      { x0: 16, y0: 6, x1: 19, y1: 8, floor: 2, ceil: 1, floorH: 0.46, ceilH: 2.1 },
      { x0: 17, y0: 8, x1: 17, y1: 9, floor: 2, ceil: 1, floorH: 0.22, ceilH: 2.05 },
      // Sunken Stone Wine Cellar & Secret Armory (-0.34m sunken floor, low 1.35m vaulted stone ceiling!)
      { x0: 1, y0: 9, x1: 5, y1: 15, floor: 3, ceil: 2, floorH: -0.26, ceilH: 1.45 },
      { x0: 1, y0: 9, x1: 5, y1: 9, floor: 3, ceil: 2, floorH: 0.0, ceilH: 1.65 },
      // GRANDMA'S GRAND PARLOR BOSS ARENA (Soaring 2.65m cathedral rafters + raised +0.28m boss stage!)
      { x0: 6, y0: 11, x1: 14, y1: 15, floor: 2, ceil: 1, floorH: 0.0, ceilH: 2.65 },
      { x0: 9, y0: 13, x1: 11, y1: 15, floor: 2, ceil: 1, floorH: 0.28, ceilH: 2.65 },
      // Grandma's Raised Sanctuary Alcove (+0.24m)
      { x0: 15, y0: 14, x1: 20, y1: 15, floor: 2, ceil: 1, floorH: 0.24, ceilH: 2.1 },
    ],
    rows: [
      '######################',
      '#MMWMMMWMMMMMMMWMMWMM#',
      '#M.@t.D...h...D..t..M#',
      '#M.p..M..t.t..M..i..M#',
      '#M.q..M.o...o.M..e..M#',
      '#MMDMMM...v...MMMDMMM#',
      '#L....D.......D....LM#',
      '#L..p.M.m...p.M.a..LM#',
      '#L..a.M...t...M..r.LM#',
      '#LL?MMM..R.w..MMMDLLM#',
      '#Mk.e.M.......M....mM#',
      '#M.m..MMM33MMMM..h..M#',
      '#M..o.M.t...t.M..o.eM#',
      '#M.p..M..m.p..MMMMMMM#',
      '#M....M...Z...M....gM#',
      '#M.q..M.t...t.D..t.XM#',
      '#MMWMMMMMMMMMMMMMMWMM#',
    ],
  },
  {
    id: 'ARENA',
    name: 'BLOOD MOON HORDE ARENA',
    story: 'How long can Red hold the Blood Moon Colosseum?',
    outdoor: true,
    hasLightning: true,
    isArena: true,
    floorTex: 'cobble',
    ceilTex: 'stone',
    ambient: [0.52, 0.46, 0.68],
    fog: [16, 8, 22],
    fogDist: 16.0,
    startAngle: -Math.PI / 2,
    bossRequired: false,
    zones: [
      // Main Blood-Moon Colosseum Courtyard (0.0m, open storm sky!)
      { x0: 1, y0: 1, x1: 17, y1: 17, floor: 1, ceil: 0, floorH: 0.0, ceilH: 0 },
      // 4 Raised Corner Sniper Bastions (+0.44m) with wide stepped stone ramps (+0.22m)!
      { x0: 1, y0: 1, x1: 5, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 1, x1: 4, y1: 4, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 13, y0: 1, x1: 17, y1: 5, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 14, y0: 1, x1: 17, y1: 4, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 1, y0: 13, x1: 5, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 1, y0: 14, x1: 4, y1: 17, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      { x0: 13, y0: 13, x1: 17, y1: 17, floor: 3, ceil: 0, floorH: 0.22, ceilH: 0 },
      { x0: 14, y0: 14, x1: 17, y1: 17, floor: 3, ceil: 0, floorH: 0.44, ceilH: 0 },
      // Sunken Blood Moat Ring around Central Altar (-0.20m)
      { x0: 6, y0: 6, x1: 12, y1: 12, floor: 3, ceil: 0, floorH: -0.20, ceilH: 0 },
      // Central Moving Sacrificial Altar Lift (starts at 0.0m, rises to +0.46m!)
      { x0: 8, y0: 8, x1: 10, y1: 10, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      // Stepped approach bridges into the center ring (always smooth walking!)
      { x0: 9, y0: 6, x1: 9, y1: 7, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 9, y0: 11, x1: 9, y1: 12, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 6, y0: 9, x1: 7, y1: 9, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
      { x0: 11, y0: 9, x1: 12, y1: 9, floor: 3, ceil: 0, floorH: 0.0, ceilH: 0 },
    ],
    lifts: [
      // Rising & lowering central Sacrificial Altar Platform!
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
      'S.................S',
      'G.....o.....o.....G',
      'G..t...........t..G',
      'S.......t.t.......S',
      'S..p.....k.....q..S',
      'S.......t.t.......S',
      'G..t...........t..G',
      'G.....o.....o.....G',
      'S.................S',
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
  if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) return 0;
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
        if (tile >= 10 && tile <= 13) {
          const lock = tile === 11 ? 'brass' : tile === 12 ? 'silver' : tile === 13 ? 'ruby' : null;
          doors.set(`${x},${y}`, {
            x, y, tile, lock, open: 0, state: 'closed', timer: 0,
          });
        } else if (tile === 15) {
          secrets.add(`${x},${y}`);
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
          barrels.push({ id: nextId++, x: ex, y: ey, hp: 25, alive: true });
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
  const { floorGrid, ceilGrid, floorHGrid, ceilHGrid } = buildSectorGrids(w, h, defaultCeilCode, defaultCeilH, raw.zones);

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

  return {
    index,
    id: raw.id,
    name: raw.name,
    story: raw.story,
    outdoor: raw.outdoor,
    hasLightning: !!raw.hasLightning,
    isArena: !!raw.isArena,
    arenaSpawns: raw.arenaSpawns || [],
    arenaBarrels: raw.arenaBarrels || [],
    floorTex: raw.floorTex,
    ceilTex: raw.ceilTex,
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
    lifts,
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

export const CAMPAIGN_COUNT = 3;
export const LEVEL_COUNT = RAW_LEVELS.length;
