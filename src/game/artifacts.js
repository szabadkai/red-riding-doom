// Hexen / Heretic Tactical Artifact Belt & Tome of Power Engine for RED RIDING DOOM!
// Implements 5 iconic carryable dark-fantasy artifacts:
// 1. Quartz Picnic Flask     (Hexen Quartz Flask)       -> Instant +35 HP emergency heal
// 2. Silver Repulsion Bell   (Hexen Disc of Repulsion!) -> 360° shockwave: hurls monsters (wall-slam/hazard kills!), reflects all projectiles, bowls barrels!
// 3. Brimstone Flechette     (Hexen Flechette!)         -> Lobbed alchemical vial bursting into a lingering toxic-ember gas cloud
// 4. Ironbark Warding Boots  (DOOM Radsuit / Hexen)     -> 28s Acid & Lava immunity + 25% damage ward
// 5. Tome of the Blood Moon  (Heretic Tome of Power!)   -> 14s supercharged arcane alt-modes for ALL 8 weapons!

import { packABGR } from '../assets/pixelArt.js';
import { isDoorTile } from '../engine/raycaster.js?v=basement';
import { getFloorHeight } from './levels.js?v=basement';
import { isPointWalkable } from './enemies.js?v=basement';

export const ARTIFACT_ORDER = ['flask', 'repulsion', 'flechette', 'ward', 'tome'];

export const ARTIFACT_DEFS = {
  flask: {
    id: 'flask',
    name: 'Quartz Flask',
    short: 'FLASK',
    pickupType: 'art_flask',
    spriteKey: 'art_flask',
    maxStack: 8,
    color: '#ff5c72',
    desc: '+35 HP Emergency Heal',
  },
  repulsion: {
    id: 'repulsion',
    name: 'Silver Repulsion Bell',
    short: 'REPULSE',
    pickupType: 'art_repulsion',
    spriteKey: 'art_repulsion',
    maxStack: 6,
    color: '#8cf0ff',
    desc: 'Blast Foes & Reflect Projectiles',
  },
  flechette: {
    id: 'flechette',
    name: 'Brimstone Flechette',
    short: 'FLECHETTE',
    pickupType: 'art_flechette',
    spriteKey: 'art_flechette',
    maxStack: 6,
    color: '#62f28c',
    desc: 'Lob Alchemical Gas Bomb',
  },
  ward: {
    id: 'ward',
    name: 'Ironbark Ward Boots',
    short: 'WARD',
    pickupType: 'art_ward',
    spriteKey: 'art_ward',
    maxStack: 4,
    color: '#7ef2a8',
    desc: '28s Acid/Lava Immunity + Ward',
  },
  tome: {
    id: 'tome',
    name: 'Tome of the Blood Moon',
    short: 'TOME',
    pickupType: 'art_tome',
    spriteKey: 'art_tome',
    maxStack: 4,
    color: '#ffd25a',
    desc: '14s Supercharged Weapons!',
  },
};

export function createEmptyInventory() {
  return {
    counts: { flask: 0, repulsion: 0, flechette: 0, ward: 0, tome: 0 },
    selected: 'flask',
  };
}

export function getOwnedArtifacts(player) {
  if (!player?.inventory) return [];
  return ARTIFACT_ORDER.filter((id) => (player.inventory.counts[id] || 0) > 0);
}

export function giveArtifact(game, artId, amount = 1) {
  const def = ARTIFACT_DEFS[artId];
  if (!def || !game.player?.inventory) return false;
  const inv = game.player.inventory;
  const cur = inv.counts[artId] || 0;
  if (cur >= def.maxStack) return false;
  inv.counts[artId] = Math.min(def.maxStack, cur + amount);
  // Auto-select newly acquired artifact if current slot is empty
  if ((inv.counts[inv.selected] || 0) <= 0) {
    inv.selected = artId;
  }
  return true;
}

export function cycleArtifact(game, dir = 1) {
  const inv = game.player?.inventory;
  if (!inv) return;
  const owned = getOwnedArtifacts(game.player);
  if (owned.length === 0) {
    game.addMessage('ARTIFACT BELT EMPTY', 1.6, '#b89ea8');
    return;
  }
  const idx = owned.indexOf(inv.selected);
  const next = idx === -1 ? 0 : (idx + dir + owned.length) % owned.length;
  inv.selected = owned[next];
  const def = ARTIFACT_DEFS[inv.selected];
  if (game.audio) game.audio.playArtifactSelect();
  game.weaponToast = { text: `ARTIFACT: ${def.name.toUpperCase()} (x${inv.counts[inv.selected]}) [Z]`, timer: 1.8 };
}

