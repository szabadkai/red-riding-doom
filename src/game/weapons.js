// Upgraded Red Riding Hood Arsenal — See-Through Grate Shooting, Shell Casings,
// Camera Shake, Dynamic Sector-Light Tinting on Weapon Viewmodels!

import { packABGR } from '../assets/pixelArt.js';
import { isDoorTile, isSeeThroughWall, LOW_WALL_TILE, SWITCH_OFF_TILE, PUSHWALL_TILE, VIEW_W, VIEW_H } from '../engine/raycaster.js?v=tactical';
import { getFloorHeight, getCeilHeight } from './levels.js?v=tactical';

export const WEAPON_LIST = [
  {
    id: 'hatchet',
    slot: 1,
    name: "Woodsman's Hatchet",
    role: 'CLEAVE • PARRY • BACKSTAB',
    ammoType: null,
    ammoCost: 0,
    cooldown: 0.38,
    damage: 48,
    range: 2.0,
    kind: 'melee',
    silent: true,
    kick: 0.08,
    shake: 2.2,
    muzzle: 0,
  },
  {
    id: 'flintlock',
    slot: 2,
    name: 'Silver Flintlock',
    role: 'SILVER ARMOR-PIERCE',
    ammoType: 'shells',
    ammoCost: 1,
    cooldown: 0.36,
    damage: 34,
    pellets: 1,
    spread: 0.004,
    armorPierce: true,
    headshotMult: 1.75,
    kind: 'hitscan',
    kick: 0.15,
    shake: 3.4,
    muzzle: 0.85,
  },
  {
    id: 'shotgun',
    slot: 3,
    name: "Huntsman's Shotgun",
    role: 'CLOSE-RANGE BURST',
    ammoType: 'shells',
    ammoCost: 2,
    cooldown: 0.88,
    damage: 16,
    pellets: 7,
    spread: 0.135,
    headshotMult: 1.25,
    falloffStart: 5.2,
    kind: 'hitscan',
    kick: 0.38,
    shake: 7.5,
    muzzle: 1.25,
  },
  {
    id: 'crossbow',
    slot: 4,
    name: 'Crimson Crossbow',
    role: 'SILENT CORRIDOR PIERCE',
    ammoType: 'bolts',
    ammoCost: 1,
    cooldown: 0.38,
    damage: 58,
    speed: 19.5,
    pierceAll: true,
    silent: true,
    kind: 'projectile',
    projType: 'bolt',
    kick: 0.09,
    shake: 1.8,
    muzzle: 0.28,
  },
  {
    id: 'lantern',
    slot: 5,
    name: 'Sunfire Lantern',
    role: 'INCINERATE • NO SELF-DMG',
    ammoType: 'embers',
    ammoCost: 1,
    cooldown: 0.58,
    damage: 64,
    splashRadius: 2.0,
    speed: 13.5,
    noSelfDmg: true,
    fire: true,
    kind: 'projectile',
    projType: 'sunfire',
    kick: 0.2,
    shake: 4.8,
    muzzle: 1.0,
  },
  {
    id: 'crankgun',
    slot: 6,
    name: 'Silver Crank-Gun',
    role: 'SPIN-UP SUPPRESSION',
    ammoType: 'bolts',
    ammoCost: 1,
    cooldown: 0.108,
    minCooldown: 0.068,
    damage: 14,
    pellets: 1,
    spread: 0.056,
    headshotMult: 1.2,
    kind: 'hitscan',
    kick: 0.045,
    shake: 1.7,
    muzzle: 0.72,
  },
  {
    id: 'mortar',
    slot: 7,
    name: 'Brimstone Mortar',
    role: 'BANK-SHOT SIEGE',
    ammoType: 'embers',
    ammoCost: 2,
    cooldown: 0.94,
    damage: 135,
    splashRadius: 3.3,
    speed: 10.6,
    kbMult: 2.8,
    kind: 'projectile',
    projType: 'mortar_bomb',
    gravity: 9.6,
    lobVz: 2.5,
    bounces: 3,
    kick: 0.34,
    shake: 7.4,
    muzzle: 1.2,
  },
  {
    id: 'grimoire',
    slot: 8,
    name: 'Blood Moon Grimoire',
    role: 'BFG CHAIN WRATH',
    ammoType: 'embers',
    ammoCost: 4,
    cooldown: 1.28,
    damage: 165,
    splashRadius: 3.8,
    speed: 7.4,
    kind: 'projectile',
    projType: 'moon_orb',
    bfgChain: true,
    kick: 0.36,
    shake: 9.5,
    muzzle: 1.45,
  },
];

export function getWeaponDef(id) {
  return WEAPON_LIST.find((w) => w.id === id) || WEAPON_LIST[1];
}

/**
 * True 3D raycast against solid walls, doors, floors, ceilings & waist-high stone parapets
 * (bullets & bolts shoot clean THROUGH Iron Grates and OVER low stone parapets!).
 */
