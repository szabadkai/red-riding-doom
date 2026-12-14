// Old-School 32x32 VGA-Quantized Low-Res Texture Pipeline + Animated Wall Frames!
// Crisp chunky pixel-art texels (16x lower res than 128x128) with authentic 1993
// ordered 4x4 Bayer dithering, contrast punch, animated swirling portals, flickering
// candlelit windows, shimmering stained glass, and chunky 320x64 storm skybox!

import {
  createSurface,
  createHeightShadedTexture,
  makeTileNoise,
  makeRng,
  clamp,
  bayerAt,
  px,
  ellipsePx,
  linePx,
} from './pixelArt.js';

export const TEX_SIZE = 32;

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Downsample a source image to chunky low-res pixel art with local unsharp contrast
 * and 1993 VGA ordered Bayer palette quantization so texels read boldly & never look muddy!
 */
function imgToRetroSurface(img, w, h, opts = {}, overlayFn = null) {
  const levels = opts.levels ?? 12;
  const contrast = opts.contrast ?? 1.24;
  const sat = opts.sat ?? 1.12;
  const ditherAmt = opts.dither ?? 18;
  const bright = opts.bright ?? 1.0;

  return createSurface(w, h, (ctx) => {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    if (img) ctx.drawImage(img, 0, 0, w, h);

    if (img) {
      const id = ctx.getImageData(0, 0, w, h);
      const src = new Uint8ClampedArray(id.data);
      const dst = id.data;
      const step = 255 / (levels - 1);

      for (let y = 0; y < h; y++) {
        const ym = (y - 1 + h) % h;
        const yp = (y + 1) % h;
        for (let x = 0; x < w; x++) {
          const xm = (x - 1 + w) % w;
          const xp = (x + 1) % w;
          const i = (y * w + x) * 4;
          if (src[i + 3] < 128) continue;

          // Subtle pixel-art unsharp mask (boosts mortar lines, wood grain & silhouettes!)
          const iL = (y * w + xm) * 4;
          const iR = (y * w + xp) * 4;
          const iU = (ym * w + x) * 4;
          const iD = (yp * w + x) * 4;
          const sharp = opts.sharpen ?? 0.38;

          let r = src[i] * (1 + sharp) - (src[iL] + src[iR] + src[iU] + src[iD]) * (sharp * 0.25);
          let g = src[i + 1] * (1 + sharp) - (src[iL + 1] + src[iR + 1] + src[iU + 1] + src[iD + 1]) * (sharp * 0.25);
          let b = src[i + 2] * (1 + sharp) - (src[iL + 2] + src[iR + 2] + src[iU + 2] + src[iD + 2]) * (sharp * 0.25);

          // Contrast + saturation punch
          r = ((r - 128) * contrast + 128) * bright;
          g = ((g - 128) * contrast + 128) * bright;
          b = ((b - 128) * contrast + 128) * bright;
          const lum = r * 0.299 + g * 0.587 + b * 0.114;
          r = lum + (r - lum) * sat;
          g = lum + (g - lum) * sat;
          b = lum + (b - lum) * sat;

          // 4x4 Ordered Bayer VGA palette quantization!
          const d = bayerAt(x, y) * ditherAmt;
          dst[i] = clamp(Math.round((clamp(r + d, 0, 255)) / step) * step, 0, 255);
          dst[i + 1] = clamp(Math.round((clamp(g + d, 0, 255)) / step) * step, 0, 255);
          dst[i + 2] = clamp(Math.round((clamp(b + d, 0, 255)) / step) * step, 0, 255);
          dst[i + 3] = 255;
        }
      }
      ctx.putImageData(id, 0, 0);
    }

    ctx.imageSmoothingEnabled = false;
    if (overlayFn) overlayFn(ctx, w, h);
  });
}

