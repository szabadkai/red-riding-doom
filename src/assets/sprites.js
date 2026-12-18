// Loads bespoke baked retro VGA sprites (assets/sprites/*.png) and generates rich
// multi-frame DOOM animations (walk, windup, attack, hurt, death, corpse), shaded props,
// pickups, projectiles, explosive blasts, weapon flash/reload frames, and Red's dynamic portraits!

import {
  createSurface,
  shadedSphere,
  shadedRect,
  px,
  ellipsePx,
  linePx,
  polyPx,
  finalizeSprite,
} from './pixelArt.js';

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function makePropSurface(size, fn, outline = true) {
  return createSurface(size, size, (ctx) => {
    fn(ctx, size);
    if (outline) finalizeSprite(ctx, size, size);
  });
}

// ============================================================================
// MULTI-FRAME DOOM ANIMATION SYNTHESIZER FROM MASTER PIXEL-ART SPRITE
// ============================================================================
function buildEnemyAnimSet(img, size, opts = {}) {
  const atkImg = opts.attackImg || img;
  const mk = (drawFn) => createSurface(size, size, (ctx) => {
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, size);
  });

  const drawBase = (ctx, srcImg, ox, oy, sx = 1, sy = 1, rot = 0, flip = false) => {
    if (!srcImg) return;
    ctx.save();
    ctx.translate(size / 2 + ox, size + oy);
    ctx.rotate(rot);
    ctx.scale(flip ? -sx : sx, sy);
    ctx.drawImage(srcImg, -size / 2, -size, size, size);
    ctx.restore();
  };

  // Optional fiery Boss Phase 2 crimson-shadow aura!
  const drawAura = (ctx, pulse) => {
    if (!opts.bossAura) return;
    ctx.save();
    const g = ctx.createRadialGradient(size * 0.5, size * 0.52, size * 0.12, size * 0.5, size * 0.52, size * 0.48);
    g.addColorStop(0, `rgba(255, 45, 55, ${0.42 + pulse * 0.15})`);
    g.addColorStop(0.6, `rgba(180, 14, 38, ${0.22 + pulse * 0.1})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  };

  return {
    walk1: mk((ctx) => {
      drawAura(ctx, 0);
      drawBase(ctx, img, -2, -2, 1.0, 1.02, -0.035, false);
    }),
    walk2: mk((ctx) => {
      drawAura(ctx, 1);
      drawBase(ctx, img, 2, 0, 1.0, 0.98, 0.035, !!opts.flipStride);
    }),
    windup: mk((ctx) => {
      drawAura(ctx, 1);
      drawBase(ctx, img, 0, -4, 1.05, 1.06, -0.02, false);
      if (opts.attackColor) {
        const fx = size * (opts.flashX ?? 0.5);
        const fy = size * (opts.flashY ?? 0.42);
        ellipsePx(ctx, fx, fy, 10, 10, opts.attackColor);
        ellipsePx(ctx, fx, fy, 5, 5, '#fff8c4');
      }
    }),
    attack: mk((ctx) => {
      drawAura(ctx, 1);
      drawBase(ctx, atkImg, 0, opts.attackImg ? -5 : -2, opts.attackImg ? 1.04 : 1.1, 1.05, opts.attackImg ? 0 : 0.04, false);
      const fx = size * (opts.flashX ?? 0.5);
      const fy = size * (opts.flashY ?? 0.44);
      if (opts.slashArc && !opts.attackImg) {
        linePx(ctx, size * 0.14, size * 0.25, size * 0.86, size * 0.68, '#ff2640', 4);
        linePx(ctx, size * 0.18, size * 0.28, size * 0.82, size * 0.65, '#ffe5b0', 2);
        linePx(ctx, size * 0.2, size * 0.4, size * 0.78, size * 0.78, '#ff3d54', 3);
      } else if (!opts.attackImg) {
        ellipsePx(ctx, fx, fy, 17, 17, 'rgba(255, 95, 22, 0.72)');
        ellipsePx(ctx, fx, fy, 11, 11, opts.attackColor || '#ffae2b');
        ellipsePx(ctx, fx, fy, 6, 6, '#ffffff');
      }
    }),
    hurt: mk((ctx) => {
      drawBase(ctx, img, 0, -3, 0.96, 1.03, -0.06, false);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255, 50, 62, 0.45)';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
      ellipsePx(ctx, size * 0.5, size * 0.46, 8, 6, '#d91c32');
    }),
    death1: mk((ctx) => {
      drawBase(ctx, img, 0, size * 0.12, 1.06, 0.74, -0.22, false);
      ellipsePx(ctx, size * 0.48, size * 0.68, 16, 10, 'rgba(185, 16, 32, 0.85)');
      ellipsePx(ctx, size * 0.56, size * 0.55, 10, 7, 'rgba(225, 36, 48, 0.85)');
    }),
    death2: mk((ctx) => {
      drawBase(ctx, img, 0, size * 0.24, 1.15, 0.46, -0.45, false);
      ellipsePx(ctx, size * 0.5, size * 0.84, 24, 9, '#7a0e1d');
      ellipsePx(ctx, size * 0.44, size * 0.8, 14, 6, '#bd1c30');
    }),
    corpse: mk((ctx) => {
      ellipsePx(ctx, size * 0.5, size * 0.92, size * 0.36, size * 0.08, '#540914');
      ellipsePx(ctx, size * 0.54, size * 0.91, size * 0.24, size * 0.06, '#8c1224');
      drawBase(ctx, img, 0, size * 0.02, 1.16, 0.24, 0, false);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(18, 8, 16, 0.42)';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
    }),
  };
}

// ============================================================================
// HIGH-CRAFT SHADED PICKUPS, PROPS & PROJECTILES (96x96)
// ============================================================================

function drawPicnicBasket(ctx) {
  // Arched braided wicker handle
  ctx.strokeStyle = '#875728';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(48, 52, 19, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#c28a46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(48, 51, 19, Math.PI, 0);
  ctx.stroke();
  // Shaded wicker basket
  shadedRect(ctx, 22, 54, 52, 30, [168, 114, 52], 'h', 31, 18);
  for (let y = 58; y < 84; y += 5) px(ctx, 22, y, 52, 1, '#5e3814');
  for (let x = 27; x < 72; x += 6) px(ctx, x, 54, 1, 30, '#5e3814');
  // Red gingham overhanging lid
  shadedRect(ctx, 19, 48, 58, 10, [205, 32, 48], 'v', 32, 10);
  for (let x = 21; x < 75; x += 8) px(ctx, x, 49, 4, 8, '#fff2f4');
  // Crisp embossed white/crimson medkit cross badge
  shadedRect(ctx, 39, 60, 18, 18, [242, 236, 232], 'bevel', 33, 6);
  px(ctx, 45, 62, 6, 14, '#d61d34');
  px(ctx, 41, 66, 14, 6, '#d61d34');
}

function drawHeartApple(ctx) {
  shadedSphere(ctx, 48, 66, 15, 14, [
    [92, 12, 22], [156, 20, 34], [214, 34, 52], [250, 96, 108], [255, 185, 185],
  ], 41);
  px(ctx, 46, 47, 4, 8, '#543219');
  shadedSphere(ctx, 56, 50, 7, 3.5, [[28, 72, 34], [48, 128, 56], [96, 185, 92]], 42);
}

function drawArmorCloak(ctx) {
  // Silver-threaded crimson armored riding cloak!
  polyPx(ctx, [[32, 24], [64, 24], [78, 86], [18, 86]], '#6b0c1b');
  polyPx(ctx, [[35, 26], [61, 26], [71, 84], [25, 84]], '#b81a30');
  polyPx(ctx, [[40, 28], [56, 28], [62, 84], [34, 84]], '#dc2840');
  // Sculpted hood
  shadedSphere(ctx, 48, 22, 16, 13, [[96, 12, 24], [156, 22, 38], [216, 36, 56], [248, 92, 108]], 51);
  ellipsePx(ctx, 48, 24, 9, 8, '#21070f');
  // Gleaming silver embroidery & wolf-clasp
  linePx(ctx, 21, 84, 75, 84, '#d9e8fa', 4);
  linePx(ctx, 35, 28, 30, 82, '#c8daf0', 3);
  linePx(ctx, 61, 28, 66, 82, '#c8daf0', 3);
  shadedSphere(ctx, 48, 34, 6, 5, [[140, 98, 26], [216, 166, 56], [255, 232, 132]], 52);
}

function drawAmmoShells(ctx) {
  shadedRect(ctx, 24, 56, 48, 28, [138, 26, 40], 'bevel', 61, 14);
  for (let i = 0; i < 4; i++) {
    const sx = 28 + i * 11;
    shadedRect(ctx, sx, 40, 7, 18, [206, 222, 240], 'h', 62 + i, 8);
    shadedRect(ctx, sx, 52, 7, 7, [224, 174, 58], 'h', 66 + i, 8);
  }
  shadedRect(ctx, 32, 65, 32, 11, [232, 214, 184], 'v', 70, 8);
  px(ctx, 37, 69, 22, 3, '#5c141f');
}

function drawAmmoBolts(ctx) {
  polyPx(ctx, [[34, 44], [62, 44], [55, 86], [41, 86]], '#4a2b18');
  shadedRect(ctx, 36, 46, 24, 38, [104, 62, 36], 'h', 71, 16);
  for (let i = 0; i < 4; i++) {
    const bx = 37 + i * 6;
    linePx(ctx, bx, 45, bx - 3 + i * 2, 22, '#e3effc', 3);
    polyPx(ctx, [[bx - 3 + i * 2, 16], [bx - 7 + i * 2, 24], [bx + 1 + i * 2, 24]], '#e3263e');
  }
}

function drawAmmoEmbers(ctx) {
  shadedSphere(ctx, 48, 66, 16, 16, [
    [130, 32, 14], [218, 86, 20], [255, 162, 38], [255, 234, 128], [255, 255, 230],
  ], 75);
  shadedRect(ctx, 42, 42, 12, 10, [156, 170, 188], 'h', 76, 10);
  shadedRect(ctx, 44, 36, 8, 7, [120, 74, 40], 'h', 77, 10);
}

function drawKeySprite(ctx, pal) {
  shadedSphere(ctx, 48, 34, 15, 15, pal, 81);
  ctx.clearRect(42, 28, 12, 12);
  const mid = pal[Math.floor(pal.length / 2)];
  shadedRect(ctx, 45, 48, 7, 36, mid, 'h', 82, 8);
  shadedRect(ctx, 51, 64, 12, 5, mid, 'v', 83, 8);
  shadedRect(ctx, 51, 74, 15, 6, mid, 'v', 84, 8);
}

function drawWeaponPickup(ctx, kind) {
  if (kind === 'shotgun') {
    linePx(ctx, 14, 72, 42, 62, '#6b3b1e', 10);
    linePx(ctx, 38, 60, 84, 46, '#7a8a9e', 9);
    linePx(ctx, 38, 58, 84, 44, '#ddeaf8', 3);
    shadedRect(ctx, 36, 58, 14, 9, [216, 168, 56], 'bevel', 85, 8);
  } else if (kind === 'crossbow') {
    linePx(ctx, 20, 72, 76, 54, '#8a1e2e', 8);
    linePx(ctx, 50, 34, 66, 78, '#d4a23a', 6);
    linePx(ctx, 50, 34, 34, 68, '#e8f0fa', 2);
    linePx(ctx, 66, 78, 34, 68, '#e8f0fa', 2);
    linePx(ctx, 38, 64, 84, 49, '#ffffff', 3);
  } else {
    shadedRect(ctx, 34, 38, 28, 6, [58, 60, 74], 'bevel', 86, 10);
    shadedRect(ctx, 34, 76, 28, 7, [58, 60, 74], 'bevel', 87, 10);
    shadedSphere(ctx, 48, 60, 12, 14, [[190, 56, 16], [255, 146, 30], [255, 234, 130], [255, 255, 240]], 88);
    px(ctx, 35, 44, 3, 32, '#2d303d');
    px(ctx, 58, 44, 3, 32, '#2d303d');
    px(ctx, 47, 44, 3, 32, '#2d303d');
  }
}

function drawTorch(ctx, frame) {
  // Wrought-iron gothic standing brazier with carved tripod & blazing fire!
  shadedRect(ctx, 45, 42, 6, 50, [68, 72, 86], 'h', 91, 14);
  polyPx(ctx, [[34, 92], [48, 82], [62, 92]], '#353846');
  polyPx(ctx, [[32, 36], [64, 36], [56, 48], [40, 48]], '#464a5c');
  px(ctx, 34, 37, 28, 3, '#7e869c');
  // Animated roaring layered flames + rising sparks
  const sway = frame === 0 ? -3 : 3;
  ellipsePx(ctx, 48, 30, 14, 14, 'rgba(230, 62, 18, 0.85)');
  ellipsePx(ctx, 48 + sway, 24, 10, 13, '#ff9824');
  ellipsePx(ctx, 48 + sway * 0.5, 27, 5, 8, '#fff5a6');
  px(ctx, 42 - sway, 10, 2, 2, '#ffcf5c');
  px(ctx, 54 + sway, 14, 2, 2, '#ff9436');
}

function drawPumpkin(ctx) {
  shadedSphere(ctx, 48, 72, 20, 15, [
    [138, 48, 12], [194, 78, 18], [234, 114, 28], [252, 154, 52],
  ], 95);
  // Pumpkin ribs
  linePx(ctx, 40, 58, 38, 86, 'rgba(85, 28, 6, 0.55)', 2);
  linePx(ctx, 56, 58, 58, 86, 'rgba(85, 28, 6, 0.55)', 2);
  shadedRect(ctx, 45, 50, 6, 9, [48, 82, 36], 'h', 96, 12);
  // Glowing carved wicked eyes & jagged grin!
  polyPx(ctx, [[36, 68], [43, 64], [44, 71]], '#ffe875');
  polyPx(ctx, [[60, 68], [53, 64], [52, 71]], '#ffe875');
  px(ctx, 37, 76, 22, 5, '#ffd24d');
  px(ctx, 42, 76, 3, 3, '#a83c0c');
  px(ctx, 51, 76, 3, 3, '#a83c0c');
}

function drawMushroom(ctx) {
  shadedRect(ctx, 42, 64, 12, 24, [218, 204, 182], 'h', 101, 14);
  shadedSphere(ctx, 48, 62, 20, 10, [[128, 18, 32], [186, 28, 46], [228, 46, 66], [250, 108, 118]], 102);
  ellipsePx(ctx, 38, 60, 3, 2.5, '#fff5eb');
  ellipsePx(ctx, 50, 57, 4, 3, '#fff5eb');
  ellipsePx(ctx, 60, 62, 3, 2, '#fff5eb');
  shadedRect(ctx, 26, 76, 7, 12, [202, 188, 168], 'h', 103, 12);
  shadedSphere(ctx, 30, 75, 9, 5, [[142, 20, 34], [212, 38, 56], [245, 90, 102]], 104);
}

function drawBarrel(ctx) {
  // Weathered oak explosive pitch keg with iron bands & blazing hazard crest!
  shadedSphere(ctx, 48, 66, 21, 25, [[68, 38, 22], [102, 58, 34], [134, 80, 48], [156, 98, 62]], 111, 0.22);
  shadedRect(ctx, 28, 52, 40, 5, [62, 66, 80], 'h', 112, 10);
  shadedRect(ctx, 28, 76, 40, 5, [62, 66, 80], 'h', 113, 10);
  // Glowing red-orange volatile warning rune
  ellipsePx(ctx, 48, 66, 8, 8, '#ff481f');
  ellipsePx(ctx, 48, 66, 4, 5, '#fff08a');
  // Sparkling fuse at top!
  linePx(ctx, 48, 42, 54, 34, '#8c765c', 2);
  ellipsePx(ctx, 55, 33, 4, 4, '#ff9d24');
  px(ctx, 54, 32, 2, 2, '#ffffff');
}

function drawGrandmaNpc(ctx) {
  polyPx(ctx, [[32, 46], [64, 46], [70, 88], [26, 88]], '#52345e');
  shadedRect(ctx, 40, 48, 16, 38, [238, 226, 212], 'h', 120, 8);
  shadedSphere(ctx, 48, 32, 12, 12, [[188, 146, 120], [226, 186, 158], [248, 218, 196]], 121);
  shadedSphere(ctx, 48, 22, 14, 9, [[180, 178, 192], [226, 224, 236], [250, 250, 255]], 122);
  px(ctx, 42, 31, 3, 3, '#261a29');
  px(ctx, 51, 31, 3, 3, '#261a29');
  px(ctx, 44, 38, 8, 2, '#b83c4c');
  ctx.strokeStyle = '#f0c452';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(39, 28, 7, 6);
  ctx.strokeRect(50, 28, 7, 6);
}

function drawProjectile(ctx, kind, frame) {
  if (kind === 'fireball') {
    const r = frame === 0 ? 18 : 15;
    ellipsePx(ctx, 48, 48, r + 6, r + 6, 'rgba(180, 40, 220, 0.45)');
    ellipsePx(ctx, 48, 48, r, r, '#ff6818');
    ellipsePx(ctx, 48, 48, r - 6, r - 6, '#fff29e');
  } else if (kind === 'bone') {
    const r = frame === 0 ? 15 : 18;
    ellipsePx(ctx, 48, 48, r + 4, r + 4, 'rgba(220, 24, 58, 0.48)');
    linePx(ctx, 32, 32, 64, 64, '#f5ecdf', 6);
    linePx(ctx, 64, 32, 32, 64, '#f5ecdf', 6);
    ellipsePx(ctx, 48, 48, 6, 6, '#ff3048');
  } else if (kind === 'bolt') {
    ellipsePx(ctx, 48, 48, 14, 6, 'rgba(180, 225, 255, 0.45)');
    px(ctx, 34, 46, 28, 4, '#e0f2ff');
    px(ctx, 38, 47, 20, 2, '#ffffff');
  } else if (kind === 'sunfire') {
    const r = frame === 0 ? 22 : 18;
    ellipsePx(ctx, 48, 48, r + 6, r + 6, 'rgba(255, 84, 20, 0.48)');
    ellipsePx(ctx, 48, 48, r, r, '#ff9824');
    ellipsePx(ctx, 48, 48, r - 7, r - 7, '#fff7b8');
  } else if (kind === 'wisp') {
    // Briar Reaper's homing cursed emerald willow-wisp!
    const r = frame === 0 ? 18 : 14;
    ellipsePx(ctx, 48, 48, r + 6, r + 6, 'rgba(65, 220, 85, 0.45)');
    ellipsePx(ctx, 48, 48, r, r, '#54eb64');
    ellipsePx(ctx, 48, 48, r - 6, r - 6, '#eaffc4');
  } else if (kind === 'tracer') {
    // Huntsman's blazing golden blunderbuss tracer shot!
    ellipsePx(ctx, 48, 48, 11, 11, 'rgba(255, 160, 42, 0.55)');
    ellipsePx(ctx, 48, 48, 6, 6, '#ffe88a');
    ellipsePx(ctx, 48, 48, 3, 3, '#ffffff');
  } else if (kind === 'mortar_bomb') {
    // Iron-banded glowing alchemical mortar grenade!
    ellipsePx(ctx, 48, 48, 16, 16, 'rgba(255, 110, 24, 0.42)');
    shadedSphere(ctx, 48, 50, 13, 13, [[32, 28, 36], [66, 58, 68], [110, 96, 108]], 141);
    px(ctx, 37, 48, 22, 4, '#c48a34');
    ellipsePx(ctx, 48, 40, frame === 0 ? 6 : 4, frame === 0 ? 6 : 4, '#ffae2b');
    ellipsePx(ctx, 48, 40, 3, 3, '#fff7c2');
  } else if (kind === 'moon_orb') {
    // Colossal Blood Moon Grimoire BFG crimson-gold arcane sphere!
    const r = frame === 0 ? 28 : 24;
    ellipsePx(ctx, 48, 48, r + 9, r + 9, 'rgba(220, 22, 58, 0.46)');
    ellipsePx(ctx, 48, 48, r, r, '#e82442');
    ellipsePx(ctx, 48, 48, r - 7, r - 7, '#ffaa38');
    ellipsePx(ctx, 48, 48, r - 14, r - 14, '#fff7d4');
  } else if (kind === 'hex') {
    // Briar Witch / Candy Witch swirling emerald-violet hex orb!
    const r = frame === 0 ? 17 : 14;
    ellipsePx(ctx, 48, 48, r + 6, r + 6, 'rgba(150, 42, 225, 0.48)');
    ellipsePx(ctx, 48, 48, r, r, '#46e872');
    ellipsePx(ctx, 48, 48, r - 6, r - 6, '#eaffd2');
  } else if (kind === 'frost') {
    // Frost Wraith jagged glacial ice shard!
    ellipsePx(ctx, 48, 48, 15, 10, 'rgba(95, 205, 255, 0.45)');
    polyPx(ctx, [[30, 48], [48, 38], [66, 48], [48, 58]], '#8ae6ff');
    polyPx(ctx, [[38, 48], [48, 43], [58, 48], [48, 53]], '#ffffff');
  } else if (kind === 'cinder') {
    // Cinder Knight blazing crescent fire wave!
    const r = frame === 0 ? 20 : 17;
    ellipsePx(ctx, 48, 48, r + 6, 12, 'rgba(255, 74, 18, 0.5)');
    ellipsePx(ctx, 48, 48, r, 7, '#ff9824');
    ellipsePx(ctx, 48, 48, r - 7, 3, '#fff4b0');
  } else if (kind === 'flechette_vial') {
    // Hexen-style lobbed bubbling emerald-amber alchemical flechette!
    ellipsePx(ctx, 48, 48, 16, 16, 'rgba(78, 240, 118, 0.44)');
    shadedSphere(ctx, 48, 52, 12, 12, [[22, 88, 36], [56, 178, 72], [116, 245, 118]], 148);
    px(ctx, 44, 34, 8, 8, '#a66232');
    ellipsePx(ctx, 48, 31, frame === 0 ? 5 : 3, frame === 0 ? 5 : 3, '#ffd24d');
  } else if (kind === 'axe_wave') {
    // Tome of Power spectral crimson throwing-axe wave!
    const r = frame === 0 ? 22 : 19;
    ellipsePx(ctx, 48, 48, r + 6, 10, 'rgba(255, 38, 68, 0.52)');
    ellipsePx(ctx, 48, 48, r, 6, '#ff687c');
    ellipsePx(ctx, 48, 48, r - 6, 3, '#fff0c8');
  } else if (kind === 'explosion') {
    const r = frame === 0 ? 22 : frame === 1 ? 36 : 42;
    const c1 = frame === 2 ? '#592020' : '#db2d18';
    const c2 = frame === 2 ? '#a84c24' : '#ff9c24';
    ellipsePx(ctx, 48, 48, r, r, c1);
    ellipsePx(ctx, 48, 48, Math.max(6, r - 10), Math.max(6, r - 10), c2);
    if (frame < 2) ellipsePx(ctx, 48, 48, Math.max(4, r - 19), Math.max(4, r - 19), '#fff7bd');
  }
}

// ============================================================================
// WEAPON VIEWMODEL FRAME BUILDER (From bespoke painted VGA PNGs!)
// ============================================================================
function buildWeaponFrames(kind, img) {
  const w = img ? img.width : 220;
  const h = img ? img.height : 150;
  const mk = (fn) => createSurface(w, h, (ctx) => {
    ctx.imageSmoothingEnabled = false;
    fn(ctx, w, h);
  });

  const drawMuzzleBurst = (ctx, mx, my, radius, double = false) => {
    const drawStar = (cx, cy, r) => {
      // Jagged DOOM-style starburst muzzle flash!
      const pts = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * (0.9 + (i % 4) * 0.12) : r * 0.45;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      polyPx(ctx, pts, 'rgba(255, 92, 18, 0.88)');
      ellipsePx(ctx, cx, cy, r * 0.58, r * 0.52, '#ffcf48');
      ellipsePx(ctx, cx, cy, r * 0.28, r * 0.26, '#ffffff');
    };
    if (double) {
      drawStar(mx - 14, my, radius);
      drawStar(mx + 14, my, radius);
    } else {
      drawStar(mx, my, radius);
    }
  };

  if (kind === 'hatchet') {
    // Clean upright sprite — smooth arc rotation & position sweep handled dynamically in weapons.js!
    return {
      idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      windup: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      fire: mk((ctx) => {
        if (!img) return;
        // Curved translucent silver-crimson crescent cleave trail behind the swinging axe!
        ctx.save();
        ctx.strokeStyle = 'rgba(225, 240, 255, 0.36)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.72, w * 0.56, Math.PI * 1.15, Math.PI * 1.56);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w * 0.68, h * 0.72, w * 0.57, Math.PI * 1.18, Math.PI * 1.52);
        ctx.stroke();
        ctx.restore();
        ctx.drawImage(img, 0, 0);
      }),
      recoil: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
    };
  }

  if (kind === 'shotgun') {
    return {
      idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      fire: mk((ctx) => {
        drawMuzzleBurst(ctx, w * 0.5, 26, 36, true);
        if (img) ctx.drawImage(img, 0, 12);
        // Warm bright reflection onto top of barrels
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 195, 95, 0.32)';
        ctx.fillRect(0, 0, w, h * 0.6);
        ctx.globalCompositeOperation = 'source-over';
      }),
      recoil: mk((ctx) => {
        if (!img) return;
        // Rising smoke puffs + heavy downward/upward kick
        ellipsePx(ctx, w * 0.46, 22, 16, 12, 'rgba(200, 200, 215, 0.35)');
        ellipsePx(ctx, w * 0.54, 16, 14, 10, 'rgba(185, 185, 205, 0.28)');
        ctx.drawImage(img, 0, 24);
      }),
      reload1: mk((ctx) => {
        if (!img) return;
        // Iconic DOOM Super Shotgun break-action breech open + gleaming silver shells sliding in!
        ctx.save();
        ctx.translate(w * 0.5, h);
        ctx.rotate(-0.18);
        ctx.drawImage(img, -w * 0.5, -h + 36);
        ctx.restore();
        // Two gleaming silver buckshot shells dropping into chambers!
        shadedRect(ctx, w * 0.41, 46, 12, 24, [215, 232, 250], 'h', 211, 8);
        shadedRect(ctx, w * 0.41, 65, 12, 6, [230, 178, 56], 'h', 212, 8);
        shadedRect(ctx, w * 0.51, 46, 12, 24, [215, 232, 250], 'h', 213, 8);
        shadedRect(ctx, w * 0.51, 65, 12, 6, [230, 178, 56], 'h', 214, 8);
      }),
      reload2: mk((ctx) => {
        if (!img) return;
        ctx.save();
        ctx.translate(w * 0.5, h);
        ctx.rotate(-0.06);
        ctx.drawImage(img, -w * 0.5, -h + 16);
        ctx.restore();
      }),
    };
  }

  if (kind === 'lantern') {
    return {
      idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      idle2: mk((ctx) => {
        if (img) ctx.drawImage(img, 0, -2);
        // Subtle warm golden aura pulse around lantern flame!
        ellipsePx(ctx, w * 0.36, h * 0.62, 22, 24, 'rgba(255, 170, 42, 0.16)');
      }),
      fire: mk((ctx) => {
        drawMuzzleBurst(ctx, w * 0.38, h * 0.34, 40, false);
        if (img) ctx.drawImage(img, -6, -12);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 185, 70, 0.35)';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }),
      recoil: mk((ctx) => {
        if (img) ctx.drawImage(img, -2, -5);
      }),
    };
  }

  if (kind === 'crankgun') {
    return {
      idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      fire: mk((ctx) => {
        drawMuzzleBurst(ctx, w * 0.36, 22, 30, false);
        if (img) ctx.drawImage(img, 2, 7);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 210, 120, 0.28)';
        ctx.fillRect(0, 0, w, h * 0.58);
        ctx.globalCompositeOperation = 'source-over';
      }),
      recoil: mk((ctx) => {
        drawMuzzleBurst(ctx, w * 0.38, 25, 20, false);
        if (img) ctx.drawImage(img, -2, 10);
      }),
    };
  }

  if (kind === 'mortar') {
    return {
      idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      fire: mk((ctx) => {
        drawMuzzleBurst(ctx, w * 0.5, 22, 38, false);
        if (img) ctx.drawImage(img, 0, 18);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 165, 65, 0.35)';
        ctx.fillRect(0, 0, w, h * 0.65);
        ctx.globalCompositeOperation = 'source-over';
      }),
      recoil: mk((ctx) => {
        ellipsePx(ctx, w * 0.5, 20, 20, 14, 'rgba(195, 190, 205, 0.38)');
        if (img) ctx.drawImage(img, 0, 26);
      }),
    };
  }

  if (kind === 'grimoire') {
    return {
      idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
      idle2: mk((ctx) => {
        if (img) ctx.drawImage(img, 0, -2);
        ellipsePx(ctx, w * 0.62, h * 0.44, 24, 24, 'rgba(255, 48, 72, 0.18)');
      }),
      fire: mk((ctx) => {
        ellipsePx(ctx, w * 0.56, h * 0.32, 46, 42, 'rgba(235, 24, 62, 0.52)');
        ellipsePx(ctx, w * 0.56, h * 0.32, 26, 24, '#ffaa38');
        ellipsePx(ctx, w * 0.56, h * 0.32, 12, 12, '#fff8d6');
        if (img) ctx.drawImage(img, 0, -10);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 92, 110, 0.38)';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }),
      recoil: mk((ctx) => {
        ellipsePx(ctx, w * 0.58, h * 0.36, 28, 24, 'rgba(220, 35, 68, 0.28)');
        if (img) ctx.drawImage(img, 0, 8);
      }),
    };
  }

  // Flintlock & Crossbow
  const isCrossbow = kind === 'crossbow';
  return {
    idle: mk((ctx) => { if (img) ctx.drawImage(img, 0, 0); }),
    fire: mk((ctx) => {
      if (isCrossbow) {
        ellipsePx(ctx, w * 0.5, 42, 20, 14, 'rgba(180, 228, 255, 0.55)');
        ellipsePx(ctx, w * 0.5, 42, 9, 7, '#ffffff');
      } else {
        drawMuzzleBurst(ctx, w * 0.5, 20, 28, false);
      }
      if (img) ctx.drawImage(img, 0, isCrossbow ? 10 : 12);
    }),
    recoil: mk((ctx) => {
      if (!isCrossbow) {
        ellipsePx(ctx, w * 0.5, 18, 12, 9, 'rgba(200, 200, 215, 0.32)');
      }
      if (img) ctx.drawImage(img, 0, isCrossbow ? 5 : 18);
    }),
  };
}

// ============================================================================
// EXPRESSIVE RED RIDING HOOD PORTRAIT VARIATIONS (From bespoke 56x56 portrait!)
// ============================================================================
function buildPortraitSet(img) {
  const tiers = ['healthy', 'scratched', 'hurt', 'critical', 'dead'];
  const exprs = ['center', 'left', 'right', 'grin', 'ouch_left', 'ouch_right', 'angry'];
  const portraits = {};
  const W = 56, H = 56;

  for (const tier of tiers) {
    portraits[tier] = {};
    for (const expr of exprs) {
      portraits[tier][expr] = createSurface(W, H, (ctx) => {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#140f18';
        ctx.fillRect(0, 0, W, H);
        if (img) {
          // Subtle head shift when glancing left/right or flinching!
          const ox = expr === 'left' || expr === 'ouch_left' ? -2
            : expr === 'right' || expr === 'ouch_right' ? 2 : 0;
          const oy = expr === 'ouch_left' || expr === 'ouch_right' ? 2 : 0;
          ctx.drawImage(img, ox, oy, W, H);
        }

        // Progressive DOOM damage overlays!
        if (tier === 'scratched' || tier === 'hurt' || tier === 'critical') {
          linePx(ctx, 32, 31, 38, 35, 'rgba(175, 22, 36, 0.85)', 1);
          linePx(ctx, 34, 30, 39, 33, 'rgba(215, 36, 52, 0.75)', 1);
        }
        if (tier === 'hurt' || tier === 'critical') {
          px(ctx, 20, 23, 3, 5, 'rgba(175, 18, 32, 0.8)');
          ellipsePx(ctx, 19, 34, 3, 2, 'rgba(130, 35, 62, 0.55)');
        }
        if (tier === 'critical') {
          px(ctx, 34, 22, 2, 7, 'rgba(205, 16, 32, 0.9)');
          px(ctx, 24, 41, 4, 3, 'rgba(195, 18, 34, 0.85)');
          ctx.fillStyle = 'rgba(165, 12, 24, 0.22)';
          ctx.fillRect(0, 0, W, H);
        }

        // Expression lighting / eye glint overlays!
        if (tier === 'dead') {
          ctx.fillStyle = 'rgba(18, 12, 24, 0.62)';
          ctx.fillRect(0, 0, W, H);
          // Classic dark X-out over eyes
          linePx(ctx, 20, 26, 25, 31, '#120810', 2);
          linePx(ctx, 25, 26, 20, 31, '#120810', 2);
          linePx(ctx, 31, 26, 36, 31, '#120810', 2);
          linePx(ctx, 36, 26, 31, 31, '#120810', 2);
        } else if (expr === 'grin') {
          // Golden heroic triumph gleam!
          ctx.fillStyle = 'rgba(255, 215, 110, 0.16)';
          ctx.fillRect(0, 0, W, H);
          px(ctx, 25, 39, 6, 2, 'rgba(255, 248, 235, 0.82)');
        } else if (expr === 'angry') {
          // Warm amber muzzle-flash reflection across face!
          ctx.fillStyle = 'rgba(255, 160, 52, 0.22)';
          ctx.fillRect(0, 0, W, H);
        } else if (expr === 'ouch_left' || expr === 'ouch_right') {
          ctx.fillStyle = 'rgba(220, 24, 42, 0.3)';
          ctx.fillRect(0, 0, W, H);
        }
      });
    }
  }
  return portraits;
}

// ============================================================================
// ASYNC MASTER SPRITE LOADER
// ============================================================================
export async function loadSprites() {
  const paths = {
    wolf: 'assets/sprites/enemy_wolf.png',
    wolf_attack: 'assets/sprites/enemy_wolf_attack.png',
    huntsman: 'assets/sprites/enemy_huntsman.png',
    imp: 'assets/sprites/enemy_imp.png',
    reaper: 'assets/sprites/enemy_reaper.png',
    werewolf: 'assets/sprites/enemy_werewolf.png',
    boss_grandma: 'assets/sprites/enemy_boss_grandma.png',
    boss_true: 'assets/sprites/enemy_boss_true.png',
    witch: 'assets/sprites/enemy_witch.png',
    golem: 'assets/sprites/enemy_golem.png',
    wraith: 'assets/sprites/enemy_wraith.png',
    stalker: 'assets/sprites/enemy_stalker.png',
    knight: 'assets/sprites/enemy_knight.png',
    boss_witch1: 'assets/sprites/enemy_boss_witch1.png',
    boss_witch2: 'assets/sprites/enemy_boss_witch2.png',
    boss_queen1: 'assets/sprites/enemy_boss_queen1.png',
    boss_queen2: 'assets/sprites/enemy_boss_queen2.png',
    boss_giant1: 'assets/sprites/enemy_boss_giant1.png',
    boss_giant2: 'assets/sprites/enemy_boss_giant2.png',
    boss_king1: 'assets/sprites/enemy_boss_king1.png',
    boss_king2: 'assets/sprites/enemy_boss_king2.png',
    grandma_npc: 'assets/sprites/npc_grandma.png',
    pine_tree: 'assets/sprites/prop_pine_tree.png',
    pumpkin: 'assets/sprites/prop_pumpkin.png',
    torch: 'assets/sprites/prop_torch.png',
    barrel: 'assets/sprites/prop_barrel.png?v=b2',
    mushroom: 'assets/sprites/prop_mushroom.png',
    urn: 'assets/sprites/prop_urn.png',
    pickup_medkit: 'assets/sprites/pickup_medkit.png',
    pickup_apple: 'assets/sprites/pickup_apple.png',
    pickup_cloak: 'assets/sprites/pickup_cloak.png',
    pickup_soulsphere: 'assets/sprites/pickup_soulsphere.png',
    pickup_berserk: 'assets/sprites/pickup_berserk.png',
    pickup_treasure: 'assets/sprites/pickup_treasure.png',
    art_flask: 'assets/sprites/art_flask.png',
    art_repulsion: 'assets/sprites/art_repulsion.png',
    art_flechette: 'assets/sprites/art_flechette.png',
    art_ward: 'assets/sprites/art_ward.png',
    art_tome: 'assets/sprites/art_tome.png',
    upgrade_bandolier: 'assets/sprites/upgrade_bandolier.png',
    upgrade_vitality: 'assets/sprites/upgrade_vitality.png',
    upgrade_fury: 'assets/sprites/upgrade_fury.png',
    pickup_shells: 'assets/sprites/pickup_shells.png',
    pickup_bolts: 'assets/sprites/pickup_bolts.png',
    pickup_embers: 'assets/sprites/pickup_embers.png',
    pickup_key_brass: 'assets/sprites/pickup_key_brass.png',
    pickup_key_silver: 'assets/sprites/pickup_key_silver.png',
    pickup_key_ruby: 'assets/sprites/pickup_key_ruby.png',
    pickup_wpn_shotgun: 'assets/sprites/pickup_wpn_shotgun.png',
    pickup_wpn_crossbow: 'assets/sprites/pickup_wpn_crossbow.png',
    pickup_wpn_lantern: 'assets/sprites/pickup_wpn_lantern.png',
    pickup_wpn_crankgun: 'assets/sprites/pickup_wpn_crankgun.png',
    pickup_wpn_mortar: 'assets/sprites/pickup_wpn_mortar.png',
    pickup_wpn_grimoire: 'assets/sprites/pickup_wpn_grimoire.png',
    portrait: 'assets/sprites/red_portrait.png',
    hatchet: 'assets/sprites/wpn_hatchet.png',
    flintlock: 'assets/sprites/wpn_flintlock.png',
    shotgun: 'assets/sprites/wpn_shotgun.png',
    crossbow: 'assets/sprites/wpn_crossbow.png',
    lantern: 'assets/sprites/wpn_lantern.png',
    crankgun: 'assets/sprites/wpn_crankgun.png',
    mortar: 'assets/sprites/wpn_mortar.png',
    grimoire: 'assets/sprites/wpn_grimoire.png',
  };

  const entries = await Promise.all(
    Object.entries(paths).map(async ([k, url]) => [k, await loadImage(url)])
  );
  const imgs = Object.fromEntries(entries);

  const fromImgOrFallback = (img, size, fallbackFn) => img
    ? createSurface(size, size, (ctx) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, size, size);
    })
    : makePropSurface(96, fallbackFn);

  const enemies = {
    wolf: buildEnemyAnimSet(imgs.wolf, 112, { flipStride: true, attackImg: imgs.wolf_attack, attackColor: '#ff5226', flashY: 0.38 }),
    huntsman: buildEnemyAnimSet(imgs.huntsman, 112, { flashX: 0.7, flashY: 0.3, attackColor: '#ffae2b' }),
    imp: buildEnemyAnimSet(imgs.imp, 112, { flashX: 0.5, flashY: 0.44, attackColor: '#ff7426' }),
    reaper: buildEnemyAnimSet(imgs.reaper, 120, { flashX: 0.72, flashY: 0.32, attackColor: '#58f06e' }),
    werewolf: buildEnemyAnimSet(imgs.werewolf, 120, { flipStride: true, slashArc: true, attackColor: '#ff2b45' }),
    boss_grandma: buildEnemyAnimSet(imgs.boss_grandma, 136, { flipStride: true, slashArc: true, attackColor: '#ff3b4f' }),
    boss_true: buildEnemyAnimSet(imgs.boss_true || imgs.werewolf, 136, { flipStride: true, bossAura: true, flashX: 0.5, flashY: 0.45, attackColor: '#ff2b45' }),
    witch: buildEnemyAnimSet(imgs.witch, 112, { flashX: 0.25, flashY: 0.24, attackColor: '#52f078' }),
    golem: buildEnemyAnimSet(imgs.golem, 128, { flipStride: true, slashArc: true, attackColor: '#ff8a24' }),
    wraith: buildEnemyAnimSet(imgs.wraith, 112, { flashX: 0.5, flashY: 0.4, attackColor: '#7ae8ff' }),
    stalker: buildEnemyAnimSet(imgs.stalker, 104, { flipStride: true, slashArc: true, attackColor: '#ff384b' }),
    knight: buildEnemyAnimSet(imgs.knight, 120, { slashArc: true, flashX: 0.22, flashY: 0.34, attackColor: '#ff8c28' }),
    boss_witch1: buildEnemyAnimSet(imgs.boss_witch1, 136, { flashX: 0.24, flashY: 0.22, attackColor: '#54f078' }),
    boss_witch2: buildEnemyAnimSet(imgs.boss_witch2 || imgs.boss_witch1, 136, { bossAura: true, flashX: 0.5, flashY: 0.46, attackColor: '#54f078' }),
    boss_queen1: buildEnemyAnimSet(imgs.boss_queen1, 136, { flashX: 0.22, flashY: 0.22, attackColor: '#88eeff' }),
    boss_queen2: buildEnemyAnimSet(imgs.boss_queen2 || imgs.boss_queen1, 136, { bossAura: true, flashX: 0.5, flashY: 0.42, attackColor: '#88eeff' }),
    boss_giant1: buildEnemyAnimSet(imgs.boss_giant1, 136, { flipStride: true, slashArc: true, attackColor: '#ffe278' }),
    boss_giant2: buildEnemyAnimSet(imgs.boss_giant2 || imgs.boss_giant1, 136, { flipStride: true, bossAura: true, slashArc: true, attackColor: '#ffe278' }),
    boss_king1: buildEnemyAnimSet(imgs.boss_king1, 136, { flipStride: true, slashArc: true, attackColor: '#ff6430' }),
    boss_king2: buildEnemyAnimSet(imgs.boss_king2 || imgs.boss_king1, 136, { flipStride: true, bossAura: true, slashArc: true, attackColor: '#ff4820' }),
  };

  const pickups = {
    medkit_basket: fromImgOrFallback(imgs.pickup_medkit, 84, drawPicnicBasket),
    apple_potion: fromImgOrFallback(imgs.pickup_apple, 68, drawHeartApple),
    armor_cloak: fromImgOrFallback(imgs.pickup_cloak, 92, drawArmorCloak),
    ammo_shells: fromImgOrFallback(imgs.pickup_shells, 76, drawAmmoShells),
    ammo_bolts: fromImgOrFallback(imgs.pickup_bolts, 76, drawAmmoBolts),
    ammo_embers: fromImgOrFallback(imgs.pickup_embers, 76, drawAmmoEmbers),
    key_brass: fromImgOrFallback(imgs.pickup_key_brass, 76, (c) => drawKeySprite(c, [[125, 82, 16], [198, 146, 38], [244, 200, 74], [255, 244, 170]])),
    key_silver: fromImgOrFallback(imgs.pickup_key_silver, 76, (c) => drawKeySprite(c, [[82, 96, 118], [156, 178, 204], [218, 234, 248], [255, 255, 255]])),
    key_ruby: fromImgOrFallback(imgs.pickup_key_ruby, 76, (c) => drawKeySprite(c, [[110, 12, 28], [192, 26, 48], [245, 62, 84], [255, 178, 186]])),
    weapon_shotgun: fromImgOrFallback(imgs.pickup_wpn_shotgun, 96, (c) => drawWeaponPickup(c, 'shotgun')),
    weapon_crossbow: fromImgOrFallback(imgs.pickup_wpn_crossbow, 96, (c) => drawWeaponPickup(c, 'crossbow')),
    weapon_lantern: fromImgOrFallback(imgs.pickup_wpn_lantern, 84, (c) => drawWeaponPickup(c, 'lantern')),
    weapon_crankgun: fromImgOrFallback(imgs.pickup_wpn_crankgun, 96, (c) => drawWeaponPickup(c, 'shotgun')),
    weapon_mortar: fromImgOrFallback(imgs.pickup_wpn_mortar, 96, (c) => drawWeaponPickup(c, 'lantern')),
    weapon_grimoire: fromImgOrFallback(imgs.pickup_wpn_grimoire, 84, (c) => drawWeaponPickup(c, 'lantern')),
    soulsphere: fromImgOrFallback(imgs.pickup_soulsphere, 84, drawHeartApple),
    berserk: fromImgOrFallback(imgs.pickup_berserk, 80, drawAmmoEmbers),
    treasure: fromImgOrFallback(imgs.pickup_treasure, 76, drawPicnicBasket),
    art_flask: fromImgOrFallback(imgs.art_flask, 76, drawHeartApple),
    art_repulsion: fromImgOrFallback(imgs.art_repulsion, 76, drawArmorCloak),
    art_flechette: fromImgOrFallback(imgs.art_flechette, 76, drawAmmoEmbers),
    art_ward: fromImgOrFallback(imgs.art_ward, 80, drawArmorCloak),
    art_tome: fromImgOrFallback(imgs.art_tome, 84, drawAmmoEmbers),
    upgrade_bandolier: fromImgOrFallback(imgs.upgrade_bandolier, 84, drawAmmoShells),
    upgrade_vitality: fromImgOrFallback(imgs.upgrade_vitality, 84, drawArmorCloak),
    upgrade_fury: fromImgOrFallback(imgs.upgrade_fury, 84, drawAmmoEmbers),
  };

  const pineSurface = fromImgOrFallback(imgs.pine_tree, 120, drawMushroom);
  const pumpkinSurface = fromImgOrFallback(imgs.pumpkin, 96, drawPumpkin);
  const barrelSurface = fromImgOrFallback(imgs.barrel, 96, drawBarrel);
  const mushroomSurface = fromImgOrFallback(imgs.mushroom, 76, drawMushroom);
  const urnSurface = fromImgOrFallback(imgs.urn, 92, drawBarrel);
  const grandmaSurface = fromImgOrFallback(imgs.grandma_npc, 112, drawGrandmaNpc);

  const makeTorchFrame = (flipFlame) => imgs.torch
    ? createSurface(104, 104, (ctx) => {
      ctx.imageSmoothingEnabled = false;
      if (flipFlame) {
        // Flip top flame region horizontally for crisp organic roaring flicker!
        ctx.drawImage(imgs.torch, 0, 38, 104, 66, 0, 38, 104, 66);
        ctx.save();
        ctx.translate(104, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(imgs.torch, 0, 0, 104, 42, 0, 0, 104, 42);
        ctx.restore();
      } else {
        ctx.drawImage(imgs.torch, 0, 0, 104, 104);
      }
    })
    : makePropSurface(96, (c) => drawTorch(c, flipFlame ? 1 : 0));

  const props = {
    torch0: makeTorchFrame(false),
    torch1: makeTorchFrame(true),
    pumpkin: pumpkinSurface,
    pine_tree: pineSurface,
    mushroom: mushroomSurface,
    barrel: barrelSurface,
    urn: urnSurface,
    grandma_npc: grandmaSurface,
  };

  const projectiles = {
    fireball0: makePropSurface(96, (c) => drawProjectile(c, 'fireball', 0), false),
    fireball1: makePropSurface(96, (c) => drawProjectile(c, 'fireball', 1), false),
    bone0: makePropSurface(96, (c) => drawProjectile(c, 'bone', 0), false),
    bone1: makePropSurface(96, (c) => drawProjectile(c, 'bone', 1), false),
    wisp0: makePropSurface(96, (c) => drawProjectile(c, 'wisp', 0), false),
    wisp1: makePropSurface(96, (c) => drawProjectile(c, 'wisp', 1), false),
    tracer0: makePropSurface(96, (c) => drawProjectile(c, 'tracer', 0), false),
    bolt0: makePropSurface(96, (c) => drawProjectile(c, 'bolt', 0), false),
    sunfire0: makePropSurface(96, (c) => drawProjectile(c, 'sunfire', 0), false),
    sunfire1: makePropSurface(96, (c) => drawProjectile(c, 'sunfire', 1), false),
    mortar_bomb0: makePropSurface(96, (c) => drawProjectile(c, 'mortar_bomb', 0), false),
    mortar_bomb1: makePropSurface(96, (c) => drawProjectile(c, 'mortar_bomb', 1), false),
    moon_orb0: makePropSurface(96, (c) => drawProjectile(c, 'moon_orb', 0), false),
    moon_orb1: makePropSurface(96, (c) => drawProjectile(c, 'moon_orb', 1), false),
    hex0: makePropSurface(96, (c) => drawProjectile(c, 'hex', 0), false),
    hex1: makePropSurface(96, (c) => drawProjectile(c, 'hex', 1), false),
    frost0: makePropSurface(96, (c) => drawProjectile(c, 'frost', 0), false),
    frost1: makePropSurface(96, (c) => drawProjectile(c, 'frost', 1), false),
    cinder0: makePropSurface(96, (c) => drawProjectile(c, 'cinder', 0), false),
    cinder1: makePropSurface(96, (c) => drawProjectile(c, 'cinder', 1), false),
    flechette_vial0: makePropSurface(96, (c) => drawProjectile(c, 'flechette_vial', 0), false),
    flechette_vial1: makePropSurface(96, (c) => drawProjectile(c, 'flechette_vial', 1), false),
    axe_wave0: makePropSurface(96, (c) => drawProjectile(c, 'axe_wave', 0), false),
    axe_wave1: makePropSurface(96, (c) => drawProjectile(c, 'axe_wave', 1), false),
    explosion0: makePropSurface(96, (c) => drawProjectile(c, 'explosion', 0), false),
    explosion1: makePropSurface(96, (c) => drawProjectile(c, 'explosion', 1), false),
    explosion2: makePropSurface(96, (c) => drawProjectile(c, 'explosion', 2), false),
  };

  const weapons = {
    hatchet: buildWeaponFrames('hatchet', imgs.hatchet),
    flintlock: buildWeaponFrames('flintlock', imgs.flintlock),
    shotgun: buildWeaponFrames('shotgun', imgs.shotgun),
    crossbow: buildWeaponFrames('crossbow', imgs.crossbow),
    lantern: buildWeaponFrames('lantern', imgs.lantern),
    crankgun: buildWeaponFrames('crankgun', imgs.crankgun),
    mortar: buildWeaponFrames('mortar', imgs.mortar),
    grimoire: buildWeaponFrames('grimoire', imgs.grimoire),
  };

  const portraits = buildPortraitSet(imgs.portrait);

  return { enemies, pickups, props, projectiles, weapons, portraits };
}