export function castWorldRay(level, doors, ox, oy, angle, maxDist = 22, oz = 0.54, tanPitch = 0) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const step = 0.06;
  for (let d = 0.08; d <= maxDist; d += step) {
    const x = ox + dx * d;
    const y = oy + dy * d;
    const z = oz + d * tanPitch;
    const mx = Math.floor(x);
    const my = Math.floor(y);
    if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) {
      return { dist: d, x, y, z, hitWall: true };
    }
    const floorH = level.floorHGrid[my][mx];
    const ceilH = level.ceilHGrid[my][mx];
    const hasCeil = (level.ceilGrid?.[my]?.[mx] || 0) > 0;
    if (z <= floorH) {
      return { dist: d, x: x - dx * step, y: y - dy * step, z: floorH + 0.04, hitWall: true };
    }
    if (hasCeil && z >= ceilH) {
      return { dist: d, x: x - dx * step, y: y - dy * step, z: ceilH - 0.04, hitWall: true };
    }
    const cell = level.grid[my][mx];
    if (cell === 0) continue;
    if (cell === LOW_WALL_TILE) {
      // Shooting low hits the stone parapet; aiming above it shoots clean over!
      if (z < floorH + 0.52) {
        return { dist: d, x: x - dx * step, y: y - dy * step, z, hitWall: true };
      }
      continue;
    }
    if (cell === PUSHWALL_TILE) {
      const pw = level.pushwalls?.get(`${mx},${my}`);
      if (pw && pw.progress > 0.72) continue;
      return { dist: d, x: x - dx * step, y: y - dy * step, z, hitWall: true };
    }
    if (isSeeThroughWall(cell)) continue;
    if (isDoorTile(cell)) {
      const door = doors.get(`${mx},${my}`);
      if (door && door.open > 0.72) continue;
      return { dist: d, x: x - dx * step, y: y - dy * step, z, hitWall: true };
    }
    const prevX = x - dx * step;
    const prevY = y - dy * step;
    const hitSide = Math.floor(prevX) !== mx ? 0 : 1;
    const rawU = hitSide === 0 ? (y - Math.floor(y)) : (x - Math.floor(x));
    return { dist: d, x: prevX, y: prevY, z, hitWall: true, solidWall: true, mx, my, wallU: rawU };
  }
  return { dist: maxDist, x: ox + dx * maxDist, y: oy + dy * maxDist, z: oz + maxDist * tanPitch, hitWall: false };
}