function makeIronPortcullis(seed) {
  const n = makeTileNoise(seed, 16);
  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const rust = n(x / 4, y / 4, 2);
        const topStone = y < 3;
        const botStone = y >= S - 3;
        const sidePillar = x < 3 || x >= S - 3;
        const vBar = (x % 6) === 2 || (x % 6) === 3;
        const hBar = (y >= 9 && y <= 10) || (y >= 21 && y <= 22);
        const spear = y >= 3 && y < 6 && (x % 6) === 2;

        if (topStone || botStone || sidePillar) {
          const st = 72 + rust * 28;
          t.set(x, y, st, st + 2, st + 12, 0.85, 0.18, 0, 255);
        } else if (vBar || hBar || spear) {
          t.set(x, y, 58 + rust * 46, 52 + rust * 24, 66 + rust * 14, 0.92, 0.65, 0, 255);
        } else {
          t.set(x, y, 0, 0, 0, 0, 0, 0, 0);
        }
      }
    }
  });
}

function makeManorBookshelf(seed) {
  const rng = makeRng(seed);
  const palettes = [
    [154, 28, 44], [34, 92, 64], [44, 70, 134], [128, 70, 32], [104, 40, 114], [172, 118, 38],
  ];
  const shelves = [];
  for (let s = 0; s < 4; s++) {
    const books = [];
    let x = 2;
    while (x < 29) {
      const w = 2 + Math.floor(rng() * 2);
      if (x + w > 30) break;
      books.push({
        x, w, h: 5 + Math.floor(rng() * 2),
        col: palettes[Math.floor(rng() * palettes.length)],
        bandY: 1 + Math.floor(rng() * 2),
      });
      x += w;
    }
    shelves.push(books);
  }
  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const shelfIdx = Math.floor(y / 8);
        const sy = y % 8;
        if (x < 2 || x >= S - 2 || sy >= 7 || y === 0) {
          t.set(x, y, 66, 36, 22, 0.9, 0.22);
          continue;
        }
        let found = null;
        for (const bk of shelves[shelfIdx]) {
          if (x >= bk.x && x < bk.x + bk.w && sy >= 7 - bk.h) { found = bk; break; }
        }
        if (!found) {
          t.set(x, y, 12, 7, 11, 0.08);
        } else {
          const by = sy - (7 - found.h);
          const goldBand = by === found.bandY;
          const spineEdge = x === found.x ? 1.12 : 0.88;
          t.set(
            x, y,
            goldBand ? 220 : found.col[0] * spineEdge,
            goldBand ? 176 : found.col[1] * spineEdge,
            goldBand ? 70 : found.col[2] * spineEdge,
            goldBand ? 0.85 : 0.65,
            goldBand ? 0.7 : 0.18
          );
        }
      }
    }
  });
}

function makeFloorForest(seed) {
  const n1 = makeTileNoise(seed, 8);
  const n2 = makeTileNoise(seed + 17, 16);
  const rng = makeRng(seed + 55);
  const leaves = Array.from({ length: 12 }, () => ({
    x: Math.floor(rng() * TEX_SIZE),
    y: Math.floor(rng() * TEX_SIZE),
  }));
  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const macro = n1((x / S) * 6, (y / S) * 6, 2);
        const fine = n2((x / S) * 14, (y / S) * 14, 2);
        const isDirt = macro < 0.45;
        let r = isDirt ? 52 + fine * 22 : 26 + fine * 20;
        let g = isDirt ? 38 + fine * 18 : 56 + fine * 28;
        let b = isDirt ? 28 + fine * 14 : 30 + fine * 18;
        let h = 0.35 + macro * 0.3 + fine * 0.2;
        for (let i = 0; i < leaves.length; i++) {
          if (x === leaves[i].x && y === leaves[i].y) {
            r = 166; g = 32; b = 46; h = 0.85; break;
          }
        }
        t.set(x, y, r, g, b, h, 0.08);
      }
    }
  });
}