export function useActiveArtifact(game, forcedId = null) {
  const { player, audio } = game;
  const inv = player?.inventory;
  if (!inv) return false;

  let artId = forcedId || inv.selected;
  if ((inv.counts[artId] || 0) <= 0) {
    const owned = getOwnedArtifacts(player);
    if (owned.length === 0) {
      game.addMessage('NO ARTIFACTS READY!', 1.6, '#b89ea8');
      audio.playLocked();
      return false;
    }
    if (forcedId) {
      game.addMessage(`NO ${ARTIFACT_DEFS[forcedId].name.toUpperCase()} LEFT!`, 1.6, '#b89ea8');
      audio.playLocked();
      return false;
    }
    artId = owned[0];
    inv.selected = artId;
  }

  const def = ARTIFACT_DEFS[artId];

  if (artId === 'flask') {
    if (player.hp >= player.maxHp) {
      game.addMessage('HEALTH ALREADY FULL!', 1.6, '#ffe078');
      audio.playLocked();
      return false;
    }
    inv.counts.flask--;
    player.hp = Math.min(player.maxHp, player.hp + 35);
    game.pickupFlash = Math.max(game.pickupFlash, 0.7);
    audio.playArtifactUse('flask');
    game.showCallout('QUARTZ FLASK +35 HP', '#ff6e82', 1.2);
    game.addMessage('DRANK QUARTZ PICNIC FLASK (+35 HP)', 2.4, '#ff8a96');
    player.faceExpr = 'grin';
    player.faceTimer = 0.75;
  } else if (artId === 'repulsion') {
    inv.counts.repulsion--;
    triggerRepulsionShockwave(game);
  } else if (artId === 'flechette') {
    inv.counts.flechette--;
    throwFlechette(game);
  } else if (artId === 'ward') {
    inv.counts.ward--;
    game.wardTimer = Math.max(game.wardTimer || 0, 28.0);
    game.chillTimer = 0;
    game.pickupFlash = Math.max(game.pickupFlash, 0.65);
    audio.playArtifactUse('ward');
    game.showCallout('IRONBARK WARD — 28s!', '#7ef2a8', 1.45);
    game.addMessage('IRONBARK BOOTS ACTIVE: IMMUNE TO ACID & LAVA + 25% WARD!', 3.2, '#7ef2a8');
  } else if (artId === 'tome') {
    inv.counts.tome--;
    game.tomeTimer = Math.max(game.tomeTimer || 0, 14.0);
    game.pickupFlash = Math.max(game.pickupFlash, 0.85);
    game.addShake(6.0);
    audio.playArtifactUse('tome');
    game.showCallout('TOME OF POWER UNLEASHED!', '#ffd25a', 1.6);
    game.addMessage('BLOOD MOON TOME ACTIVE (14s): ALL WEAPONS SUPERCHARGED!', 3.6, '#ffe078');
    player.faceExpr = 'grin';
    player.faceTimer = 1.4;
    if (game.voices) game.voices.say('overdrive', { chance: 0.75 });
  }

  // If stack just emptied, auto-advance to next owned artifact
  if ((inv.counts[inv.selected] || 0) <= 0) {
    const remaining = getOwnedArtifacts(player);
    if (remaining.length > 0) inv.selected = remaining[0];
  }
  return true;
}

/**
 * Hexen's Legendary Disc of Repulsion — Silver Repulsion Bell!
 * Blasts nearby monsters flying backward (slamming into walls, pits, crushers, acid/lava!),
 * reflects EVERY nearby enemy projectile straight back at 2.6x damage, and bowls explosive barrels!
 */