export function fireCurrentWeapon(game) {
  const { player, audio } = game;
  const wDef = getWeaponDef(player.weapon);

  if (player.weaponCooldown > 0) return false;
  const inOverdrive = (game.overdriveTimer || 0) > 0;
  const inTome = (game.tomeTimer || 0) > 0;

  if (wDef.ammoType && !inOverdrive) {
    if ((player.ammo[wDef.ammoType] || 0) < wDef.ammoCost) {
      if (!((wDef.id === 'shotgun' && player.ammo.shells === 1) || (wDef.id === 'mortar' && player.ammo.embers === 1))) {
        game.autoSwitchWeapon();
        return false;
      }
    }
    player.ammo[wDef.ammoType] = Math.max(0, player.ammo[wDef.ammoType] - wDef.ammoCost);
  }

  let baseCd = wDef.cooldown;
  if (wDef.id === 'crankgun' && wDef.minCooldown) {
    player.crankHeat = Math.min(1, (player.crankHeat || 0) + 0.14);
    baseCd = wDef.cooldown - (wDef.cooldown - wDef.minCooldown) * player.crankHeat;
  } else {
    player.crankHeat = 0;
  }
  const cd = inOverdrive ? baseCd * 0.62 : baseCd;
  player.weaponCooldown = cd;
  player.weaponAnimTimer = cd;
  player.weaponAnimTotal = cd;
  player.pitchKick = Math.min(0.48, player.pitchKick + wDef.kick);
  game.crosshairBloom = Math.min(13, (game.crosshairBloom || 0) + (wDef.id === 'shotgun' ? 10.5 : wDef.kind === 'melee' ? 4 : 5.5));
  game.addShake(wDef.shake);
  game.muzzleLight = Math.max(game.muzzleLight, inOverdrive ? Math.max(0.9, wDef.muzzle * 1.25) : wDef.muzzle);
  player.faceExpr = 'angry';
  player.faceTimer = 0.28;

  audio.playWeapon(wDef.id);

  // Spawn ejected brass/silver shell casings + gunsmoke wisps on firearm blasts!
  const eyeZ = player.eyeZ ?? 0.54;
  const tanPitch = (player.pitch || 0) * 0.62;
  if (wDef.id === 'flintlock' || wDef.id === 'shotgun' || wDef.id === 'crankgun') {
    const rightX = -Math.sin(player.angle);
    const rightY = Math.cos(player.angle);
    const fwdX = Math.cos(player.angle);
    const fwdY = Math.sin(player.angle);
    const shells = wDef.id === 'shotgun' ? 2 : 1;
    for (let i = 0; i < shells; i++) {
      game.particles.push({
        x: player.x + fwdX * 0.35 + rightX * 0.14,
        y: player.y + fwdY * 0.35 + rightY * 0.14,
        z: eyeZ - 0.14,
        vx: rightX * (1.2 + Math.random() * 0.9) + fwdX * 0.4,
        vy: rightY * (1.2 + Math.random() * 0.9) + fwdY * 0.4,
        vz: 1.5 + Math.random() * 0.8,
        life: 0.48,
        size: 2.2,
        abgr: packABGR(235, 195, 78), // gleaming brass/silver shell!
      });
    }
    // Gunpowder smoke puff in front of barrel
    for (let s = 0; s < (wDef.id === 'shotgun' ? 5 : 2); s++) {
      game.particles.push({
        x: player.x + fwdX * 0.55 + (Math.random() - 0.5) * 0.15,
        y: player.y + fwdY * 0.55 + (Math.random() - 0.5) * 0.15,
        z: eyeZ - 0.08 + (Math.random() - 0.5) * 0.08,
        vx: fwdX * 0.6 + (Math.random() - 0.5) * 0.5,
        vy: fwdY * 0.6 + (Math.random() - 0.5) * 0.5,
        vz: 0.4 + Math.random() * 0.4,
        life: 0.35,
        size: 3.4,
        abgr: packABGR(190, 185, 198),
        float: true,
      });
    }
  }

  // True DOOM Sound Propagation: Gunfire floods ONLY through open floor tiles & currently OPEN doors!
  // Silent weapons (Hatchet [1] & Crimson Crossbow [4]) never alert unspotted enemies in other rooms!
  if (!wDef.silent) {
    const level = game.level;
    const visited = new Uint8Array(level.w * level.h);
    const sx = Math.floor(player.x);
    const sy = Math.floor(player.y);
    const queue = [[sx, sy, 0]];
    if (sy >= 0 && sy < level.h && sx >= 0 && sx < level.w) {
      visited[sy * level.w + sx] = 1;
    }
    let head = 0;
    while (head < queue.length) {
      const [cx, cy, steps] = queue[head++];
      if (steps >= 11) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= level.w || ny >= level.h) continue;
        const idx = ny * level.w + nx;
        if (visited[idx]) continue;
        const cell = level.grid[ny][nx];
        if (cell !== 0 && !isSeeThroughWall(cell)) {
          if (isDoorTile(cell)) {
            const door = level.doors.get(`${nx},${ny}`);
            if (!door || door.open < 0.35) continue;
          } else {
            continue;
          }
        }
        visited[idx] = 1;
        queue.push([nx, ny, steps + 1]);
      }
    }
    for (const e of game.enemies) {
      if (!e.alive || e.alerted) continue;
      const ex = Math.floor(e.x);
      const ey = Math.floor(e.y);
      if (ey >= 0 && ey < level.h && ex >= 0 && ex < level.w && visited[ey * level.w + ex]) {
        e.alerted = true;
        e.state = 'chase';
      }
    }
  }

  if (wDef.kind === 'melee') {
    handleMeleeStrike(game, wDef);
    // HERETIC TOME OF POWER [1]: Hatchet launches a piercing crimson spectral axe-wave!
    if (inTome) {
      const dirX = Math.cos(player.angle);
      const dirY = Math.sin(player.angle);
      game.projectiles.push({
        fromPlayer: true,
        type: 'axe_wave',
        x: player.x + dirX * 0.4,
        y: player.y + dirY * 0.4,
        z: eyeZ - 0.08,
        vx: dirX * 14.2,
        vy: dirY * 14.2,
        vz: 14.2 * tanPitch,
        damage: 58,
        pierceAll: true,
        splashRadius: 0,
        life: 1.5,
      });
    }
  } else if (wDef.kind === 'hitscan') {
    handleHitscan(game, wDef, inTome);
  } else if (wDef.kind === 'projectile') {
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    if (inTome && wDef.id === 'crossbow') {
      // TOME OF POWER [4]: Triple fan of piercing high-velocity silver bolts!
      for (const off of [-0.09, 0, 0.09]) {
        const a = player.angle + off;
        game.projectiles.push({
          fromPlayer: true,
          type: 'bolt',
          x: player.x + Math.cos(a) * 0.35,
          y: player.y + Math.sin(a) * 0.35,
          z: eyeZ - 0.08 + tanPitch * 0.35,
          vx: Math.cos(a) * (wDef.speed * 1.15),
          vy: Math.sin(a) * (wDef.speed * 1.15),
          vz: wDef.speed * 1.15 * tanPitch,
          pierceAll: true,
          damage: Math.round(wDef.damage * 1.25),
          splashRadius: 0,
          life: 3.0,
        });
      }
    } else if (inTome && wDef.id === 'grimoire') {
      // TOME OF POWER [8]: Twin Blood Moon Orbs with amplified 10m chain-lightning wrath!
      for (const off of [-0.11, 0.11]) {
        const a = player.angle + off;
        game.projectiles.push({
          fromPlayer: true,
          type: 'moon_orb',
          x: player.x + Math.cos(a) * 0.38,
          y: player.y + Math.sin(a) * 0.38,
          z: eyeZ - 0.08 + tanPitch * 0.35,
          vx: Math.cos(a) * (wDef.speed * 1.1),
          vy: Math.sin(a) * (wDef.speed * 1.1),
          vz: wDef.speed * 1.1 * tanPitch,
          bfgChain: true,
          tomeBoost: true,
          zapTimer: 0.12,
          damage: Math.round(wDef.damage * 1.25),
          splashRadius: wDef.splashRadius + 0.8,
          life: 3.4,
        });
      }
    } else {
      game.projectiles.push({
        fromPlayer: true,
        type: wDef.projType,
        x: player.x + dirX * 0.35,
        y: player.y + dirY * 0.35,
        z: eyeZ - 0.08 + tanPitch * 0.35,
        vx: dirX * wDef.speed,
        vy: dirY * wDef.speed,
        vz: wDef.speed * tanPitch + (wDef.lobVz || 0),
        gravity: wDef.gravity || 0,
        bounces: wDef.bounces || 0,
        bfgChain: !!wDef.bfgChain,
        pierceAll: !!wDef.pierceAll,
        noSelfDmg: !!wDef.noSelfDmg,
        fire: !!wDef.fire,
        kbMult: wDef.kbMult || 1.4,
        tomeBoost: inTome,
        homingPlayer: inTome && wDef.id === 'lantern',
        clusterBombs: inTome && (wDef.id === 'mortar' || wDef.id === 'lantern') ? 3 : 0,
        zapTimer: 0.14,
        damage: inTome ? Math.round(wDef.damage * 1.35) : wDef.damage,
        splashRadius: inTome ? (wDef.splashRadius || 0) * 1.2 : (wDef.splashRadius || 0),
        life: wDef.bounces ? 2.1 : 3.2,
      });
    }
  }

  return true;
}