function makeFloorStone(seed) {
  const n1 = makeTileNoise(seed, 8);
  const rng = makeRng(seed + 9);
  // Crisp chunky 32x32 staggered medieval ashlar flagstones (4 rows of 8px!)
  const rows = [
    [0, 10, 22, 32],
    [0, 6, 17, 27, 32],
    [0, 12, 24, 32],
    [0, 7, 18, 28, 32],
  ];
  const tints = rows.map((r) => r.map(() => [
    0.82 + rng() * 0.34,
    0.84 + rng() * 0.32,
    0.88 + rng() * 0.32,
  ]));

  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      const rIdx = Math.floor(y / 8);
      const ly = y % 8;
      const splits = rows[rIdx];
      for (let x = 0; x < S; x++) {
        let sIdx = 0, lx = x, sw = 8;
        for (let k = 0; k < splits.length - 1; k++) {
          if (x >= splits[k] && x < splits[k + 1]) {
            sIdx = k; lx = x - splits[k]; sw = splits[k + 1] - splits[k]; break;
          }
        }
        const macro = n1((x / S) * 6, (y / S) * 6, 2);
        const edge = Math.min(ly, 7 - ly, lx, sw - 1 - lx);
        if (edge === 0) {
          const moss = macro > 0.54;
          t.set(x, y, moss ? 22 : 16, moss ? 38 : 17, moss ? 22 : 24, 0.08, 0.05);
        } else {
          const tint = tints[rIdx][sIdx];
          const hi = (ly === 1 || lx === 1) ? 1.14 : (ly === 6 || lx === sw - 2) ? 0.82 : 1.0;
          const base = (66 + macro * 28) * hi;
          t.set(x, y, base * tint[0], base * tint[1], (base + 12) * tint[2], 0.5 + (edge > 1 ? 0.28 : 0.12), 0.24);
        }
      }
    }
  });
}

function makeFloorWood(seed) {
  const n = makeTileNoise(seed, 16);
  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const plank = Math.floor(y / 4);
        const ly = y % 4;
        const grain = n((x / S) * 6, (y / S) * 16, 2);
        const jointX = (x + plank * 11) % 16;
        const joint = jointX === 0;
        const nail = jointX === 1 && ly === 2;
        if (x >= 8 && x < 24) {
          const trim = x === 8 || x === 9 || x === 22 || x === 23;
          const inner = x === 11 || x === 20;
          const diamond = ((x + y) & 3) === 0 && x > 12 && x < 19;
          if (trim || inner) t.set(x, y, 214, 166, 62, 0.82, 0.48);
          else if (diamond) t.set(x, y, 174, 42, 54, 0.8, 0.16);
          else {
            const weave = ((x + y) & 1) ? 1.08 : 0.9;
            t.set(x, y, 130 * weave, 18 * weave, 36 * weave, 0.74, 0.08);
          }
        } else if (ly === 0 || joint) {
          t.set(x, y, 18, 10, 8, 0.12, 0.04);
        } else if (nail) {
          t.set(x, y, 40, 38, 46, 0.86, 0.6);
        } else {
          const tint = plank % 3 === 0 ? 1.1 : plank % 3 === 1 ? 0.96 : 0.86;
          t.set(x, y, (88 + grain * 28) * tint, (50 + grain * 18) * tint, (30 + grain * 10) * tint, 0.55 + grain * 0.2, 0.18);
        }
      }
    }
  });
}

function makeCeilWood(seed) {
  const n = makeTileNoise(seed, 12);
  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const g = n((x / S) * 10, (y / S) * 12, 2);
        const bx = x % 8;
        const by = y % 16;
        const beam = bx < 2 || by < 2;
        if (bx === 1 && by === 1) t.set(x, y, 102, 82, 54, 0.96, 0.65);
        else if (beam) t.set(x, y, 64 + g * 20, 38 + g * 12, 24 + g * 8, 0.9, 0.18);
        else t.set(x, y, 38 + g * 16, 24 + g * 10, 18 + g * 8, 0.32, 0.06);
      }
    }
  });
}

function makeCeilStone(seed) {
  const n = makeTileNoise(seed, 12);
  return createHeightShadedTexture(TEX_SIZE, (t) => {
    const S = t.size;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const g = n((x / S) * 8, (y / S) * 8, 2);
        const lx = x % 16, ly = y % 16;
        const dx = Math.abs(lx - 8), dy = Math.abs(ly - 8);
        const boss = (lx < 3 && ly < 3) || (dx <= 1 && dy <= 1);
        const rib = lx < 2 || ly < 2 || Math.abs(dx - dy) === 0;
        if (boss) t.set(x, y, 92 + g * 18, 88 + g * 18, 102 + g * 18, 0.96, 0.42);
        else if (rib) t.set(x, y, 68 + g * 20, 68 + g * 20, 82 + g * 20, 0.86, 0.22);
        else {
          const v = 34 + g * 20;
          t.set(x, y, v, v + 2, v + 14, 0.32, 0.1);
        }
      }
    }
  });
}

