// True DOOM / Build-Engine 2.5D Multi-Elevation Sector Column-Span Raycaster (640x400)
// Features:
// - Per-tile variable floor elevation (stairs, raised overlooks, platforms, sunken pits!)
// - Per-tile variable ceiling height (cozy cabins, soaring 2.2x cathedral shrines, open storm sky!)
// - Real lower-wall step risers & upper-wall roof/archway fascias rendered front-to-back with [yTop, yBottom] clipping!
// - Full vertical camera pitch (mouse look up/down!) + smooth player jumping, crouching & falling!
// - Exact per-pixel occlusion depth (pixelOccZ) so sprites on balconies, pits, stairs, behind low walls,
//   or behind iron grates ALWAYS sort with 100% pixel-perfect 3D accuracy!
// - Fixed-orientation recessed sliding doors + synced double doors + wall/door-occluded dynamic colored lighting!

export const VIEW_W = 640;
export const VIEW_H = 332;
export const HUD_H = 68;
export const FOV_PLANE = 0.74;

const DOOR_TILES = new Set([10, 11, 12, 13, 25]);
export const GRATE_TILE = 16;
export const LOW_WALL_TILE = 17;
export const SWITCH_OFF_TILE = 23;
export const SWITCH_ON_TILE = 24;
export const SWITCH_DOOR_TILE = 25;
export const PUSHWALL_TILE = 26;

// 4x4 Ordered Bayer matrix scaled for 1993 VGA 5-bit color-depth dithering!
const BAYER_LUT = new Int8Array([
  -8,  0, -6,  2,
   4, -4,  6, -2,
  -5,  3, -7,  1,
   7, -1,  5, -3,
]);

export function isDoorTile(tile) {
  return DOOR_TILES.has(tile);
}

export function isSeeThroughWall(tile) {
  return tile === GRATE_TILE || tile === LOW_WALL_TILE;
}

function getOutdoorWallTop(tile, baseFloorH) {
  if (tile === 1 || tile === 5) return Math.max(1.85, baseFloorH + 1.75); // Towering haunted pines!
  if (tile === 2 || tile === 6 || tile === 7 || tile === 15 || tile === 18 || tile === 19 || tile === 20 || tile === 21 || tile === 22) {
    return Math.max(1.52, baseFloorH + 1.42);
  }
  if (tile === 3 || tile === 4) return Math.max(1.32, baseFloorH + 1.2);
  return Math.max(1.2, baseFloorH + 1.15);
}

function hasLightLOS(level, doors, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.35) return true;
  const steps = Math.ceil(dist * 3.5);
  const inv = 1 / steps;
  for (let i = 1; i < steps; i++) {
    const wx = x0 + dx * (i * inv);
    const wy = y0 + dy * (i * inv);
    const mx = Math.floor(wx);
    const my = Math.floor(wy);
    if (mx < 0 || my < 0 || mx >= level.w || my >= level.h) return false;
    const cell = level.grid[my][mx];
    if (cell === 0 || cell === GRATE_TILE || cell === LOW_WALL_TILE) continue;
    if (isDoorTile(cell)) {
      const door = doors.get(`${mx},${my}`);
      if (door && door.open > 0.35) continue;
      return false;
    }
    if (i >= steps - 1) return true;
    return false;
  }
  return true;
}

export class Raycaster {
  constructor(textures) {
    this.textures = textures;
    this.texSize = textures.size;
    this.texMask = textures.size - 1;
    this.texShift = Math.round(Math.log2(textures.size));

    this.imgData = new ImageData(VIEW_W, VIEW_H);
    this.buf = new Uint32Array(this.imgData.data.buffer);
    this.zBuffer = new Float32Array(VIEW_W);
    this.pixelOccZ = new Float32Array(VIEW_W * VIEW_H);

    this.offscreen = document.createElement('canvas');
    this.offscreen.width = VIEW_W;
    this.offscreen.height = VIEW_H;
    this.offCtx = this.offscreen.getContext('2d');

    this.lmScale = 2;
    this.lmW = 1;
    this.lmH = 1;
    this.lmR = new Float32Array(1);
    this.lmG = new Float32Array(1);
    this.lmB = new Float32Array(1);

    this.midHits = Array.from({ length: VIEW_W }, () => []);
  }

  updateLightmap(level, doors, lights, ambientRGB, time = 0, ambushAlarm = 0, playerX = 0, playerY = 0) {
    const w = level.w * this.lmScale;
    const h = level.h * this.lmScale;
    if (w !== this.lmW || h !== this.lmH) {
      this.lmW = w;
      this.lmH = h;
      this.lmR = new Float32Array(w * h);
      this.lmG = new Float32Array(w * h);
      this.lmB = new Float32Array(w * h);
    }

    const lmR = this.lmR;
    const lmG = this.lmG;
    const lmB = this.lmB;
    lmR.fill(ambientRGB[0]);
    lmG.fill(ambientRGB[1]);
    lmB.fill(ambientRGB[2]);

    const invS = 1 / this.lmScale;
    const cullFar = lights.length > 26;
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i];
      if (cullFar) {
        const pdx = L.x - playerX;
        const pdy = L.y - playerY;
        if (pdx * pdx + pdy * pdy > 290) continue;
      }
      const rad = L.radius;
      const radSq = rad * rad;
      const x0 = Math.max(0, Math.floor((L.x - rad) * this.lmScale));
      const x1 = Math.min(w - 1, Math.ceil((L.x + rad) * this.lmScale));
      const y0 = Math.max(0, Math.floor((L.y - rad) * this.lmScale));
      const y1 = Math.min(h - 1, Math.ceil((L.y + rad) * this.lmScale));

      const lx = L.x;
      const ly = L.y;
      const lmx = Math.floor(lx);
      const lmy = Math.floor(ly);
      const inSolid = lmy >= 0 && lmy < level.h && lmx >= 0 && lmx < level.w && level.grid[lmy][lmx] !== 0;