function handleMeleeStrike(game, wDef, isQuick = false) {
  const { player, level, enemies, barrels, projectiles, audio } = game;
  let hitAnything = false;
  let parriedAny = false;
  const pz = player.z || 0;
  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const tanPitch = (player.pitch || 0) * 0.62;

  // HATCHET PROJECTILE PARRY! Chop an incoming enemy fireball/bone/wisp to bat it straight back at 2.5x damage!
  for (const p of projectiles) {
    if (p.fromPlayer) continue;
    const dx = p.x - player.x;
    const dy = p.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2.35) continue;
    let diff = Math.atan2(dy, dx) - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= 0.88) {
      const spd = Math.max(12.5, Math.hypot(p.vx, p.vy) * 1.85);
      p.fromPlayer = true;
      p.homing = false;
      p.parried = true;
      p.vx = dirX * spd;
      p.vy = dirY * spd;
      p.vz = spd * tanPitch;
      p.damage = Math.max(60, Math.round(p.damage * 2.6));
      p.splashRadius = Math.max(p.splashRadius || 0, 1.85);
      p.life = 2.6;
      parriedAny = true;
      game.spawnParticles(p.x, p.y, p.z ?? (pz + 0.5), 14, packABGR(145, 240, 255));
    }
  }

  if (parriedAny) {
    game.parryCount = (game.parryCount || 0) + 1;
    game.addFury(28);
    game.hitStopTimer = 0.048;
    game.hitmarkerTimer = 0.25;
    game.headshotHitmarker = 0.25;
    game.pickupFlash = Math.max(game.pickupFlash, 0.45);
    game.addShake(5.5);
    audio.playParry();
    game.showCallout('PARRY! 2.5x', '#8cf0ff', 1.25);
    if (game.voices) game.voices.say('parry', { chance: 0.7 });
  }

  // Equipped [1] Hatchet = Heavy Lumberjack Cleave (48 dmg, wide arc, +8 Fury, +4 HP bloodlust on kill, 3x Backstab, 4x Berserk)!
  // Quick-Melee (RMB/V)  = Fast defensive parry/shove (22 dmg, launches barrels, smashes urns) so [1] Hatchet has true unique value!
  const inBerserk = (game.berserkTimer || 0) > 0;
  const cleaveArc = isQuick ? 0.58 : 0.78;
  const strikeDmg = isQuick ? 22 : wDef.damage;
  const strikeRange = isQuick ? 1.72 : wDef.range;
  for (const e of enemies) {
    if (Math.abs(pz - (e.z || 0)) > 0.9) continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > strikeRange + e.radius) continue;
    let diff = Math.atan2(dy, dx) - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= cleaveArc) {
      if (e.alive) {
        // Wolf3D Stealth Backstab (3x!) on unalerted monsters OR DOOM Berserk (4x!) super-cleave!
        const isBackstab = !isQuick && !e.alerted && !e.isBoss;
        let dmg = strikeDmg;
        if (inBerserk) dmg = Math.round(dmg * (isQuick ? 2.2 : 4.0));
        if (isBackstab) dmg = Math.round(dmg * 3.0);
        game.damageEnemy(e, dmg, dx / Math.max(0.1, dist), dy / Math.max(0.1, dist), {
          kbMult: inBerserk ? 4.2 : isQuick ? 2.8 : 2.3,
          armorPierce: true,
          backstab: isBackstab,
          meleeBloodlust: !isQuick,
        });
        if (!isQuick) game.addFury(8);
        if (isBackstab) {
          game.hitStopTimer = 0.045;
          game.addFury(26);
          game.showCallout('BACKSTAB! 3x', '#ffe275', 1.3);
          audio.playHeadshot();
        } else if (inBerserk && !isQuick) {
          game.hitStopTimer = 0.036;
          game.addShake(6.5);
        }
        hitAnything = true;
      } else if (!hitAnything) {
        // Classic Blood / Duke 3D dark-humor corpse chop!
        game.spawnParticles(e.x, e.y, (e.z || 0) + 0.16, 7, packABGR(175, 14, 28));
        game.addDecal(e.x + (Math.random() - 0.5) * 0.2, e.y + (Math.random() - 0.5) * 0.2, 0.2, packABGR(96, 8, 18));
        audio.playMeleeHit();
        if (game.voices) game.voices.say('corpse_kick', { chance: 0.35 });
      }
    }
  }

  for (const b of barrels) {
    if (!b.alive) continue;
    if (Math.abs(pz - getFloorHeight(level, b.x, b.y)) > 0.9) continue;
    const dx = b.x - player.x;
    const dy = b.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > wDef.range + 0.35) continue;
    let diff = Math.atan2(dy, dx) - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= 0.62) {
      // Duke-style Barrel Bowling: bat the lit explosive barrel straight into enemies!
      game.launchBarrel(b, dirX, dirY);
      hitAnything = true;
    }
  }

  // Smashable Glowing Jack-o'-Lanterns & Hexen Cracked Crypt Urns!
  for (const pr of level.props) {
    if ((pr.type !== 'pumpkin' && pr.type !== 'urn') || pr.broken) continue;
    const dx = pr.x - player.x;
    const dy = pr.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > wDef.range + 0.32) continue;
    let diff = Math.atan2(dy, dx) - player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= 0.62) {
      if (pr.type === 'urn' && typeof game.smashUrn === 'function') game.smashUrn(pr);
      else game.smashPumpkin(pr);
      hitAnything = true;
    }
  }

  if (hitAnything) {
    audio.playMeleeHit();
    game.hitmarkerTimer = 0.18;
    game.addShake(3.2);
  }
}