function stampKeyDoorOverlay(ctx, color, hi, dark) {
  // Crisp chunky 32x32 glowing lock crest & metallic door straps!
  px(ctx, 3, 2, 1, 28, color);
  px(ctx, 28, 2, 1, 28, color);
  px(ctx, 11, 11, 10, 10, '#120b16');
  px(ctx, 12, 12, 8, 8, dark);
  px(ctx, 13, 13, 6, 6, color);
  px(ctx, 13, 13, 6, 1, hi);
  px(ctx, 15, 14, 2, 2, '#0a0610');
  px(ctx, 15, 16, 2, 3, '#0a0610');
}

function stampExitPortalOverlay(ctx, frame = 0) {
  // 4-frame swirling crimson-gold sanctuary magic vortex at chunky 32x32!
  px(ctx, 5, 4, 22, 25, '#1b0a14');
  px(ctx, 6, 5, 20, 23, '#9c192d');
  const pulse = (frame % 2 === 0) ? 1 : 0;
  ellipsePx(ctx, 16, 16, 8 + pulse, 9 + pulse, '#e6324c');
  ellipsePx(ctx, 16, 16, 6, 7, '#f5b23d');
  ellipsePx(ctx, 16, 16, 3 + pulse, 4, '#fff4b8');
  // Rotating arcane swirl sparks
  const a = (frame / 4) * Math.PI * 2;
  for (let k = 0; k < 4; k++) {
    const ang = a + k * (Math.PI / 2);
    const sx = Math.round(16 + Math.cos(ang) * 6);
    const sy = Math.round(16 + Math.sin(ang) * 7);
    px(ctx, sx, sy, 2, 2, k % 2 === 0 ? '#fff6cc' : '#ff4d66');
  }
  ctx.strokeStyle = frame % 2 === 0 ? '#f5c852' : '#ffe494';
  ctx.lineWidth = 1;
  ctx.strokeRect(5.5, 4.5, 21, 24);
}