      for (let gy = y0; gy <= y1; gy++) {
        const wy = (gy + 0.5) * invS;
        const dy = wy - ly;
        const dy2 = dy * dy;
        const row = gy * w;
        for (let gx = x0; gx <= x1; gx++) {
          const wx = (gx + 0.5) * invS;
          const dx = wx - lx;
          const d2 = dx * dx + dy2;
          if (d2 >= radSq) continue;

          if (!inSolid && d2 > 0.36 && !hasLightLOS(level, doors, lx, ly, wx, wy)) continue;
          if (inSolid) {
            const d = Math.sqrt(d2) || 1;
            const ox = lx + (dx / d) * 0.65;
            const oy = ly + (dy / d) * 0.65;
            const omx = Math.floor(ox);
            const omy = Math.floor(oy);
            if (omy >= 0 && omy < level.h && omx >= 0 && omx < level.w && level.grid[omy][omx] !== 0) continue;
            if (d > 0.85 && !hasLightLOS(level, doors, ox, oy, wx, wy)) continue;
          }

          const fall = 1 - Math.sqrt(d2) / rad;
          const atten = fall * fall * L.intensity;
          const idx = row + gx;
          lmR[idx] += L.r * atten;
          lmG[idx] += L.g * atten;
          lmB[idx] += L.b * atten;
        }
      }
    }

    // Authentic 1993 DOOM Sector Light Specials (Flicker / Pulse / Strobe / Dark Alcoves + Ambush Crimson Alarm!)
    const lsGrid = level.lightSpecialGrid;
    if (lsGrid || ambushAlarm > 0.02) {
      const fTick = Math.floor(time * 9.5);
      const flickHash = ((fTick * 1103515245 + 12345) >>> 16) & 15;
      const flickMul = flickHash < 3 ? 0.54 : flickHash < 6 ? 0.78 : 1.08;
      const pulseMul = 0.74 + 0.36 * (0.5 + 0.5 * Math.sin(time * 2.6));
      const strobeOn = (Math.floor(time * 3.2) % 4) === 0;
      const strobeMul = strobeOn ? 1.24 : 0.46;
      const alarmPulse = ambushAlarm > 0.02 ? Math.min(1, ambushAlarm) * (0.55 + 0.45 * Math.sin(time * 13.5)) : 0;

      for (let gy = 0; gy < h; gy++) {
        const ty = gy >> 1;
        const lsRow = lsGrid ? lsGrid[ty] : null;
        const row = gy * w;
        for (let gx = 0; gx < w; gx++) {
          const idx = row + gx;
          if (lsRow) {
            const sp = lsRow[gx >> 1];
            if (sp === 1) {
              lmR[idx] *= flickMul; lmG[idx] *= flickMul; lmB[idx] *= flickMul;
            } else if (sp === 2) {
              lmR[idx] *= pulseMul; lmG[idx] *= pulseMul; lmB[idx] *= pulseMul;
            } else if (sp === 3) {
              lmR[idx] *= strobeMul; lmG[idx] *= strobeMul; lmB[idx] *= strobeMul;
            } else if (sp === 4) {
              lmR[idx] *= 0.62; lmG[idx] *= 0.62; lmB[idx] *= 0.72;
            }
          }
          if (alarmPulse > 0) {
            lmR[idx] = lmR[idx] * (1 + alarmPulse * 0.42) + alarmPulse * 0.16;
            lmG[idx] *= (1 - alarmPulse * 0.38);
            lmB[idx] *= (1 - alarmPulse * 0.36);
          }
        }
      }
    }
  }

  sampleLight(wx, wy, out) {
    const fx = wx * this.lmScale - 0.5;
    const fy = wy * this.lmScale - 0.5;
    let x0 = Math.floor(fx);
    let y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const w = this.lmW;
    const h = this.lmH;
    if (x0 < 0) x0 = 0; else if (x0 >= w - 1) x0 = w - 2;
    if (y0 < 0) y0 = 0; else if (y0 >= h - 1) y0 = h - 2;
    const x1 = x0 + 1;
    const y1 = y0 + 1;
    const i00 = y0 * w + x0;
    const i10 = y0 * w + x1;
    const i01 = y1 * w + x0;
    const i11 = y1 * w + x1;
    const w00 = (1 - tx) * (1 - ty);
    const w10 = tx * (1 - ty);
    const w01 = (1 - tx) * ty;
    const w11 = tx * ty;

    out[0] = this.lmR[i00] * w00 + this.lmR[i10] * w10 + this.lmR[i01] * w01 + this.lmR[i11] * w11;
    out[1] = this.lmG[i00] * w00 + this.lmG[i10] * w10 + this.lmG[i01] * w01 + this.lmG[i11] * w11;
    out[2] = this.lmB[i00] * w00 + this.lmB[i10] * w10 + this.lmB[i01] * w01 + this.lmB[i11] * w11;
  }

  static shadeRGB(abgr, lr, lg, lb, fogFactor, fogR, fogG, fogB, dither = 0, vgaMode = false) {
    const tr = abgr & 255;
    const tg = (abgr >> 8) & 255;
    const tb = (abgr >> 16) & 255;
    const invFog = 1 - fogFactor;
    // Subtle gothic shadow cool-shift so deep darkness stays rich indigo-plum, never flat gray!
    let r = tr * lr * invFog + fogR * fogFactor;
    let g = tg * lg * invFog + fogG * fogFactor;
    let b = tb * lb * invFog + fogB * fogFactor;
    if (vgaMode) {
      r += dither;
      g += dither;
      b += dither;
      if (r < 0) r = 0; else if (r > 255) r = 255;
      if (g < 0) g = 0; else if (g > 255) g = 255;
      if (b < 0) b = 0; else if (b > 255) b = 255;
      // Authentic 1993 5-bit VGA quantized lighting bands (dithered smoothly via Bayer 4x4!)
      return 0xff000000 | (((b | 0) & 0xf8) << 16) | (((g | 0) & 0xf8) << 8) | ((r | 0) & 0xf8);
    }
    if (r > 255) r = 255;
    if (g > 255) g = 255;
    if (b > 255) b = 255;
    return 0xff000000 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
  }

  static intersectDoor(door, mapX, mapY, posX, posY, rayDirX, rayDirY) {
    const openAmt = door ? door.open : 0;
    const orient = door ? door.orient : 'EW';
    const slideDir = door ? (door.slideDir || 1) : 1;
    const isVert = !!(door && door.style === 'vertical');
    if (isVert && openAmt >= 0.985) return null;

    if (orient === 'EW') {
      if (Math.abs(rayDirY) < 1e-6) return null;
      const t = (mapY + 0.5 - posY) / rayDirY;
      if (t <= 0.04) return null;
      const hx = posX + t * rayDirX;
      const localU = hx - mapX;
      if (localU < 0 || localU > 1) return null;
      if (isVert) {
        return { dist: t, wallX: localU, side: 1, wx: hx, wy: mapY + 0.5, vertical: true, openAmt };
      }
      if (slideDir >= 0) {
        if (localU < openAmt) return null;
        return { dist: t, wallX: localU - openAmt, side: 1, wx: hx, wy: mapY + 0.5 };
      } else {
        if (localU > 1 - openAmt) return null;
        return { dist: t, wallX: localU + openAmt, side: 1, wx: hx, wy: mapY + 0.5 };
      }
    } else {
      if (Math.abs(rayDirX) < 1e-6) return null;
      const t = (mapX + 0.5 - posX) / rayDirX;
      if (t <= 0.04) return null;
      const hy = posY + t * rayDirY;
      const localU = hy - mapY;
      if (localU < 0 || localU > 1) return null;
      if (isVert) {
        return { dist: t, wallX: localU, side: 0, wx: mapX + 0.5, wy: hy, vertical: true, openAmt };
      }
      if (slideDir >= 0) {
        if (localU < openAmt) return null;
        return { dist: t, wallX: localU - openAmt, side: 0, wx: mapX + 0.5, wy: hy };
      } else {
        if (localU > 1 - openAmt) return null;
        return { dist: t, wallX: localU + openAmt, side: 0, wx: mapX + 0.5, wy: hy };
      }
    }
  }

  /**
   * Wolfenstein 3D Receding Pushwall + DOOM Lowering Secret Block intersection!
   */
  static intersectPushwall(pw, mapX, mapY, posX, posY, rayDirX, rayDirY) {
    if (!pw || pw.progress >= 0.99) return null;
    const slide = Math.min(0.92, pw.progress * 1.12);
    if (pw.dirY !== 0) {
      if (Math.abs(rayDirY) < 1e-6) return null;
      const planeY = pw.dirY < 0 ? (mapY + 1 - slide) : (mapY + slide);
      const t = (planeY - posY) / rayDirY;
      if (t <= 0.04) return null;
      const hx = posX + t * rayDirX;
      const localU = hx - mapX;
      if (localU < 0 || localU > 1) return null;
      return { dist: t, wallX: localU, side: 1, wx: hx, wy: planeY };
    } else {
      if (Math.abs(rayDirX) < 1e-6) return null;
      const planeX = pw.dirX < 0 ? (mapX + 1 - slide) : (mapX + slide);
      const t = (planeX - posX) / rayDirX;
      if (t <= 0.04) return null;
      const hy = posY + t * rayDirY;
      const localU = hy - mapY;
      if (localU < 0 || localU > 1) return null;
      return { dist: t, wallX: localU, side: 0, wx: planeX, wy: hy };
    }
  }

  render(ctx, state) {
    const {
      player,
      level,
      doors,
      spritesToDraw,
      particles,
      tracers,
      lightShafts,
      decals,
      wallDecals,
      lights,
      time,
      lightning,
      lightningSeed,
      ambushAlarm,
      pushwalls,
      vgaDither,
      shakeX,
      shakeY,
    } = state;

    const useVga = vgaDither !== false;

    const buf = this.buf;
    const zBuffer = this.zBuffer;
    const pixelOccZ = this.pixelOccZ;
    const texSize = this.texSize;
    const texMask = this.texMask;
    const texShift = this.texShift;

    const ambBase = level.ambient || [0.56, 0.56, 0.72];
    const amb = [
      ambBase[0] + lightning * 0.58,
      ambBase[1] + lightning * 0.62,
      ambBase[2] + lightning * 0.78,
    ];
    this.updateLightmap(level, doors, lights, amb, time, ambushAlarm || 0, player.x, player.y);

    const posX = player.x;
    const posY = player.y;
    const eyeZ = player.eyeZ ?? 0.54;
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const planeX = -dirY * FOV_PLANE;
    const planeY = dirX * FOV_PLANE;

    // True Vertical Pitch Look + Head Bob + Recoil Pitch Kick + Shake!
    const pitchPx = Math.round((player.pitch || 0) * VIEW_H * 0.62);
    const bobPx = Math.round(player.bobY * 4.5 + player.pitchKick * 15 + (shakeY || 0));
    const horizon = Math.floor(VIEW_H / 2) + pitchPx + bobPx;

    const subDepth = eyeZ < -0.35 ? Math.min(1, (-eyeZ - 0.35) / 1.35) : 0;
    const baseFogR = level.fog[0] * (1 - subDepth * 0.65) + 5 * (subDepth * 0.65);
    const baseFogG = level.fog[1] * (1 - subDepth * 0.55) + 12 * (subDepth * 0.55);
    const baseFogB = level.fog[2] * (1 - subDepth * 0.45) + 18 * (subDepth * 0.45);
    const fogR = Math.min(255, baseFogR + lightning * 70 * (1 - subDepth));
    const fogG = Math.min(255, baseFogG + lightning * 72 * (1 - subDepth));
    const fogB = Math.min(255, baseFogB + lightning * 105 * (1 - subDepth));
    const fogDist = (level.fogDist || 14.5) * (1 - subDepth * 0.36);

    const skyKey = level.skyTex
      || (level.episode === 5 ? 'inferno'
        : level.episode === 4 ? 'cloud'
        : level.episode === 3 ? 'frozen'
        : level.episode === 2 ? 'witch_mire'
        : 'storm');
    const sky = this.textures.skies?.[skyKey] || this.textures.sky;
    const skyU32 = sky.u32;
    const floors = this.textures.floors;
    const ceilings = this.textures.ceilings;
    const walls = this.textures.walls;
    const animWalls = this.textures.animWalls || {};
    const floorMap = level.floorGrid;
    const ceilMap = level.ceilGrid;
    const floorHGrid = level.floorHGrid;
    const ceilHGrid = level.ceilHGrid;
    const map = level.grid;
    const mapH = level.h;
    const mapW = level.w;

    // Animated world textures: swirling portal (14), flickering windows (4), stained glass (6), secret runes (15), molten oven (20)!
    const tPos = Math.max(0, time || 0);
    const portalF = Math.floor(tPos * 6) % (animWalls[14]?.length || 1);
    const winF = Math.floor(tPos * 7.5 + Math.sin(tPos * 3.1) + 2) % (animWalls[4]?.length || 1);
    const glassF = Math.floor(tPos * 3.5) % (animWalls[6]?.length || 1);
    const runeF = Math.floor(tPos * 2.2) % (animWalls[15]?.length || 1);
    const ovenF = Math.floor(tPos * 5.0) % (animWalls[20]?.length || 1);
    const acidF = Math.floor(tPos * 4.2) % (floors.acid?.length || 1);
    const lavaF = Math.floor(tPos * 4.8) % (floors.lava?.length || 1);
    const teleF = Math.floor(tPos * 6.5) % (floors.telepad?.length || 1);
    const sewerF = Math.floor(tPos * 3.4) % (floors.sewer?.length || 1);
    const rootF = Math.floor(tPos * 2.6) % (animWalls[27]?.length || 1);
    const getWallU32 = (tile) => {
      if (tile === 14 && animWalls[14]) return animWalls[14][portalF].u32;
      if (tile === 4 && animWalls[4]) return animWalls[4][Math.abs(winF) % animWalls[4].length].u32;
      if (tile === 6 && animWalls[6]) return animWalls[6][glassF].u32;
      if (tile === 15 && animWalls[15]) return animWalls[15][runeF].u32;
      if (tile === 20 && animWalls[20]) return animWalls[20][ovenF].u32;
      if (tile === 27 && animWalls[27]) return animWalls[27][rootF].u32;
      return (walls[tile] || walls[1]).u32;
    };

    const defaultFloor = floors[level.floorTex]?.u32 || floors.stone.u32;
    const defaultCeil = level.ceilTex && ceilings[level.ceilTex] ? ceilings[level.ceilTex].u32 : ceilings.wood.u32;
    const stepTexU32 = walls[2].u32; // chiseled mossy stone for step risers
    const woodStepU32 = walls[3].u32; // timber for cottage porch risers & roof fascias!
    const manorFasciaU32 = walls[8].u32;
    const ironCrusherU32 = ceilings.iron ? ceilings.iron.u32 : walls[7].u32;

    const tmpLight = [0, 0, 0];

    let normAngle = player.angle % (Math.PI * 2);
    if (normAngle < 0) normAngle += Math.PI * 2;
    const skySpan = Math.round(sky.w * 0.425); // Aspect-true chunky retro 320x64 skybox!
    const skyOffsetX = Math.floor((normAngle / (Math.PI * 2)) * sky.w);

    // Group floor decals by tile
    const decalBuckets = new Map();
    if (decals && decals.length) {
      for (let i = 0; i < decals.length; i++) {
        const dc = decals[i];
        const key = (Math.floor(dc.y) << 8) | Math.floor(dc.x);
        let arr = decalBuckets.get(key);
        if (!arr) { arr = []; decalBuckets.set(key, arr); }
        arr.push(dc);
      }
    }

    // Group 3D wall decals (bullet holes, blast scorches & arterial blood splatters) by wall tile!
    const wallDecalBuckets = new Map();
    if (wallDecals && wallDecals.length) {
      for (let i = 0; i < wallDecals.length; i++) {
        const wd = wallDecals[i];
        const key = (wd.my << 8) | wd.mx;
        let arr = wallDecalBuckets.get(key);
        if (!arr) { arr = []; wallDecalBuckets.set(key, arr); }
        arr.push(wd);
      }
    }

    // Helper: draw vertical textured strip clipped to [yTop, yBot] using real world Z coordinates!
    const drawVerticalWallStrip = (x, yTop, yBot, worldTop, worldBot, dist, texU32, texX, lr, lg, lb, fogFactor, applyFloorAO, applyCeilAO, topEdgeHi = false, wallBucket = null, wallU = 0) => {
      const syTop = Math.floor(horizon - ((worldTop - eyeZ) * VIEW_H) / dist);
      const syBot = Math.floor(horizon - ((worldBot - eyeZ) * VIEW_H) / dist);
      const rawH = syBot - syTop;
      if (rawH <= 0) return;

      const drawStart = syTop < yTop ? yTop : syTop;
      const drawEnd = syBot > yBot ? yBot : syBot;
      if (drawStart > drawEnd) return;

      const worldSpan = Math.max(0.05, worldTop - worldBot);
      const vRepeat = worldSpan; // Tile 1:1 vertically per world unit so tall walls & steps never stretch!
      const texStep = (texSize * vRepeat) / rawH;
      let texPos = (drawStart - syTop) * texStep;
      const xB = x & 3;

      // Fast-path filter: only test decals whose horizontal span hits this column's texel-snapped qU!
      const qU = wallBucket ? (Math.floor(wallU * texSize) + 0.5) / texSize : 0;
      let colDecals = null;
      if (wallBucket) {
        for (let di = 0; di < wallBucket.length; di++) {
          const wd = wallBucket[di];
          const du = qU - wd.u;
          if (du * du < wd.rSq) {
            if (!colDecals) colDecals = [];
            colDecals.push(wd);
          }
        }
      }

      for (let y = drawStart; y <= drawEnd; y++) {
        const texY = Math.floor(texPos) & texMask;
        texPos += texStep;
        let ao = 1.0;
        if (topEdgeHi && y <= syTop + 1) {
          ao *= 1.32; // Crisp moonlit/lantern bevel edge along top of every stair step riser!
        }
        if (applyFloorAO) {
          const dBot = (syBot - y) / Math.max(1, rawH);
          if (dBot < 0.14) ao *= 0.65 + (dBot / 0.14) * 0.35;
        }
        if (applyCeilAO) {
          const dTop = (y - syTop) / Math.max(1, rawH);
          if (dTop < 0.1) ao *= 0.7 + (dTop / 0.1) * 0.3;
        }
        // Subtle 3D vertical cathedral light gradient: warm torchlit base -> moody dark upper vaults!
        const fracUp = 1 - (y - syTop) / Math.max(1, rawH);
        const worldZ = worldBot + fracUp * worldSpan;
        const vShade = worldZ > 1.15 ? Math.max(0.68, 1.0 - (worldZ - 1.15) * 0.24) : 1.04;
        const m = ao * vShade;

        let abgr = texU32[(texY << texShift) + texX];
        if (colDecals) {
          const qZ = (Math.floor(worldZ * texSize) + 0.5) / texSize;
          for (let di = 0; di < colDecals.length; di++) {
            const wd = colDecals[di];
            const du = qU - wd.u;
            const dz = qZ - wd.z;
            const d2 = du * du + dz * dz;
            if (d2 < wd.rSq) {
              abgr = (wd.coreAbgr && d2 < wd.rSq * 0.42) ? wd.coreAbgr : wd.abgr;
              break;
            }
          }
        }

        const idx = y * VIEW_W + x;
        const dith = BAYER_LUT[((y & 3) << 2) | xB];
        buf[idx] = Raycaster.shadeRGB(
          abgr, lr * m, lg * m, lb * m, fogFactor, fogR, fogG, fogB, dith, useVga
        );
        pixelOccZ[idx] = dist;
      }
    };

    // Helper: paint textured floor/ceiling span for a sector between screen rows [r0..r1]!
    const paintFlatSpan = (x, r0, r1, planeZ, isFloor, texU32, rayDirX, rayDirY, tileX, tileY) => {
      if (r0 > r1) return;
      const dz = isFloor ? (eyeZ - planeZ) : (planeZ - eyeZ);
      if (dz <= 0.01) return;
      const bucket = isFloor && decalBuckets.size > 0 ? decalBuckets.get((tileY << 8) | tileX) : null;
      const ceilDim = isFloor ? 1.0 : Math.max(0.62, 0.88 - Math.max(0, planeZ - 1.4) * 0.14);
      const fcTile = isFloor ? (floorMap?.[tileY]?.[tileX] || 0) : 0;
      const isGlowingFloor = fcTile === 4 || fcTile === 5 || fcTile === 9;
      const allowWet = isFloor && !isGlowingFloor && ((level.outdoor && planeZ <= 0.25) || planeZ < -0.1 || fcTile === 6 || fcTile === 7);
      const num = dz * VIEW_H;
      const xB = x & 3;

      let lr = amb[0], lg = amb[1], lb = amb[2];
      for (let y = r0; y <= r1; y++) {
        const dy = isFloor ? (y - horizon) : (horizon - y);
        if (dy <= 0) continue;
        const dist = num / dy;
        const wx = posX + rayDirX * dist;
        const wy = posY + rayDirY * dist;

        if (((y - r0) & 3) === 0) {
          if (isGlowingFloor) {
            const pulse = 1.05 + 0.12 * Math.sin(time * 4.5 + wx + wy);
            lr = pulse; lg = pulse; lb = pulse;
          } else {
            this.sampleLight(wx, wy, tmpLight);
            lr = tmpLight[0] * ceilDim;
            lg = tmpLight[1] * ceilDim;
            lb = tmpLight[2] * ceilDim;
          }
        }

        const tx = Math.floor(wx * texSize) & texMask;
        const ty = Math.floor(wy * texSize) & texMask;
        let abgr = texU32[(ty << texShift) + tx];
        let flr = lr, flg = lg, flb = lb;

        if (bucket) {
          for (let di = 0; di < bucket.length; di++) {
            const dc = bucket[di];
            const ddx = wx - dc.x;
            const ddy = wy - dc.y;
            if (ddx * ddx + ddy * ddy < dc.rSq) { abgr = dc.abgr; break; }
          }
        } else if (allowWet && dist < 10.5) {
          // Real-time Rain-Slicked Wet Stone Puddle Reflections (catches torch, fireball & moon sheen!)
          const pMask = Math.sin(wx * 2.1 + wy * 0.7) + Math.cos(wy * 2.3 - wx * 0.5);
          if (pMask > 0.92) {
            const rip = 0.85 + 0.22 * Math.sin(wx * 13 + time * 7.5) * Math.cos(wy * 13 - time * 6.2);
            const sheen = Math.min(1.0, (pMask - 0.92) * 1.8) * rip;
            flr = flr * (0.78 + sheen * 0.62) + 0.08 * sheen;
            flg = flg * (0.80 + sheen * 0.64) + 0.12 * sheen;
            flb = flb * (0.88 + sheen * 0.72) + 0.24 * sheen;
          }
        }

        const fogFactor = Math.min(0.95, Math.max(0, (dist - 1.6) / fogDist));
        const idx = y * VIEW_W + x;
        const dith = BAYER_LUT[((y & 3) << 2) | xB];
        buf[idx] = Raycaster.shadeRGB(abgr, flr, flg, flb, fogFactor, fogR, fogG, fogB, dith, useVga);
        pixelOccZ[idx] = dist;
      }
    };

    // Helper: paint chunky retro 320x64 sky slice in column x from [r0..r1]!
    const paintSkySpan = (x, r0, r1) => {
      if (r0 > r1) return;
      const sx = (skyOffsetX + Math.floor((x * skySpan) / VIEW_W)) % sky.w;
      const skyScaleH = VIEW_H * 0.72;
      const skyTopY = horizon - skyScaleH;
      const topRowAbgr = skyU32[sx];
      const topR = topRowAbgr & 255;
      const topG = (topRowAbgr >> 8) & 255;
      const topB = (topRowAbgr >> 16) & 255;
      const xB = x & 3;
      for (let y = r0; y <= r1; y++) {
        const rawSy = ((y - skyTopY) / skyScaleH) * sky.h;
        let sAbgr;
        if (rawSy < 0) {
          const t = Math.min(1, (-rawSy) / 18);
          const inv = 1 - t;
          const dith = useVga ? BAYER_LUT[((y & 3) << 2) | xB] : 0;
          let r = topR * inv + 7 * t + dith;
          let g = topG * inv + 6 * t + dith;
          let b = topB * inv + 18 * t + dith;
          // Crisp pixelated zenith stars locked to chunky sky texels!
          const starY = Math.floor((y - horizon) / 3);
          const h = (((sx * 374761393) ^ (starY * 668265263)) >>> 0) & 511;
          if (h < 2 && t > 0.22) {
            const star = (165 + h * 35) * t;
            r += star; g += star * 0.92; b += star * 1.1;
          }
          if (r < 0) r = 0; else if (r > 255) r = 255;
          if (g < 0) g = 0; else if (g > 255) g = 255;
          if (b < 0) b = 0; else if (b > 255) b = 255;
          sAbgr = useVga
            ? (0xff000000 | (((b | 0) & 0xf8) << 16) | (((g | 0) & 0xf8) << 8) | ((r | 0) & 0xf8))
            : (0xff000000 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0));
        } else {
          const sy = rawSy >= sky.h ? sky.h - 1 : (rawSy | 0);
          sAbgr = skyU32[sy * sky.w + sx];
        }
        if (lightning > 0.05) {
          let boostR = lightning * 145;
          let boostG = lightning * 155;
          let boostB = lightning * 195;
          // Crisp forked retro pixel lightning bolt splitting the storm sky!
          if (lightning > 0.35 && rawSy >= -10 && rawSy < sky.h - 4) {
            const bSeed = lightningSeed || 17;
            const syRow = Math.floor(rawSy);
            const boltBase = (bSeed * 37) % sky.w;
            const zig = Math.floor(Math.sin(syRow * 0.42 + bSeed) * 3.5 + Math.cos(syRow * 0.95) * 2.2);
            const distMain = Math.abs(((sx - (boltBase + zig) + sky.w * 2) % sky.w) - 0);
            const dWrap = Math.min(distMain, sky.w - distMain);
            // Forked branch splitting right midway down
            const forkOff = syRow > 18 ? Math.floor((syRow - 18) * 0.48 + Math.sin(syRow * 0.7) * 1.5) : 999;
            const dForkRaw = Math.abs(sx - ((boltBase + zig + forkOff) % sky.w));
            const dFork = Math.min(dForkRaw, sky.w - dForkRaw);
            if (dWrap === 0 || (syRow > 18 && syRow < 46 && dFork === 0)) {
              boostR = 255; boostG = 248; boostB = 255;
            } else if (dWrap === 1 || (syRow > 18 && syRow < 46 && dFork === 1)) {
              boostR += 110; boostG += 125; boostB += 185;
            }
          }
          const sr = Math.min(255, (sAbgr & 255) + boostR);
          const sg = Math.min(255, ((sAbgr >> 8) & 255) + boostG);
          const sb = Math.min(255, ((sAbgr >> 16) & 255) + boostB);
          sAbgr = 0xff000000 | ((sb | 0) << 16) | ((sg | 0) << 8) | (sr | 0);
        }
        buf[y * VIEW_W + x] = sAbgr;
      }
    };

    const getFloorTex = (mx, my) => {
      const fc = floorMap?.[my]?.[mx] || 0;
      if (fc === 1) return floors.cobble.u32;
      if (fc === 2) return floors.wood.u32;
      if (fc === 3) return floors.stone.u32;
      if (fc === 4 && floors.acid) return floors.acid[acidF].u32;
      if (fc === 5 && floors.lava) return floors.lava[lavaF].u32;
      if (fc === 6 && floors.ice) return floors.ice.u32;
      if (fc === 7 && floors.marble) return floors.marble.u32;
      if (fc === 8 && floors.basalt) return floors.basalt.u32;
      if (fc === 9 && floors.telepad) return floors.telepad[teleF].u32;
      if (fc === 10 && floors.sewer) return floors.sewer[sewerF].u32;
      return defaultFloor;
    };

    const getCeilTex = (mx, my) => {
      const cc = ceilMap?.[my]?.[mx] || 0;
      if (cc === 3 && ceilings.iron) return ceilings.iron.u32;
      if (cc === 2) return ceilings.stone.u32;
      if (cc === 1) return ceilings.wood.u32;
      return defaultCeil;
    };

    const startMapX = Math.floor(posX);
    const startMapY = Math.floor(posY);

    // Clear per-pixel occlusion depth to far horizon
    pixelOccZ.fill(100.0);

    // ------------------------------------------------------------------
    // 1. TRUE FRONT-TO-BACK MULTI-HEIGHT COLUMN-SPAN RAYCASTING!
    // ------------------------------------------------------------------
    for (let x = 0; x < VIEW_W; x++) {
      this.midHits[x].length = 0;

      const cameraX = (2 * x) / VIEW_W - 1;
      const rayDirX = dirX + planeX * cameraX;
      const rayDirY = dirY + planeY * cameraX;

      let mapX = startMapX;
      let mapY = startMapY;

      const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

      let stepX, stepY, sideDistX, sideDistY;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (posX - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - posX) * deltaDistX;
      }
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (posY - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - posY) * deltaDistY;
      }

      let yTop = 0;
      let yBot = VIEW_H - 1;
      const inStart = startMapY >= 0 && startMapY < mapH && startMapX >= 0 && startMapX < mapW;
      let curFloorH = inStart ? floorHGrid[startMapY][startMapX] : 0;
      let curCeilH = inStart ? ceilHGrid[startMapY][startMapX] : 0;
      let curHasCeil = inStart ? ((ceilMap?.[startMapY]?.[startMapX] || 0) > 0) : false;
      let curFloorTex = getFloorTex(startMapX, startMapY);
      let curCeilTex = getCeilTex(startMapX, startMapY);
      let curX = startMapX;
      let curY = startMapY;
      let finalZ = 100.0;

      // Check if standing inside a partially open door tile
      if (inStart && isDoorTile(map[startMapY][startMapX])) {
        const door = doors.get(`${startMapX},${startMapY}`);
        const dHit = Raycaster.intersectDoor(door, startMapX, startMapY, posX, posY, rayDirX, rayDirY);
        if (dHit) {
          const dDist = dHit.dist;
          const doorTop = curFloorH + 1.15;
          const syTop = Math.floor(horizon - ((doorTop - eyeZ) * VIEW_H) / dDist);
          const texX = Math.min(texSize - 1, Math.max(0, Math.floor(dHit.wallX * texSize)));
          this.sampleLight(dHit.wx, dHit.wy, tmpLight);
          const fogF = Math.min(0.95, Math.max(0, (dDist - 1.6) / fogDist));
          if (dHit.vertical) {
            const lift = dHit.openAmt * (doorTop - curFloorH);
            const raisedBot = curFloorH + lift;
            const syRaisedBot = Math.floor(horizon - ((raisedBot - eyeZ) * VIEW_H) / dDist);
            if (curHasCeil) paintFlatSpan(x, yTop, Math.min(yBot, syTop - 1), curCeilH, false, curCeilTex, rayDirX, rayDirY, curX, curY);
            else paintSkySpan(x, yTop, Math.min(yBot, syTop - 1));
            const clipTop = Math.max(yTop, syTop);
            drawVerticalWallStrip(x, clipTop, yBot, doorTop + lift, raisedBot, dDist, walls[map[startMapY][startMapX]].u32, texX, tmpLight[0], tmpLight[1], tmpLight[2], fogF, false, true);
            yTop = Math.max(yTop, syRaisedBot + 1);
            if (yTop > yBot) {
              zBuffer[x] = dDist;
              continue;
            }
          } else {
            const syBot = Math.floor(horizon - ((curFloorH - eyeZ) * VIEW_H) / dDist);
            paintFlatSpan(x, Math.max(yTop, syBot + 1), yBot, curFloorH, true, curFloorTex, rayDirX, rayDirY, curX, curY);
            if (curHasCeil) paintFlatSpan(x, yTop, Math.min(yBot, syTop - 1), curCeilH, false, curCeilTex, rayDirX, rayDirY, curX, curY);
            else paintSkySpan(x, yTop, Math.min(yBot, syTop - 1));
            drawVerticalWallStrip(x, yTop, yBot, doorTop, curFloorH, dDist, walls[map[startMapY][startMapX]].u32, texX, tmpLight[0], tmpLight[1], tmpLight[2], fogF, true, true);
            zBuffer[x] = dDist;
            continue;
          }
        }
      }

      for (let iter = 0; iter < 54 && yTop <= yBot; iter++) {
        let side;
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }

        const edgeDist = Math.max(0.04, side === 0 ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY));

        // 1. Paint CURRENT sector's visible floor & ceiling up to this boundary edgeDist!
        const syFloorEdge = Math.floor(horizon - ((curFloorH - eyeZ) * VIEW_H) / edgeDist);
        if (syFloorEdge < yBot) {
          const fStart = Math.max(yTop, syFloorEdge + 1);
          paintFlatSpan(x, fStart, yBot, curFloorH, true, curFloorTex, rayDirX, rayDirY, curX, curY);
          yBot = Math.min(yBot, syFloorEdge);
        }

        if (curHasCeil) {
          const syCeilEdge = Math.floor(horizon - ((curCeilH - eyeZ) * VIEW_H) / edgeDist);
          if (syCeilEdge > yTop) {
            const cEnd = Math.min(yBot, syCeilEdge - 1);
            paintFlatSpan(x, yTop, cEnd, curCeilH, false, curCeilTex, rayDirX, rayDirY, curX, curY);
            yTop = Math.max(yTop, syCeilEdge);
          }
        }

        if (yTop > yBot) { finalZ = edgeDist; break; }

        // Out of map bounds -> close with outer boundary wall
        if (mapX < 0 || mapY < 0 || mapX >= mapW || mapY >= mapH) {
          finalZ = edgeDist;
          if (!curHasCeil) paintSkySpan(x, yTop, yBot);
          break;
        }

        const cell = map[mapY][mapX];
        const nextFloorH = floorHGrid[mapY][mapX];
        const nextCeilH = ceilHGrid[mapY][mapX];
        const nextHasCeil = (ceilMap?.[mapY]?.[mapX] || 0) > 0;
        const hitWx = posX + edgeDist * rayDirX;
        const hitWy = posY + edgeDist * rayDirY;
        let wallX = side === 0 ? hitWy : hitWx;
        wallX -= Math.floor(wallX);

        // 2. SOLID WALL HIT! (Skip doors, see-through mid-walls & active sliding Wolf3D pushwalls!)
        if (cell !== 0 && cell !== PUSHWALL_TILE && !isDoorTile(cell) && !isSeeThroughWall(cell)) {
          const prevCell = map[curY]?.[curX] || 0;
          const isJamb = isDoorTile(prevCell);
          const renderTile = isJamb ? 2 : cell;
          const texU32 = getWallU32(renderTile);

          let texX = Math.floor(wallX * texSize);
          if (texX < 0) texX = 0; else if (texX >= texSize) texX = texSize - 1;
          if (side === 0 && rayDirX > 0) texX = texSize - texX - 1;
          if (side === 1 && rayDirY < 0) texX = texSize - texX - 1;

          const wallTop = curHasCeil
            ? curCeilH
            : (nextHasCeil && nextCeilH > curFloorH + 0.9 ? nextCeilH + 0.16 : getOutdoorWallTop(renderTile, curFloorH));
          const syWallTop = Math.floor(horizon - ((wallTop - eyeZ) * VIEW_H) / edgeDist);

          // If outdoor sky is visible ABOVE this wall (e.g. cottage wall vs tall sky!), draw sky above it!
          if (!curHasCeil && syWallTop > yTop) {
            paintSkySpan(x, yTop, Math.min(yBot, syWallTop - 1));
          }

          this.sampleLight(hitWx - rayDirX * 0.14, hitWy - rayDirY * 0.14, tmpLight);
          const dc = (side === 1 ? 0.78 : 1.0) * (isJamb ? 0.82 : 1.0);
          let lr = tmpLight[0] * dc, lg = tmpLight[1] * dc, lb = tmpLight[2] * dc;
          if (renderTile === 4 || renderTile === 6 || renderTile === 14 || renderTile === 20 || renderTile === 23 || renderTile === 24) {
            const pulse = 0.9 + Math.sin(time * 4.2 + hitWx) * 0.08;
            lr = Math.max(lr, pulse); lg = Math.max(lg, pulse * 0.92); lb = Math.max(lb, pulse * 0.88);
          } else if (renderTile === 27) {
            // Subtle eerie bioluminescent teal-emerald cave fungi glow on deep root walls!
            const glow = 0.42 + Math.sin(time * 2.8 + hitWx * 1.3 + hitWy) * 0.12;
            lr = Math.max(lr, glow * 0.55); lg = Math.max(lg, glow * 1.15); lb = Math.max(lb, glow * 1.1);
          }
          const fogF = Math.min(0.95, Math.max(0, (edgeDist - 1.6) / fogDist));
          const wBucket = wallDecalBuckets.size > 0 ? wallDecalBuckets.get((mapY << 8) | mapX) : null;
          drawVerticalWallStrip(x, yTop, yBot, wallTop, curFloorH, edgeDist, texU32, texX, lr, lg, lb, fogF, true, curHasCeil, false, wBucket, wallX);
          finalZ = edgeDist;
          yTop = yBot + 1;
          break;
        }

        // 2b. ACTIVE WOLFENSTEIN 3D SLIDING + DOOM LOWERING SECRET PUSHWALL!
        if (cell === PUSHWALL_TILE && pushwalls) {
          const pw = pushwalls.get(`${mapX},${mapY}`);
          const pHit = Raycaster.intersectPushwall(pw, mapX, mapY, posX, posY, rayDirX, rayDirY);
          if (pHit && yTop <= yBot) {
            const pDist = pHit.dist;
            const pwBase = Math.max(curFloorH, nextFloorH);
            const fullTop = curHasCeil ? curCeilH : (nextHasCeil ? nextCeilH + 0.14 : pwBase + 1.48);
            const sink = pw.progress > 0.56 ? Math.min(1, (pw.progress - 0.56) / 0.44) : 0;
            const pwTop = pwBase + (fullTop - pwBase) * (1 - sink);
            if (pwTop > pwBase + 0.02) {
              const syPwBot = Math.floor(horizon - ((pwBase - eyeZ) * VIEW_H) / pDist);
              const syPwTop = Math.floor(horizon - ((pwTop - eyeZ) * VIEW_H) / pDist);
              if (syPwBot < yBot) {
                paintFlatSpan(x, Math.max(yTop, syPwBot + 1), yBot, pwBase, true, getFloorTex(mapX, mapY), rayDirX, rayDirY, mapX, mapY);
                yBot = Math.min(yBot, syPwBot);
              }
              const pTexX = Math.min(texSize - 1, Math.max(0, Math.floor(pHit.wallX * texSize)));
              this.sampleLight(pHit.wx - rayDirX * 0.14, pHit.wy - rayDirY * 0.14, tmpLight);
              const dc = pHit.side === 1 ? 0.78 : 1.0;
              const fogF = Math.min(0.95, Math.max(0, (pDist - 1.6) / fogDist));
              drawVerticalWallStrip(x, yTop, yBot, pwTop, pwBase, pDist, getWallU32(15), pTexX, tmpLight[0] * dc, tmpLight[1] * dc, tmpLight[2] * dc, fogF, true, false, true);
              if (syPwTop <= yTop) {
                finalZ = pDist;
                yTop = yBot + 1;
                break;
              }
              yBot = Math.min(yBot, syPwTop - 1);
            }
          }
        }

        // 3. MID-WALLS (See-Through Iron Grate 16 OR Low Mossy Garden Parapet Wall 17)
        if (cell === GRATE_TILE || cell === LOW_WALL_TILE) {
          const distHit = cell === GRATE_TILE
            ? (side === 0
              ? (mapX - posX + (1 - stepX) / 2 + stepX * 0.5) / rayDirX
              : (mapY - posY + (1 - stepY) / 2 + stepY * 0.5) / rayDirY)
            : edgeDist;
          if (distHit > 0.08) {
            const gHitX = posX + distHit * rayDirX;
            const gHitY = posY + distHit * rayDirY;
            let localU = side === 0 ? (gHitY - mapY) : (gHitX - mapX);
            if (cell === LOW_WALL_TILE) localU -= Math.floor(localU);
            if (localU >= 0 && localU <= 1) {
              this.midHits[x].push({
                tile: cell,
                dist: distHit,
                wallX: localU,
                side,
                wx: gHitX,
                wy: gHitY,
                baseH: Math.max(curFloorH, nextFloorH),
                ceilH: nextHasCeil ? nextCeilH : (curHasCeil ? curCeilH : Math.max(curFloorH, nextFloorH) + 1.15),
                clipTop: yTop,
                clipBot: yBot,
              });
            }
          }
        }

        // 4. STEP RISER BEFORE DOORS/PORTALS (so raised porch doors & ledges sit cleanly on their steps!)
        if (nextFloorH > curFloorH + 0.005) {
          const syStepTop = Math.floor(horizon - ((nextFloorH - eyeZ) * VIEW_H) / edgeDist);
          const riserTex = (floorMap?.[mapY]?.[mapX] === 2) ? woodStepU32 : stepTexU32;
          const rTexX = Math.min(texSize - 1, Math.max(0, Math.floor(wallX * texSize)));
          this.sampleLight(hitWx - rayDirX * 0.12, hitWy - rayDirY * 0.12, tmpLight);
          const dc = side === 1 ? 0.8 : 1.0;
          const fogF = Math.min(0.95, Math.max(0, (edgeDist - 1.6) / fogDist));
          drawVerticalWallStrip(x, yTop, yBot, nextFloorH, curFloorH, edgeDist, riserTex, rTexX, tmpLight[0] * dc, tmpLight[1] * dc, tmpLight[2] * dc, fogF, true, false, true);
          yBot = Math.min(yBot, syStepTop);
        }

        if (yTop > yBot) { finalZ = edgeDist; break; }

        // 5. FIXED-ORIENTATION RECESSED SLIDING DOOR!
        if (isDoorTile(cell)) {
          const door = doors.get(`${mapX},${mapY}`);
          const dHit = Raycaster.intersectDoor(door, mapX, mapY, posX, posY, rayDirX, rayDirY);
          const prevCell = map[curY]?.[curX] || 0;
          const doorBaseH = Math.max(curFloorH, nextFloorH);
          const doorTopH = doorBaseH + 1.12;
          const roofH = curHasCeil ? curCeilH : (nextHasCeil ? nextCeilH + 0.16 : doorTopH + 0.2);

          // Draw archway lintel ONLY on exterior/room entry edges — never on the internal seam between double doors!
          if (!isDoorTile(prevCell) && roofH > doorTopH + 0.02) {
            const syRoofTop = Math.floor(horizon - ((roofH - eyeZ) * VIEW_H) / edgeDist);
            const syLintelBot = Math.floor(horizon - ((doorTopH - eyeZ) * VIEW_H) / edgeDist);
            if (!curHasCeil && syRoofTop > yTop) {
              paintSkySpan(x, yTop, Math.min(yBot, syRoofTop - 1));
            }
            const lTex = level.floorTex === 'wood' ? manorFasciaU32 : (floorMap?.[mapY]?.[mapX] === 2 ? woodStepU32 : stepTexU32);
            const lTexX = Math.min(texSize - 1, Math.max(0, Math.floor(wallX * texSize)));
            this.sampleLight(hitWx - rayDirX * 0.12, hitWy - rayDirY * 0.12, tmpLight);
            const dc = side === 1 ? 0.78 : 1.0;
            const fogF = Math.min(0.95, Math.max(0, (edgeDist - 1.6) / fogDist));
            drawVerticalWallStrip(x, yTop, yBot, roofH, doorTopH, edgeDist, lTex, lTexX, tmpLight[0] * dc, tmpLight[1] * dc, tmpLight[2] * dc, fogF, false, false);
            yTop = Math.max(yTop, syLintelBot + 1);
          }

          if (dHit && yTop <= yBot) {
            const dDist = dHit.dist;
            const syDoorTop = Math.floor(horizon - ((doorTopH - eyeZ) * VIEW_H) / dDist);
            const syDoorBot = Math.floor(horizon - ((doorBaseH - eyeZ) * VIEW_H) / dDist);
            const dTexX = Math.min(texSize - 1, Math.max(0, Math.floor(dHit.wallX * texSize)));
            this.sampleLight(dHit.wx - rayDirX * 0.15, dHit.wy - rayDirY * 0.15, tmpLight);
            const dc = dHit.side === 1 ? 0.82 : 1.0;
            const fogF = Math.min(0.95, Math.max(0, (dDist - 1.6) / fogDist));

            if (dHit.vertical) {
              // DOOM VERTICAL-RISING IRON GATE! Slides UP into the lintel, revealing claws & room floor underneath!
              const lift = dHit.openAmt * (doorTopH - doorBaseH);
              const raisedBot = doorBaseH + lift;
              const syRaisedBot = Math.floor(horizon - ((raisedBot - eyeZ) * VIEW_H) / dDist);
              if (syDoorTop > yTop) {
                paintFlatSpan(x, yTop, Math.min(yBot, syDoorTop - 1), doorTopH, false, getCeilTex(mapX, mapY), rayDirX, rayDirY, mapX, mapY);
                yTop = Math.max(yTop, syDoorTop);
              }
              if (yTop <= yBot && syRaisedBot >= yTop) {
                drawVerticalWallStrip(x, yTop, yBot, doorTopH + lift, raisedBot, dDist, walls[cell].u32, dTexX, tmpLight[0] * dc, tmpLight[1] * dc, tmpLight[2] * dc, fogF, false, true);
              }
              if (syRaisedBot >= yBot) {
                if (syDoorBot < yBot) {
                  paintFlatSpan(x, Math.max(yTop, syDoorBot + 1), yBot, doorBaseH, true, getFloorTex(mapX, mapY), rayDirX, rayDirY, mapX, mapY);
                }
                finalZ = dDist;
                yTop = yBot + 1;
                break;
              }
              yTop = Math.max(yTop, syRaisedBot + 1);
            } else {
              // Paint recessed doorframe ceiling underside between lintel edge and door panel!
              if (syDoorTop > yTop) {
                paintFlatSpan(x, yTop, Math.min(yBot, syDoorTop - 1), doorTopH, false, getCeilTex(mapX, mapY), rayDirX, rayDirY, mapX, mapY);
                yTop = Math.max(yTop, syDoorTop);
              }
              // Paint threshold floor strip leading up to recessed door midpoint!
              if (syDoorBot < yBot) {
                paintFlatSpan(x, Math.max(yTop, syDoorBot + 1), yBot, doorBaseH, true, getFloorTex(mapX, mapY), rayDirX, rayDirY, mapX, mapY);
                yBot = Math.min(yBot, syDoorBot);
              }
              drawVerticalWallStrip(x, yTop, yBot, doorTopH, doorBaseH, dDist, walls[cell].u32, dTexX, tmpLight[0] * dc, tmpLight[1] * dc, tmpLight[2] * dc, fogF, true, true);
              finalZ = dDist;
              yTop = yBot + 1;
              break;
            }
          }
        }

        // 6. CEILING DROP / EXTERIOR ROOF FASCIA when looking from sky or tall hall into a lower-roofed room or deep basement stairwell!
        if (nextHasCeil && (!curHasCeil || nextCeilH < curCeilH - 0.005)) {
          const fasciaTop = curHasCeil ? curCeilH : nextCeilH + 0.34;
          const syFasciaTop = Math.floor(horizon - ((fasciaTop - eyeZ) * VIEW_H) / edgeDist);
          const syFasciaBot = Math.floor(horizon - ((nextCeilH - eyeZ) * VIEW_H) / edgeDist);
          if (!curHasCeil && syFasciaTop > yTop) {
            paintSkySpan(x, yTop, Math.min(yBot, syFasciaTop - 1));
          }
          const cCode = ceilMap?.[mapY]?.[mapX] || 0;
          const isCrawlArch = nextFloorH < -0.5 && (nextCeilH - nextFloorH) < 0.78;
          const fTex = cCode === 3 ? ironCrusherU32 : (isCrawlArch ? getWallU32(27) : (cCode === 1 ? woodStepU32 : stepTexU32));
          const fTexX = Math.min(texSize - 1, Math.max(0, Math.floor(wallX * texSize)));
          this.sampleLight(hitWx - rayDirX * 0.12, hitWy - rayDirY * 0.12, tmpLight);
          const dc = side === 1 ? 0.78 : 1.0;
          const fogF = Math.min(0.95, Math.max(0, (edgeDist - 1.6) / fogDist));
          drawVerticalWallStrip(x, yTop, yBot, fasciaTop, nextCeilH, edgeDist, fTex, fTexX, tmpLight[0] * dc, tmpLight[1] * dc, tmpLight[2] * dc, fogF, false, false);
          yTop = Math.max(yTop, syFasciaBot + 1);
        }

        // Advance active sector state into the new tile!
        curX = mapX;
        curY = mapY;
        curFloorH = nextFloorH;
        curCeilH = nextCeilH;
        curHasCeil = nextHasCeil;
        curFloorTex = getFloorTex(mapX, mapY);
        curCeilTex = getCeilTex(mapX, mapY);
      }

      // If any vertical sky window remained open at max range, fill sky cleanly
      if (yTop <= yBot) {
        paintSkySpan(x, yTop, yBot);
      }
      zBuffer[x] = finalZ;
    }

    // ------------------------------------------------------------------
    // 2. MID-WALLS (GRATES & LOW STONE PARAPETS) RESPECTING SECTOR ELEVATION & WRITING pixelOccZ!
    // ------------------------------------------------------------------
    const grateTex = walls[GRATE_TILE].u32;
    const lowWallTex = walls[2].u32;

    for (let x = 0; x < VIEW_W; x++) {
      const hits = this.midHits[x];
      if (hits.length === 0) continue;
      for (let hi = hits.length - 1; hi >= 0; hi--) {
        const mh = hits[hi];
        const isLow = mh.tile === LOW_WALL_TILE;
        const topZ = isLow ? mh.baseH + 0.52 : Math.max(mh.baseH + 1.15, mh.ceilH ?? (mh.baseH + 1.15));
        const botZ = mh.baseH;
        const rawStart = Math.floor(horizon - ((topZ - eyeZ) * VIEW_H) / mh.dist);
        const rawEnd = Math.floor(horizon - ((botZ - eyeZ) * VIEW_H) / mh.dist);
        const totalH = Math.max(1, rawEnd - rawStart);
        const drawStart = Math.max(mh.clipTop, rawStart);
        const drawEnd = Math.min(mh.clipBot, rawEnd);
        if (drawStart > drawEnd) continue;

        const texX = Math.min(texSize - 1, Math.max(0, Math.floor(mh.wallX * texSize)));
        this.sampleLight(mh.wx, mh.wy, tmpLight);
        const dc = mh.side === 1 ? 0.78 : 1.0;
        const lr = tmpLight[0] * dc, lg = tmpLight[1] * dc, lb = tmpLight[2] * dc;
        const fogFactor = Math.min(0.95, Math.max(0, (mh.dist - 1.6) / fogDist));
        const srcTex = isLow ? lowWallTex : grateTex;
        const step = (isLow ? texSize * 0.52 : texSize * Math.max(1.0, topZ - botZ)) / totalH;
        let texPos = (drawStart - rawStart) * step;

        for (let y = drawStart; y <= drawEnd; y++) {
          const texY = Math.floor(texPos) & texMask;
          texPos += step;
          const idx = y * VIEW_W + x;
          if (mh.dist >= pixelOccZ[idx]) continue;
          const abgr = srcTex[(texY << texShift) + texX];
          if (!isLow && (abgr >>> 24) < 128) continue;
          const ao = isLow && y < rawStart + 2 ? 1.24 : 1.0;
          const dith = BAYER_LUT[((y & 3) << 2) | (x & 3)];
          buf[idx] = Raycaster.shadeRGB(abgr, lr * ao, lg * ao, lb * ao, fogFactor, fogR, fogG, fogB, dith, useVga);
          pixelOccZ[idx] = mh.dist;
        }
      }
    }

    // ------------------------------------------------------------------
    // 3. TRUE 3D ELEVATION BILLBOARD SPRITES (Sorted by camera transformY & clipped by pixelOccZ!)
    // ------------------------------------------------------------------
    const invDet = 1.0 / (planeX * dirY - dirX * planeY);
    const visibleSprites = [];
    for (let i = 0; i < spritesToDraw.length; i++) {
      const s = spritesToDraw[i];
      const dx = s.x - posX;
      const dy = s.y - posY;
      const transformY = invDet * (-planeY * dx + planeX * dy);
      if (transformY <= 0.14 || transformY > fogDist * 1.25) continue;
      const transformX = invDet * (dirY * dx - dirX * dy);
      visibleSprites.push({ s, transformX, transformY });
    }
    visibleSprites.sort((a, b) => b.transformY - a.transformY);

    const bloomSprites = [];

    for (let i = 0; i < visibleSprites.length; i++) {
      const { s, transformX, transformY } = visibleSprites[i];

      const spriteScreenX = Math.floor((VIEW_W / 2) * (1 + transformX / transformY));
      const scale = s.scale || 1.0;
      const spriteH = Math.abs(Math.floor((VIEW_H / transformY) * scale));
      const spriteW = Math.abs(Math.floor((VIEW_H / transformY) * scale * (s.aspect || 1.0)));

      // Grounded cleanly on true 3D elevation s.z (floor height + hover/jump lift)!
      const baseZ = (s.z ?? 0) - (s.vShift || 0);
      const drawEndY = Math.floor(horizon - ((baseZ - eyeZ) * VIEW_H) / transformY);
      const drawStartY = drawEndY - spriteH;
      const drawStartX = Math.floor(-spriteW / 2 + spriteScreenX);
      const drawEndX = Math.floor(spriteW / 2 + spriteScreenX);

      const clampStartY = drawStartY < 0 ? 0 : drawStartY;
      const clampEndY = drawEndY >= VIEW_H ? VIEW_H - 1 : drawEndY;
      const clampStartX = drawStartX < 0 ? 0 : drawStartX;
      const clampEndX = drawEndX >= VIEW_W ? VIEW_W - 1 : drawEndX;

      if (clampStartX > clampEndX || clampStartY > clampEndY) continue;

      // Grounded elliptical shadow on the sprite's true floor elevation (s.groundZ ?? s.z ?? 0)!
      if (s.shadow) {
        const gndZ = s.groundZ ?? s.z ?? 0;
        const shY = Math.floor(horizon - ((gndZ - eyeZ) * VIEW_H) / transformY);
        if (shY >= 0 && shY < VIEW_H) {
          const shRx = Math.max(3, Math.floor(spriteW * 0.34));
          const shRy = Math.max(1, Math.floor(spriteH * 0.06));
          const sy0 = Math.max(0, shY - shRy);
          const sy1 = Math.min(VIEW_H - 1, shY + shRy);
          const sx0 = Math.max(0, spriteScreenX - shRx);
          const sx1 = Math.min(VIEW_W - 1, spriteScreenX + shRx);
          for (let py = sy0; py <= sy1; py++) {
            const ny = (py - shY) / Math.max(1, shRy);
            const shDist = (eyeZ > gndZ && py > horizon)
              ? ((eyeZ - gndZ) * VIEW_H) / (py - horizon)
              : transformY;
            const row = py * VIEW_W;
            for (let px = sx0; px <= sx1; px++) {
              const idx = row + px;
              if (shDist >= pixelOccZ[idx] + 0.09) continue;
              const nx = (px - spriteScreenX) / shRx;
              if (nx * nx + ny * ny <= 1) {
                const cur = buf[idx];
                buf[idx] = 0xff000000 | (((cur >> 16) & 255) >> 1) << 16 | (((cur >> 8) & 255) >> 1) << 8 | ((cur & 255) >> 1);
              }
            }
          }
        }
      }

      const surface = s.surface;
      const sw = surface.w;
      const sh = surface.h;
      const su32 = surface.u32;

      const fogFactor = s.fullbright ? 0 : Math.min(0.95, Math.max(0, (transformY - 1.6) / fogDist));
      let lr = 1, lg = 1, lb = 1;
      if (!s.fullbright) {
        this.sampleLight(s.x, s.y, tmpLight);
        lr = Math.min(1.85, tmpLight[0] * 1.15);
        lg = Math.min(1.85, tmpLight[1] * 1.15);
        lb = Math.min(1.85, tmpLight[2] * 1.15);
      }

      let visiblePixels = 0;
      for (let stripe = clampStartX; stripe <= clampEndX; stripe++) {
        const texX = Math.floor(((stripe - drawStartX) * sw) / spriteW);
        if (texX < 0 || texX >= sw) continue;

        for (let y = clampStartY; y <= clampEndY; y++) {
          const idx = y * VIEW_W + stripe;
          if (transformY >= pixelOccZ[idx] + 0.05) continue;
          const texY = Math.floor(((y - drawStartY) * sh) / spriteH);
          if (texY < 0 || texY >= sh) continue;
          const abgr = su32[texY * sw + texX];
          if ((abgr >>> 24) < 128) continue;
          visiblePixels++;
          if (s.hurtFlash) {
            const r = Math.min(255, (abgr & 255) + 150);
            const g = Math.min(255, ((abgr >> 8) & 255) * 0.5 + 36);
            const b = Math.min(255, ((abgr >> 16) & 255) * 0.5 + 36);
            buf[idx] = 0xff000000 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
            pixelOccZ[idx] = transformY;
          } else if (s.spectre) {
            // Classic 1993 DOOM Spectre Partial-Invisibility Shadow-Fuzz!
            const fuzzShift = (((stripe * 13 + y * 7 + ((time * 24) | 0)) & 3) === 0) ? 1 : 0;
            const bg = buf[Math.max(0, Math.min(buf.length - 1, idx + fuzzShift))];
            const sr = abgr & 255, sg = (abgr >> 8) & 255, sb = (abgr >> 16) & 255;
            const br = bg & 255, bgc = (bg >> 8) & 255, bb = (bg >> 16) & 255;
            const nr = (br * 0.54 + sr * 0.22) | 0;
            const ng = (bgc * 0.52 + sg * 0.18) | 0;
            const nb = Math.min(255, (bb * 0.58 + sb * 0.28 + 14) | 0);
            buf[idx] = 0xff000000 | (nb << 16) | (ng << 8) | nr;
          } else if (s.fullbright) {
            buf[idx] = abgr;
            pixelOccZ[idx] = transformY;
          } else {
            buf[idx] = Raycaster.shadeRGB(abgr, lr, lg, lb, fogFactor, fogR, fogG, fogB);
            pixelOccZ[idx] = transformY;
          }
        }
      }

      if (visiblePixels > 8 && s.bloom) {
        const bsy = Math.min(VIEW_H - 1, Math.max(0, Math.floor(drawStartY + spriteH * (s.bloomY ?? 0.35))));
        const bsx = Math.min(VIEW_W - 1, Math.max(0, spriteScreenX));
        if (transformY <= pixelOccZ[bsy * VIEW_W + bsx] + 0.15) {
          bloomSprites.push({
            sx: spriteScreenX,
            sy: bsy,
            r: Math.max(10, Math.min(92, spriteH * (s.bloomR ?? 0.45))),
            color: s.bloom,
          });
        }
      }

      if (visiblePixels > 12 && s.hpBar && transformY < 9.5) {
        bloomSprites.push({
          hpBar: true,
          sx: spriteScreenX,
          sy: Math.max(8, drawStartY - 6),
          w: Math.max(24, Math.min(64, Math.floor(spriteW * 0.6))),
          ratio: s.hpBar.ratio,
          name: s.hpBar.name,
        });
      }
    }

    // ------------------------------------------------------------------
    // 4. TRUE 3D WORLD-SPACE PARTICLES (Using exact eyeZ & pixelOccZ!)
    // ------------------------------------------------------------------
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dx = p.x - posX;
      const dy = p.y - posY;
      const transformY = invDet * (-planeY * dx + planeX * dy);
      if (transformY <= 0.14) continue;
      const transformX = invDet * (dirY * dx - dirX * dy);

      const sx = Math.floor((VIEW_W / 2) * (1 + transformX / transformY));
      if (sx < 0 || sx >= VIEW_W) continue;
      const sy = Math.floor(horizon - ((p.z - eyeZ) * VIEW_H) / transformY);

      if (p.streak) {
        // Slanted 3D falling rain streak (only falls outdoors, cleanly occluded by roofs & walls!)
        const len = Math.max(2, Math.min(12, Math.floor(9 / transformY)));
        for (let k = 0; k < len; k++) {
          const px = sx - (k >> 2);
          const py = sy + k;
          if (px < 0 || px >= VIEW_W || py < 0 || py >= VIEW_H) continue;
          const idx = py * VIEW_W + px;
          if (transformY >= pixelOccZ[idx]) continue;
          buf[idx] = p.abgr;
        }
        continue;
      }

      const sz = Math.max(1, Math.min(5, Math.floor((p.size || 2.5) / transformY)));

      for (let py = sy - sz; py <= sy + sz; py++) {
        if (py < 0 || py >= VIEW_H) continue;
        const row = py * VIEW_W;
        for (let px = sx - sz; px <= sx + sz; px++) {
          if (px < 0 || px >= VIEW_W) continue;
          if (transformY >= pixelOccZ[row + px]) continue;
          buf[row + px] = p.abgr;
        }
      }
    }

    // ------------------------------------------------------------------
    // 4b. BLAZING 3D HITSCAN SILVER BULLET & SHOTGUN PELLET TRACERS!
    // ------------------------------------------------------------------
    if (tracers && tracers.length > 0) {
      for (let i = 0; i < tracers.length; i++) {
        const tr = tracers[i];
        const steps = tr.steps || 14;
        const abgr = tr.abgr;
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          const wx = tr.x0 + (tr.x1 - tr.x0) * f;
          const wy = tr.y0 + (tr.y1 - tr.y0) * f;
          const wz = tr.z0 + (tr.z1 - tr.z0) * f;
          const dx = wx - posX;
          const dy = wy - posY;
          const ty = invDet * (-planeY * dx + planeX * dy);
          if (ty <= 0.18) continue;
          const tx = invDet * (dirY * dx - dirX * dy);
          const sx = Math.floor((VIEW_W / 2) * (1 + tx / ty));
          const sy = Math.floor(horizon - ((wz - eyeZ) * VIEW_H) / ty);
          if (sx < 1 || sx >= VIEW_W - 1 || sy < 1 || sy >= VIEW_H - 1) continue;
          const idx = sy * VIEW_W + sx;
          if (ty >= pixelOccZ[idx] + 0.05) continue;
          buf[idx] = abgr;
          buf[idx + 1] = abgr;
        }
      }
    }

    this.offCtx.putImageData(this.imgData, 0, 0);
    ctx.drawImage(this.offscreen, Math.round(shakeX || 0), 0);

    // ------------------------------------------------------------------
    // 5. VOLUMETRIC GOD-RAY LIGHT SHAFTS + ADDITIVE BLOOM HALOS + ELITE HP BARS!
    // ------------------------------------------------------------------
    const hasShafts = lightShafts && lightShafts.length > 0;
    if (hasShafts || bloomSprites.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, VIEW_H);
      ctx.clip();

      // 5a. Sweeping 3D Volumetric God-Rays (Stained Glass, Cottage Windows, Torches, Exit Portal!)
      if (hasShafts) {
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < lightShafts.length; i++) {
          const sh = lightShafts[i];
          const dx = sh.x - posX;
          const dy = sh.y - posY;
          const ty = invDet * (-planeY * dx + planeX * dy);
          if (ty <= 0.45 || ty > fogDist * 0.95) continue;
          const tx = invDet * (dirY * dx - dirX * dy);
          const sx = Math.floor((VIEW_W / 2) * (1 + tx / ty));
          if (sx < -120 || sx >= VIEW_W + 120) continue;

          // Respect wall/door occlusion using pixelOccZ at the shaft emitter!
          const sampleX = Math.max(0, Math.min(VIEW_W - 1, sx));
          const syTop = Math.floor(horizon - ((sh.zTop - eyeZ) * VIEW_H) / ty);
          const syBot = Math.floor(horizon - ((sh.zBot - eyeZ) * VIEW_H) / ty);
          const checkY = Math.max(0, Math.min(VIEW_H - 1, Math.floor((syTop + syBot) * 0.5)));
          if (ty > pixelOccZ[checkY * VIEW_W + sampleX] + 0.55) continue;

          const topW = Math.max(10, Math.min(95, (sh.wTop * VIEW_H) / ty));
          const botW = Math.max(24, Math.min(210, (sh.wBot * VIEW_H) / ty));
          const slant = (sh.slant || 0.22) * (VIEW_H / ty);
          const distFade = Math.max(0, Math.min(1, 1 - ty / (fogDist * 0.95)));
          const flick = sh.flicker ? (0.86 + Math.sin(time * 9.5 + sh.x * 3.1) * 0.14) : 1.0;
          const alpha = sh.alpha * distFade * flick;
          if (alpha < 0.015) continue;

          const grad = ctx.createLinearGradient(sx, syTop, sx + slant, syBot);
          grad.addColorStop(0, `rgba(${sh.r}, ${sh.g}, ${sh.b}, ${(alpha * 1.15).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${sh.r}, ${sh.g}, ${sh.b}, ${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${sh.r}, ${sh.g}, ${sh.b}, 0)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sx - topW * 0.5, syTop);
          ctx.lineTo(sx + topW * 0.5, syTop);
          ctx.lineTo(sx + slant + botW * 0.5, syBot);
          ctx.lineTo(sx + slant - botW * 0.5, syBot);
          ctx.closePath();
          ctx.fill();
        }
      }

      for (let i = 0; i < bloomSprites.length; i++) {
        const b = bloomSprites[i];
        if (b.hpBar) {
          ctx.globalCompositeOperation = 'source-over';
          const bx = Math.floor(b.sx - b.w / 2);
          ctx.fillStyle = 'rgba(10, 4, 12, 0.78)';
          ctx.fillRect(bx - 1, b.sy - 1, b.w + 2, 5);
          ctx.fillStyle = '#e0243a';
          ctx.fillRect(bx, b.sy, Math.round(b.w * Math.max(0, b.ratio)), 3);
        } else {
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createRadialGradient(b.sx, b.sy, 1, b.sx, b.sy, b.r);
          grad.addColorStop(0, b.color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(b.sx - b.r, b.sy - b.r, b.r * 2, b.r * 2);
        }
      }
      ctx.restore();
    }
  }
}