/**
 * Instant Quick-Melee Hatchet Chop (Right-Click or V) while holding any firearm!
 */
export function triggerQuickMelee(game) {
  const { player, audio } = game;
  if (player.quickMeleeTimer > 0) return false;
  const hatchetDef = WEAPON_LIST[0];
  player.quickMeleeTimer = 0.42;
  player.quickMeleeTotal = 0.42;
  player.pitchKick = Math.min(0.42, player.pitchKick + 0.12);
  player.faceExpr = 'angry';
  player.faceTimer = 0.28;
  audio.playWeapon('hatchet');
  handleMeleeStrike(game, hatchetDef, true);
  return true;
}

function handleHitscan(game, wDef, inTome = false) {
  const { player, level, enemies, barrels } = game;
  const pellets = (inTome && wDef.id === 'shotgun') ? 12 : (wDef.pellets || 1);
  const eyeZ = player.eyeZ ?? 0.54;
  const baseTanPitch = (player.pitch || 0) * 0.62;
  const rightX = -Math.sin(player.angle);
  const rightY = Math.cos(player.angle);
  let hitTarget = false;
  let anyHeadshot = false;
  const isTomeRail = inTome && wDef.id === 'flintlock';
  const isTomeIncendiary = inTome && (wDef.id === 'shotgun' || wDef.id === 'crankgun');

  for (let i = 0; i < pellets; i++) {
    const spreadOffset = (Math.random() - 0.5) * (isTomeRail ? 0.004 : wDef.spread);
    const vSpread = (Math.random() - 0.5) * ((isTomeRail ? 0.004 : wDef.spread) * 0.45);
    const angle = player.angle + spreadOffset;
    const tanPitch = baseTanPitch + vSpread;
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);

    const wallHit = castWorldRay(level, level.doors, player.x, player.y, angle, 22, eyeZ, tanPitch);
    let bestDist = wallHit.dist;
    let bestEntity = null;
    let bestKind = null;
    let bestAimZ = wallHit.z ?? eyeZ;

    // TOME OF POWER [2] Silver Rail-Shot: pierces EVERY enemy along the beam!
    if (isTomeRail) {
      for (const e of enemies) {
        if (!e.alive) continue;
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        const proj = dx * dirX + dy * dirY;
        if (proj <= 0.05 || proj >= wallHit.dist) continue;
        const perpSq = dx * dx + dy * dy - proj * proj;
        const r = e.radius * 1.06;
        if (perpSq <= r * r) {
          const eBaseZ = (e.z || 0) + (e.hoverZ || 0);
          const aimZ = eyeZ + proj * tanPitch;
          if (aimZ >= eBaseZ - 0.14 && aimZ <= eBaseZ + (e.scale || 1) + 0.16) {
            const headR = e.radius * (e.headRadiusMult || 0.5);
            const headBot = eBaseZ + (e.scale || 1.0) * (e.headRatio || 0.74);
            const headTop = eBaseZ + (e.scale || 1.0) * 1.04;
            const isHeadshot = perpSq <= headR * headR && aimZ >= headBot && aimZ <= headTop;
            if (isHeadshot) anyHeadshot = true;
            game.damageEnemy(e, Math.round(wDef.damage * 2.0), dirX, dirY, { headshot: isHeadshot, headshotMult: 1.75, armorPierce: true });
            game.spawnParticles(e.x, e.y, aimZ, 12, packABGR(255, 224, 120));
            hitTarget = true;
          }
        }
      }
      if (game.tracers) {
        game.tracers.push({
          x0: player.x + dirX * 0.42 + rightX * 0.04,
          y0: player.y + dirY * 0.42 + rightY * 0.04,
          z0: eyeZ - 0.09,
          x1: wallHit.x, y1: wallHit.y, z1: wallHit.z ?? eyeZ,
          life: 0.2, steps: Math.min(32, Math.max(12, Math.ceil(wallHit.dist * 4))),
          abgr: packABGR(255, 232, 118),
        });
      }
      if (wallHit.solidWall && level.grid[wallHit.my]?.[wallHit.mx] === SWITCH_OFF_TILE && typeof game.activateSwitch === 'function') {
        game.activateSwitch(wallHit.mx, wallHit.my);
      }
      continue;
    }

    let bestPerpSq = 999;

    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const proj = dx * dirX + dy * dirY;
      if (proj <= 0.05 || proj >= bestDist) continue;
      const perpSq = dx * dx + dy * dy - proj * proj;
      const r = e.radius * 1.02;
      if (perpSq <= r * r) {
        // Skillful 3D vertical aiming band respecting live hover elevation!
        const eBaseZ = (e.z || 0) + (e.hoverZ || 0);
        const aimZ = eyeZ + proj * tanPitch;
        const eBot = eBaseZ - 0.14;
        const eTop = eBaseZ + (e.scale || 1.0) + 0.16;
        if (aimZ >= eBot && aimZ <= eTop) {
          bestDist = proj;
          bestEntity = e;
          bestKind = 'enemy';
          bestAimZ = aimZ;
          bestPerpSq = perpSq;
        }
      }
    }

    for (const b of barrels) {
      if (!b.alive) continue;
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const proj = dx * dirX + dy * dirY;
      if (proj <= 0.05 || proj >= bestDist) continue;
      const perpSq = dx * dx + dy * dy - proj * proj;
      if (perpSq <= 0.36 * 0.36) {
        const aimZ = eyeZ + proj * tanPitch;
        const bZ = getFloorHeight(level, b.x, b.y);
        if (aimZ >= bZ - 0.35 && aimZ <= bZ + 1.15) {
          bestDist = proj;
          bestEntity = b;
          bestKind = 'barrel';
          bestAimZ = aimZ;
        }
      }
    }

    for (const pr of level.props) {
      if ((pr.type !== 'pumpkin' && pr.type !== 'urn') || pr.broken) continue;
      const dx = pr.x - player.x;
      const dy = pr.y - player.y;
      const proj = dx * dirX + dy * dirY;
      if (proj <= 0.05 || proj >= bestDist) continue;
      const perpSq = dx * dx + dy * dy - proj * proj;
      if (perpSq <= 0.32 * 0.32) {
        const aimZ = eyeZ + proj * tanPitch;
        const pZ = getFloorHeight(level, pr.x, pr.y);
        if (aimZ >= pZ - 0.2 && aimZ <= pZ + 0.92) {
          bestDist = proj;
          bestEntity = pr;
          bestKind = pr.type;
          bestAimZ = aimZ;
        }
      }
    }

    // Blazing 3D silver bullet / buckshot tracer streak!
    const endX = player.x + dirX * bestDist;
    const endY = player.y + dirY * bestDist;
    const endZ = bestKind ? bestAimZ : (wallHit.z ?? eyeZ);
    if (game.tracers && bestDist > 0.45) {
      game.tracers.push({
        x0: player.x + dirX * 0.42 + rightX * 0.04,
        y0: player.y + dirY * 0.42 + rightY * 0.04,
        z0: eyeZ - 0.09,
        x1: endX,
        y1: endY,
        z1: endZ,
        life: wDef.id === 'shotgun' ? 0.085 : 0.11,
        steps: Math.min(24, Math.max(8, Math.ceil(bestDist * 3.5))),
        abgr: isTomeIncendiary ? packABGR(255, 148, 42)
          : (game.overdriveTimer > 0) ? packABGR(255, 110, 95)
          : wDef.id === 'shotgun' ? packABGR(255, 224, 128) : packABGR(220, 240, 255),
      });
    }

    if (bestKind === 'enemy') {
      const eBaseZ = (bestEntity.z || 0) + (bestEntity.hoverZ || 0);
      const headR = bestEntity.radius * (bestEntity.headRadiusMult || 0.5);
      const headBot = eBaseZ + (bestEntity.scale || 1.0) * (bestEntity.headRatio || 0.74);
      const headTop = eBaseZ + (bestEntity.scale || 1.0) * 1.04;
      const isHeadshot = bestPerpSq <= headR * headR && bestAimZ >= headBot && bestAimZ <= headTop;
      if (isHeadshot) anyHeadshot = true;
      const hsMult = wDef.headshotMult || (wDef.id === 'flintlock' ? 1.75 : 1.25);
      let rawDmg = isTomeIncendiary ? Math.round(wDef.damage * 1.32) : wDef.damage;
      if (wDef.falloffStart && bestDist > wDef.falloffStart) {
        const fall = Math.max(0.42, 1 - (bestDist - wDef.falloffStart) * 0.085);
        rawDmg = Math.max(4, Math.round(rawDmg * fall));
      }
      game.damageEnemy(bestEntity, rawDmg, dirX, dirY, {
        headshot: isHeadshot,
        headshotMult: hsMult,
        armorPierce: !!wDef.armorPierce || isTomeIncendiary,
        fire: isTomeIncendiary,
      });
      if (isTomeIncendiary && i === 0) {
        game.spawnParticles(bestEntity.x, bestEntity.y, bestAimZ, 10, packABGR(255, 138, 36));
        if (wDef.id === 'shotgun' && game.firePools) {
          game.firePools.push({ x: bestEntity.x, y: bestEntity.y, z: bestEntity.z || 0, timer: 2.2, radius: 1.1, tick: 0.1 });
        }
      }
      // Arterial blood splatter painted directly onto a nearby wall behind the struck enemy!
      if (wallHit.solidWall && wallHit.dist - bestDist < 1.85) {
        game.addWallDecal(
          wallHit.mx, wallHit.my,
          wallHit.wallU + (Math.random() - 0.5) * 0.12,
          (wallHit.z ?? endZ) + (Math.random() - 0.5) * 0.12,
          isHeadshot ? 0.14 : 0.095,
          packABGR(132, 12, 24),
          packABGR(82, 6, 14)
        );
      }
      hitTarget = true;
    } else if (bestKind === 'barrel') {
      game.damageBarrel(bestEntity, wDef.damage);
      hitTarget = true;
    } else if (bestKind === 'pumpkin') {
      game.smashPumpkin(bestEntity);
      hitTarget = true;
    } else if (bestKind === 'urn') {
      if (typeof game.smashUrn === 'function') game.smashUrn(bestEntity);
      hitTarget = true;
    } else if (wallHit.hitWall) {
      game.spawnParticles(wallHit.x, wallHit.y, wallHit.z ?? eyeZ, 4, packABGR(255, 220, 125));
      if (wallHit.solidWall) {
        // Shootable Lever Switches! Blast a switch across a toxic pit to unlock linked gates!
        if (level.grid[wallHit.my]?.[wallHit.mx] === SWITCH_OFF_TILE && typeof game.activateSwitch === 'function') {
          game.activateSwitch(wallHit.mx, wallHit.my);
          hitTarget = true;
        }
        // Persistent 3D bullet hole / shotgun pellet pit snapped onto the 32x32 wall!
        game.addWallDecal(
          wallHit.mx, wallHit.my,
          wallHit.wallU,
          wallHit.z ?? eyeZ,
          wDef.id === 'shotgun' ? 0.038 : 0.052,
          packABGR(38, 30, 34),
          packABGR(10, 6, 10)
        );
      }
    }
  }

  if (hitTarget) {
    game.hitmarkerTimer = anyHeadshot ? 0.24 : 0.16;
    if (anyHeadshot) {
      game.headshotHitmarker = 0.26;
      game.audio.playHeadshot();
    }
  }
}