export async function loadTextures() {
  const paths = {
    forest: 'assets/textures/wall_forest.png',
    stone: 'assets/textures/wall_stone.png',
    cottage: 'assets/textures/wall_cottage.png',
    window: 'assets/textures/wall_window.png',
    stained: 'assets/textures/wall_stained.png',
    crypt: 'assets/textures/wall_crypt.png',
    manor: 'assets/textures/wall_manor.png',
    door: 'assets/textures/wall_door.png',
    cobble: 'assets/textures/floor_cobble.png',
    sky: 'assets/textures/sky_storm.png',
  };

  const entries = await Promise.all(
    Object.entries(paths).map(async ([k, url]) => [k, await loadImage(url)])
  );
  const imgs = Object.fromEntries(entries);

  const wallOpts = { levels: 11, contrast: 1.26, sat: 1.14, dither: 20, sharpen: 0.42 };
  const glowOpts = { levels: 13, contrast: 1.28, sat: 1.22, dither: 16, sharpen: 0.44 };

  const walls = {
    1: imgToRetroSurface(imgs.forest, TEX_SIZE, TEX_SIZE, wallOpts),
    2: imgToRetroSurface(imgs.stone, TEX_SIZE, TEX_SIZE, wallOpts),
    3: imgToRetroSurface(imgs.cottage, TEX_SIZE, TEX_SIZE, wallOpts),
    4: imgToRetroSurface(imgs.window, TEX_SIZE, TEX_SIZE, glowOpts),
    5: imgToRetroSurface(imgs.forest, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => {
      // Chunky pixel-art bloodied wolf claw gashes + crimson warning ribbon!
      for (let c = 0; c < 3; c++) {
        const ox = 7 + c * 5;
        linePx(ctx, ox, 7 + c, ox + 8, 22 + c, '#120408', 2);
        linePx(ctx, ox, 7 + c, ox + 8, 22 + c, '#cc1c30', 1);
      }
      px(ctx, 2, 14, 7, 2, '#d42034');
      px(ctx, 3, 14, 5, 1, '#ff6070');
    }),
    6: imgToRetroSurface(imgs.stained, TEX_SIZE, TEX_SIZE, glowOpts),
    7: imgToRetroSurface(imgs.crypt, TEX_SIZE, TEX_SIZE, wallOpts),
    8: imgToRetroSurface(imgs.manor, TEX_SIZE, TEX_SIZE, { ...wallOpts, sat: 1.2 }),
    9: makeManorBookshelf(109),
    10: imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, { ...wallOpts, levels: 12 }),
    11: imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampKeyDoorOverlay(ctx, '#f2be44', '#fff2ab', '#8a5d16')),
    12: imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampKeyDoorOverlay(ctx, '#d4e6fa', '#ffffff', '#586c85')),
    13: imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampKeyDoorOverlay(ctx, '#f0304a', '#ffa4ae', '#781020')),
    14: imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampExitPortalOverlay(ctx, 0)),
    15: imgToRetroSurface(imgs.stone, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => {
      // Crisp 32x32 cracked stone secret rune!
      linePx(ctx, 10, 9, 16, 16, '#0c0610', 1);
      linePx(ctx, 16, 16, 22, 12, '#0c0610', 1);
      linePx(ctx, 16, 16, 14, 24, '#0c0610', 1);
      px(ctx, 15, 15, 3, 3, '#b81a30');
      px(ctx, 16, 16, 1, 1, '#ff6878');
    }),
    16: makeIronPortcullis(116),
  };

  // Animated world texture frame arrays (swirling portal, candlelit windows, stained glass, pulsing runes!)
  const animWalls = {
    4: [
      walls[4],
      imgToRetroSurface(imgs.window, TEX_SIZE, TEX_SIZE, { ...glowOpts, bright: 1.1 }),
      imgToRetroSurface(imgs.window, TEX_SIZE, TEX_SIZE, { ...glowOpts, bright: 0.92 }),
    ],
    6: [
      walls[6],
      imgToRetroSurface(imgs.stained, TEX_SIZE, TEX_SIZE, { ...glowOpts, bright: 1.12 }),
      imgToRetroSurface(imgs.stained, TEX_SIZE, TEX_SIZE, { ...glowOpts, bright: 0.94 }),
    ],
    14: [
      walls[14],
      imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampExitPortalOverlay(ctx, 1)),
      imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampExitPortalOverlay(ctx, 2)),
      imgToRetroSurface(imgs.door, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => stampExitPortalOverlay(ctx, 3)),
    ],
    15: [
      walls[15],
      imgToRetroSurface(imgs.stone, TEX_SIZE, TEX_SIZE, wallOpts, (ctx) => {
        linePx(ctx, 10, 9, 16, 16, '#0c0610', 1);
        linePx(ctx, 16, 16, 22, 12, '#0c0610', 1);
        linePx(ctx, 16, 16, 14, 24, '#0c0610', 1);
        px(ctx, 15, 15, 3, 3, '#e8263f');
        px(ctx, 16, 16, 1, 1, '#ffd0d8');
      }),
    ],
  };

  const floors = {
    forest: makeFloorForest(201),
    cobble: imgToRetroSurface(imgs.cobble, TEX_SIZE, TEX_SIZE, { levels: 10, contrast: 1.24, sat: 1.08, dither: 18, sharpen: 0.45 }),
    stone: makeFloorStone(203),
    wood: makeFloorWood(204),
  };

  const ceilings = {
    wood: makeCeilWood(301),
    stone: makeCeilStone(302),
  };

  // Chunky retro VGA-dithered 320x64 storm skybox!
  const sky = imgToRetroSurface(imgs.sky, 320, 64, { levels: 12, contrast: 1.2, sat: 1.16, dither: 22, sharpen: 0.25 });

  return { size: TEX_SIZE, walls, animWalls, floors, ceilings, sky };
}
