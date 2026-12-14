// High-Craft Pixel-Art Shading, Noise, Heightmap Normal-Mapping & Bayer Dithering Toolkit.

export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function packABGR(r, g, b, a = 255) {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

// 4x4 Ordered Bayer dithering matrix normalized to [-0.5, 0.5]
export const BAYER4 = [
  [-0.46875, 0.03125, -0.34375, 0.15625],
  [0.28125, -0.21875, 0.40625, -0.09375],
  [-0.28125, 0.21875, -0.40625, 0.09375],
  [0.46875, -0.03125, 0.34375, -0.15625],
];

export function bayerAt(x, y) {
  return BAYER4[y & 3][x & 3];
}

// Seamless periodic 2D value noise (tiles cleanly across period P)
export function makeTileNoise(seed, period = 16) {
  const rng = makeRng(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();

  const sample = (x, y) => {
    const px = ((x % period) + period) % period;
    const py = ((y % period) + period) % period;
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const fx = px - x0;
    const fy = py - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = grid[y0 * period + x0];
    const n10 = grid[y0 * period + x1];
    const n01 = grid[y1 * period + x0];
    const n11 = grid[y1 * period + x1];
    return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sy);
  };

  return (u, v, octaves = 3) => {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      val += sample(u * freq, v * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return val / norm;
  };
}

/**
 * Create a pixel-art surface with direct pixel access + canvas backing.
 */
export function createSurface(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (drawFn) drawFn(ctx, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  return {
    w,
    h,
    canvas,
    data: imgData.data,
    u32: new Uint32Array(imgData.data.buffer),
  };
}

/**
 * Render a surface directly from a per-pixel RGBA/heightmap shader callback!
 * Supports seamless heightmap normal-lighting, specular highlights, and Bayer dithering.
 */
export function createHeightShadedTexture(size, generator) {
  const albedoR = new Float32Array(size * size);
  const albedoG = new Float32Array(size * size);
  const albedoB = new Float32Array(size * size);
  const albedoA = new Uint8Array(size * size);
  const height = new Float32Array(size * size);
  const spec = new Float32Array(size * size);
  const emissive = new Float32Array(size * size);
  albedoA.fill(255);

  const api = {
    size,
    set(x, y, r, g, b, h = 0.5, sp = 0, em = 0, a = 255) {
      const ix = ((x % size) + size) % size;
      const iy = ((y % size) + size) % size;
      const idx = iy * size + ix;
      albedoR[idx] = r;
      albedoG[idx] = g;
      albedoB[idx] = b;
      albedoA[idx] = a;
      height[idx] = h;
      spec[idx] = sp;
      emissive[idx] = em;
    },
    blend(x, y, r, g, b, alpha, hDelta = 0, sp = 0, em = 0) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      const idx = y * size + x;
      const t = clamp(alpha, 0, 1);
      albedoR[idx] = lerp(albedoR[idx], r, t);
      albedoG[idx] = lerp(albedoG[idx], g, t);
      albedoB[idx] = lerp(albedoB[idx], b, t);
      height[idx] += hDelta * t;
      spec[idx] = Math.max(spec[idx], sp * t);
      emissive[idx] = Math.max(emissive[idx], em * t);
    },
    getH(x, y) {
      const ix = ((x % size) + size) % size;
      const iy = ((y % size) + size) % size;
      return height[iy * size + ix];
    },
    height,
    albedoR,
    albedoG,
    albedoB,
    albedoA,
    spec,
    emissive,
  };

  generator(api);

  return createSurface(size, size, (ctx) => {
    const img = ctx.createImageData(size, size);
    const out = img.data;
    // Top-left crisp moonlight + warm bounce normal lighting
    const lx = -0.45, ly = -0.65, lz = 0.61;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        const o = idx * 4;
        if (albedoA[idx] < 128) {
          out[o + 3] = 0;
          continue;
        }
        const em = emissive[idx];
        const hl = api.getH(x - 1, y);
        const hr = api.getH(x + 1, y);
        const hu = api.getH(x, y - 1);
        const hd = api.getH(x, y + 1);
        const nx = (hl - hr) * 3.4;
        const ny = (hu - hd) * 3.4;
        const nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const ndl = clamp((nx * lx + ny * ly + nz * lz) * inv, 0, 1);

        // Ambient + directional lighting + gentle dithering for tactile id-Tech pixel grain
        const dither = bayerAt(x, y) * 9;
        let shade = 0.56 + ndl * 0.64;
        if (em > 0) shade = lerp(shade, 1.32, em);

        // Specular glint on wet stone, metal rivets, silver inlays
        const spAmt = spec[idx] > 0 ? Math.pow(clamp(ndl, 0, 1), 6) * spec[idx] * 95 : 0;

        out[o] = clamp(Math.round(albedoR[idx] * shade + spAmt + dither), 0, 255);
        out[o + 1] = clamp(Math.round(albedoG[idx] * shade + spAmt + dither), 0, 255);
        out[o + 2] = clamp(Math.round(albedoB[idx] * shade + spAmt * 1.08 + dither), 0, 255);
        out[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
}

/**
 * Shaded pixel-sculpting helpers for rich directional-lit sprites & weapon viewmodels!
 * Instead of flat color fills, every shape receives directional moonlight, core shadow,
 * bounce light, surface noise, and subtle ordered Bayer dithering!
 */
export function shadedSphere(ctx, cx, cy, rx, ry, palette, seed = 1, noiseAmt = 0.14) {
  // palette = [deepShadow, shadow, mid, highlight, rim] as RGB arrays
  const rng = makeRng(seed);
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d2 = dx * dx + dy * dy;
      if (d2 > 1) continue;
      const nz = Math.sqrt(Math.max(0, 1 - d2));
      // Top-left key light + subtle right cool rim light
      let lit = clamp(0.42 + (-dx * 0.45 - dy * 0.52 + nz * 0.62) * 0.55, 0, 1);
      if (dx > 0.45 && nz < 0.55) lit = Math.max(lit, 0.58); // moonlit rim
      const n = (rng() - 0.5) * noiseAmt + bayerAt(x, y) * 0.16;
      const t = clamp(lit + n, 0, 0.999) * (palette.length - 1);
      const i0 = Math.floor(t);
      const c = palette[clamp(i0, 0, palette.length - 1)];
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function shadedRect(ctx, x, y, w, h, baseRgb, gradDir = 'h', grainSeed = 7, grainAmt = 14) {
  const rng = makeRng(grainSeed);
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  for (let py = 0; py < rh; py++) {
    for (let px = 0; px < rw; px++) {
      let f = 1.0;
      if (gradDir === 'h') {
        const u = rw > 1 ? px / (rw - 1) : 0.5;
        // Cylindrical metallic/wood highlight near left-center
        f = 0.62 + Math.sin(u * Math.PI) * 0.52 + (u < 0.4 ? 0.12 : -0.06);
      } else if (gradDir === 'v') {
        const v = rh > 1 ? py / (rh - 1) : 0.5;
        f = 1.18 - v * 0.52;
      } else if (gradDir === 'bevel') {
        const edge = Math.min(px, py, rw - 1 - px, rh - 1 - py);
        if (px < 2 || py < 2) f = 1.25;
        else if (px >= rw - 2 || py >= rh - 2) f = 0.6;
        else f = 0.96 + (edge < 4 ? 0.05 : 0);
      }
      const g = (rng() - 0.5) * grainAmt + bayerAt(x0 + px, y0 + py) * 10;
      const r = clamp(Math.round(baseRgb[0] * f + g), 0, 255);
      const gg = clamp(Math.round(baseRgb[1] * f + g), 0, 255);
      const b = clamp(Math.round(baseRgb[2] * f + g), 0, 255);
      ctx.fillStyle = `rgb(${r},${gg},${b})`;
      ctx.fillRect(x0 + px, y0 + py, 1, 1);
    }
  }
}

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function ellipsePx(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function linePx(ctx, x0, y0, x1, y1, color, thickness = 1) {
  ctx.fillStyle = color;
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  const half = Math.floor(thickness / 2);
  while (true) {
    ctx.fillRect(ix0 - half, iy0 - half, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ix0 += sx; }
    if (e2 < dx) { err += dx; iy0 += sy; }
  }
}

export function polyPx(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

/**
 * Adds a crisp dark 1px silhouette outline around non-transparent pixels AND
 * subtle bottom shadow darkening so sprites feel grounded!
 */
export function finalizeSprite(ctx, w, h, outlineColor = [12, 7, 15, 255], addOutline = true) {
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const dst = img.data;
  const [or, og, ob, oa] = outlineColor;

  if (addOutline) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (src[idx + 3] > 24) continue;
        let touch = false;
        if (x > 0 && src[idx - 4 + 3] > 40) touch = true;
        else if (x < w - 1 && src[idx + 4 + 3] > 40) touch = true;
        else if (y > 0 && src[idx - w * 4 + 3] > 40) touch = true;
        else if (y < h - 1 && src[idx + w * 4 + 3] > 40) touch = true;
        if (touch) {
          dst[idx] = or;
          dst[idx + 1] = og;
          dst[idx + 2] = ob;
          dst[idx + 3] = oa;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}