/**
 * Check if Red's center crosshair is currently aimed over an alive enemy or explosive barrel
 * (for subtle dynamic crosshair target highlight!).
 */
export function getCrosshairTargetKind(game) {
  const { player, level, enemies, barrels } = game;
  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const eyeZ = player.eyeZ ?? 0.54;
  const tanPitch = (player.pitch || 0) * 0.62;
  const wallHit = castWorldRay(level, level.doors, player.x, player.y, player.angle, 16, eyeZ, tanPitch);
  const maxD = wallHit.dist;

  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const proj = dx * dirX + dy * dirY;
    if (proj <= 0.1 || proj >= maxD) continue;
    const perpSq = dx * dx + dy * dy - proj * proj;
    const r = e.radius * 1.02;
    if (perpSq <= r * r) {
      const eBaseZ = (e.z || 0) + (e.hoverZ || 0);
      const aimZ = eyeZ + proj * tanPitch;
      if (aimZ >= eBaseZ - 0.14 && aimZ <= eBaseZ + (e.scale || 1) + 0.16) {
        const headR = e.radius * (e.headRadiusMult || 0.5);
        const headBot = eBaseZ + (e.scale || 1.0) * (e.headRatio || 0.74);
        const headTop = eBaseZ + (e.scale || 1.0) * 1.04;
        return (perpSq <= headR * headR && aimZ >= headBot && aimZ <= headTop) ? 'head' : 'enemy';
      }
    }
  }
  for (const b of barrels) {
    if (!b.alive) continue;
    const dx = b.x - player.x;
    const dy = b.y - player.y;
    const proj = dx * dirX + dy * dirY;
    if (proj <= 0.1 || proj >= maxD) continue;
    const perpSq = dx * dx + dy * dy - proj * proj;
    if (perpSq <= 0.35 * 0.35) return 'barrel';
  }
  return null;
}