function triggerRepulsionShockwave(game) {
  const { player, enemies, projectiles, barrels, audio } = game;
  const pz = player.z || 0;
  audio.playArtifactUse('repulsion');
  game.addShake(7.5);
  game.teleFlash = Math.max(game.teleFlash || 0, 0.52);

  // Expanding 360-degree silver-cyan shockwave particle ring!
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    game.particles.push({
      x: player.x + Math.cos(a) * 0.45,
      y: player.y + Math.sin(a) * 0.45,
      z: (player.eyeZ || 0.56) - 0.14,
      vx: Math.cos(a) * 9.5,
      vy: Math.sin(a) * 9.5,
      vz: 0.25 + (i % 3) * 0.15,
      life: 0.34,
      size: 3.0,
      abgr: i % 2 === 0 ? packABGR(145, 240, 255) : packABGR(245, 248, 255),
      float: true,
    });
  }

  let blastedCount = 0;
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 5.6 || Math.abs((e.z || 0) - pz) > 1.8) continue;
    const invD = 1 / Math.max(0.15, dist);
    const nx = dx * invD;
    const ny = dy * invD;
    const force = e.isBoss ? 7.5 : 15.5 * (1 - dist / 7.2);
    e.kbVx = nx * force;
    e.kbVy = ny * force;
    e.kbTimer = e.isBoss ? 0.18 : 0.36;
    e.kbWallSlammed = false;
    if (!e.isBoss) {
      e.vz = Math.max(e.vz || 0, 2.8);
      e.state = 'hurt';
      e.stateTimer = Math.max(e.stateTimer || 0, 0.38);
    }
    game.damageEnemy(e, 14, nx, ny, { armorPierce: true, kbMult: 0.2 });
    blastedCount++;
  }

  let reflectedCount = 0;
  for (const p of projectiles) {
    if (p.fromPlayer) continue;
    const dx = p.x - player.x;
    const dy = p.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6.2) continue;
    const invD = 1 / Math.max(0.15, dist);
    const spd = Math.max(13.5, Math.hypot(p.vx, p.vy) * 1.9);
    p.fromPlayer = true;
    p.homing = false;
    p.parried = true;
    p.vx = dx * invD * spd;
    p.vy = dy * invD * spd;
    p.vz = 0;
    p.damage = Math.max(65, Math.round(p.damage * 2.6));
    p.splashRadius = Math.max(p.splashRadius || 0, 1.8);
    p.life = 2.6;
    game.spawnParticles(p.x, p.y, p.z ?? (pz + 0.5), 10, packABGR(145, 240, 255));
    reflectedCount++;
  }

  // Also bowl nearby explosive barrels straight away!
  for (const b of barrels) {
    if (!b.alive) continue;
    const dx = b.x - player.x;
    const dy = b.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4.6) {
      const invD = 1 / Math.max(0.15, dist);
      game.launchBarrel(b, dx * invD, dy * invD);
    }
  }

  const note = reflectedCount > 0
    ? `REPULSION WAVE! (${blastedCount} BLASTED, ${reflectedCount} REFLECTED)`
    : blastedCount > 0
      ? `REPULSION WAVE! (${blastedCount} BLASTED)`
      : 'SILVER REPULSION BELL!';
  game.showCallout(note, '#8cf0ff', 1.35);
  if (reflectedCount > 0) {
    game.parryCount = (game.parryCount || 0) + reflectedCount;
    game.addFury(24);
  }
}

/**
 * Hexen's Brimstone Flechette — lobbed glass vial bursting into a lethal alchemical gas cloud!
 */
function throwFlechette(game) {
  const { player, audio } = game;
  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const tanPitch = (player.pitch || 0) * 0.62;
  const eyeZ = player.eyeZ ?? 0.56;
  const spd = 8.6;
  audio.playArtifactUse('flechette');
  game.projectiles.push({
    fromPlayer: true,
    type: 'flechette_vial',
    x: player.x + dirX * 0.35,
    y: player.y + dirY * 0.35,
    z: eyeZ - 0.08,
    vx: dirX * spd,
    vy: dirY * spd,
    vz: spd * tanPitch + 2.35,
    gravity: 9.8,
    bounces: 1,
    flechette: true,
    damage: 32,
    splashRadius: 0,
    life: 1.6,
  });
  game.showCallout('FLECHETTE TOSSED!', '#62f28c', 1.0);
}

export function spawnGasCloud(game, x, y, z) {
  const gz = z !== undefined ? z : getFloorHeight(game.level, x, y);
  game.gasClouds.push({
    x,
    y,
    z: gz,
    radius: 2.35,
    timer: 6.8,
    tick: 0.05,
  });
  game.audio.withSpatial(x, y, game.player, () => game.audio.playArtifactUse('flechette_burst'));
  game.spawnParticles(x, y, gz + 0.35, 20, packABGR(82, 245, 118));
  game.spawnParticles(x, y, gz + 0.45, 10, packABGR(255, 196, 68));
}