/**
 * Draw Red Riding Hood's bespoke first-person weapon viewmodel with classic DOOM figure-8 bobbing
 * and subtle dynamic warm torch/muzzle tinting!
 */
export function renderWeaponViewmodel(ctx, game) {
  const { player, sprites, time, raycaster } = game;

  // If Quick-Melee Hatchet Chop is active while holding a gun, render the fast cleave sweep!
  const isQuickMelee = player.quickMeleeTimer > 0 && player.weapon !== 'hatchet';
  const wId = isQuickMelee ? 'hatchet' : player.weapon;
  const frames = sprites.weapons[wId];
  if (!frames) return;

  let surf = frames.idle;
  const t = isQuickMelee ? player.quickMeleeTimer : player.weaponAnimTimer;
  const tot = isQuickMelee ? (player.quickMeleeTotal || 0.38) : (player.weaponAnimTotal || 0.4);
  let swingX = 0;
  let swingY = 0;
  let swingRot = 0;

  if (t > 0) {
    const progress = 1 - t / tot;
    if (wId === 'hatchet') {
      // Smooth dynamic Hexen-style overhead raise -> fierce downward-left cleave -> follow-through!
      if (progress < 0.22) {
        surf = frames.windup;
        const p = progress / 0.22;
        swingX = p * 22;
        swingY = -p * 18;
        swingRot = p * 0.14;
      } else if (progress < 0.56) {
        surf = frames.fire;
        const p = (progress - 0.22) / 0.34;
        swingX = 22 - p * 125;
        swingY = -18 + Math.sin(p * Math.PI) * 28 + p * 30;
        swingRot = 0.14 - p * 0.72;
      } else {
        surf = frames.recoil;
        const p = (progress - 0.56) / 0.44;
        swingX = -103 * (1 - p);
        swingY = 12 * (1 - p);
        swingRot = -0.58 * (1 - p);
      }
    } else if (wId === 'shotgun') {
      if (progress < 0.14) surf = frames.fire;
      else if (progress < 0.34) surf = frames.recoil;
      else if (progress < 0.68) surf = frames.reload1;
      else if (progress < 0.92) surf = frames.reload2;
      else surf = frames.idle;
    } else {
      if (progress < 0.24) surf = frames.fire;
      else if (progress < 0.58) surf = frames.recoil;
      else surf = frames.idle;
    }
  } else if (wId === 'lantern' || wId === 'grimoire') {
    surf = Math.floor(time * 5) % 2 === 0 ? frames.idle : frames.idle2;
  }

  // Classic DOOM figure-8 walk sway + strafe banking + turn inertia + 3D jump/fall landing weight!
  const airDip = Math.max(-12, Math.min(14, -(player.vz || 0) * 2.8)) + (player.landDip || 0) * 105;
  const dashSway = (player.dashTimer > 0 ? (player.dashStrafe || 0) * 18 : 0);
  const turnLag = (player.turnSway || 0) * 22;
  const crankJiggle = (wId === 'crankgun' && t > 0) ? Math.sin(time * 72) * 3.5 : 0;
  const bobX = Math.cos(player.bobPhase) * player.bobMag * 10 + (player.strafeSway || 0) * 14 + dashSway + turnLag + crankJiggle;
  const bobY = Math.abs(Math.sin(player.bobPhase)) * player.bobMag * 7 + airDip;
  const switchDrop = isQuickMelee ? 0 : (player.weaponSwitchOffset * player.weaponSwitchOffset) * 78;

  // Per-weapon authentic DOOM/Hexen lower-third framing for 640x332 viewport!
  const layout = {
    flintlock: { scale: 0.90, dx: 0, dy: 16 },
    shotgun: { scale: 0.92, dx: 0, dy: 16 },
    crossbow: { scale: 0.92, dx: 0, dy: 18 },
    hatchet: { scale: 0.92, dx: 232, dy: 12 },
    lantern: { scale: 0.86, dx: 112, dy: 16 },
    crankgun: { scale: 0.88, dx: 14, dy: 16 },
    mortar: { scale: 0.88, dx: 0, dy: 18 },
    grimoire: { scale: 0.90, dx: 0, dy: 16 },
  }[wId] || { scale: 0.90, dx: 0, dy: 16 };

  const drawW = Math.round(surf.w * layout.scale);
  const drawH = Math.round(surf.h * layout.scale);
  const x = Math.round((VIEW_W - drawW) / 2 + layout.dx + bobX + swingX);
  const y = Math.round(VIEW_H - drawH + layout.dy + bobY + switchDrop + swingY);

  const light = [1, 1, 1];
  raycaster.sampleLight(player.x, player.y, light);
  const bright = Math.min(1.25, Math.max(0.55, (light[0] + light[1] + light[2]) / 3 + game.muzzleLight * 0.35));

  const inTome = (game.tomeTimer || 0) > 0;
  const inBerserkAxe = wId === 'hatchet' && (game.berserkTimer || 0) > 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.filter = inTome
    ? `brightness(${(bright * 1.24).toFixed(2)}) saturate(1.65) sepia(0.32) drop-shadow(0 0 6px rgba(255,190,60,0.85))`
    : inBerserkAxe
      ? `brightness(${(bright * 1.15).toFixed(2)}) saturate(1.8) hue-rotate(-14deg) drop-shadow(0 0 5px rgba(255,40,60,0.85))`
      : (game.overdriveTimer > 0)
        ? `brightness(${(bright * 1.18).toFixed(2)}) saturate(1.45) sepia(0.22)`
        : `brightness(${bright.toFixed(2)})`;
  if (Math.abs(swingRot) > 0.01) {
    const pivX = x + drawW * 0.65;
    const pivY = y + drawH * 0.9;
    ctx.translate(pivX, pivY);
    ctx.rotate(swingRot);
    ctx.drawImage(surf.canvas, -drawW * 0.65, -drawH * 0.9, drawW, drawH);
  } else {
    ctx.drawImage(surf.canvas, x, y, drawW, drawH);
  }
  ctx.restore();
}