export function updateArtifactSystems(game, dt) {
  const { level, enemies } = game;

  // 1. Active Power-Up Timers (Tome of Power, Ironbark Ward, Berserk Elixir)
  if ((game.tomeTimer || 0) > 0) {
    game.tomeTimer = Math.max(0, game.tomeTimer - dt);
    if (game.tomeTimer === 0) {
      game.addMessage('THE BLOOD MOON TOME FADES...', 2.2, '#d4b898');
    }
  }
  if ((game.wardTimer || 0) > 0) {
    game.wardTimer = Math.max(0, game.wardTimer - dt);
    if (game.wardTimer === 0) {
      game.addMessage('IRONBARK WARD BOOTS WORE OFF!', 2.2, '#b8d4c2');
    }
  }
  if ((game.berserkTimer || 0) > 0) {
    game.berserkTimer = Math.max(0, game.berserkTimer - dt);
    if (game.berserkTimer === 0) {
      game.addMessage('BERSERK BLOOD ELIXIR SUBSITED.', 2.2, '#d4a8b0');
    }
  }

  // 2. Active Enemy Physics Knockback (Repulsion Bell wall-slams & hazard pushes!)
  for (const e of enemies) {
    if (!e.alive || !(e.kbTimer > 0)) continue;
    e.kbTimer = Math.max(0, e.kbTimer - dt);
    const nx = e.x + e.kbVx * dt;
    const ny = e.y + e.kbVy * dt;
    let slammed = false;
    if (isPointWalkable(game, nx, e.y, e.radius, e.id, null, 0.45)) {
      e.x = nx;
    } else {
      slammed = true;
      e.kbVx = -e.kbVx * 0.25;
    }
    if (isPointWalkable(game, e.x, ny, e.radius, e.id, null, 0.45)) {
      e.y = ny;
    } else {
      slammed = true;
      e.kbVy = -e.kbVy * 0.25;
    }
    const drag = Math.max(0, 1 - dt * 5.2);
    e.kbVx *= drag;
    e.kbVy *= drag;

    if (slammed && !e.kbWallSlammed && Math.hypot(e.kbVx, e.kbVy) > 2.2) {
      e.kbWallSlammed = true;
      game.damageEnemy(e, 34, 0, 0, { armorPierce: true });
      game.addShake(4.2);
      game.audio.withSpatial(e.x, e.y, game.player, () => game.audio.playCrusherThud());
      game.spawnParticles(e.x, e.y, (e.z || 0) + 0.5, 14, packABGR(220, 200, 180));
      game.showCallout('WALL SLAM! +34', '#8cf0ff', 1.0);
    }

    // Check if enemy was hurled into bubbling Acid (4) or Molten Lava (5)!
    const ex = Math.floor(e.x), ey = Math.floor(e.y);
    if (ey >= 0 && ex >= 0 && ey < level.h && ex < level.w) {
      const fc = level.floorGrid?.[ey]?.[ex] || 0;
      if ((fc === 4 || fc === 5) && !e.hover && Math.random() < dt * 8) {
        game.damageEnemy(e, fc === 5 ? 18 : 11, 0, 0, { armorPierce: true });
        game.spawnParticles(e.x, e.y, (e.z || 0) + 0.2, 5, fc === 5 ? packABGR(255, 130, 32) : packABGR(95, 245, 95));
      }
    }
  }

  // 3. Lingering Alchemical Flechette Gas Clouds!
  const clouds = game.gasClouds;
  if (!clouds) return;
  for (let i = clouds.length - 1; i >= 0; i--) {
    const gc = clouds[i];
    gc.timer -= dt;
    gc.tick -= dt;
    if (gc.timer <= 0) {
      clouds.splice(i, 1);
      continue;
    }
    // Billowing swirling emerald-gold toxic alchemical mist particles!
    if (Math.random() < dt * 32) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * gc.radius * 0.88;
      game.particles.push({
        x: gc.x + Math.cos(a) * r,
        y: gc.y + Math.sin(a) * r,
        z: gc.z + 0.12 + Math.random() * 0.72,
        vx: -Math.sin(a) * 0.65,
        vy: Math.cos(a) * 0.65,
        vz: 0.45 + Math.random() * 0.4,
        life: 0.42 + Math.random() * 0.25,
        size: 3.8,
        abgr: Math.random() > 0.3 ? packABGR(72, 232, 108) : packABGR(232, 198, 62),
        float: true,
      });
    }
    if (gc.tick <= 0) {
      gc.tick = 0.26;
      for (const e of enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - gc.x, e.y - gc.y) < gc.radius + e.radius * 0.5 && Math.abs((e.z || 0) - gc.z) < 1.2) {
          game.damageEnemy(e, 14, e.x - gc.x, e.y - gc.y, { armorPierce: true });
        }
      }
    }
  }
}
