// Upgraded Tactical Fairy-Tale Bestiary AI:
// - Bramble Wolf: Pack flanking + telegraphed mid-air POUNCE leap (interruptible for Counter-Shot!)
// - Hollow Huntsman: Visible 3-pellet blazing blunderbuss tracer spread + strafe-reload
// - Briar Imp: Vertical hovering flight + rapid fireballs + evasive dart
// - Briar Reaper (NEW!): Cursed scarecrow wraith casting gently homing emerald willow-wisps + scythe cleave
// - Werewolf Brute: Enters Blood Frenzy below 60% HP with triple bone fans & frenzy rush
// - THE BIG BAD WOLF (2-Phase Boss): Grandma disguise + Wolf summon -> Unleashed Sovereign with
//   5-shot crimson fans, charge slams, and 360-degree Blood-Moon Novas!

import { packABGR } from '../assets/pixelArt.js';
import { isDoorTile, isSeeThroughWall, SWITCH_OFF_TILE, PUSHWALL_TILE } from '../engine/raycaster.js?v=saga5';
import { getFloorHeight } from './levels.js?v=saga5';
import { spawnGasCloud } from './artifacts.js?v=saga5';

export const ENEMY_SPECS = {
  wolf: {
    name: 'Bramble Wolf',
    hp: 78,
    speed: 3.12,
    radius: 0.34,
    scale: 0.92,
    attackRange: 3.5, // Triggers fast serpentine pounce leap from mid-close range!
    meleeRange: 1.28,
    windupTime: 0.25,
    attackCooldown: 0.95,
    damage: 12,
    mode: 'pounce',
    painChance: 0.32,
    headRatio: 0.66,
    headRadiusMult: 0.46,
    spriteKey: 'wolf',
  },
  huntsman: {
    name: 'Hollow Huntsman',
    hp: 118,
    speed: 1.95,
    radius: 0.34,
    scale: 1.04,
    attackRange: 9.2,
    windupTime: 0.36,
    attackCooldown: 1.32,
    damage: 8, // per blazing tracer pellet (4 pellets, partially led!)
    mode: 'tracer_spread',
    painChance: 0.24,
    headRatio: 0.74,
    headRadiusMult: 0.52,
    leadFactor: 0.36,
    spriteKey: 'huntsman',
    drop: 'ammo_shells',
  },
  imp: {
    name: 'Briar Imp',
    hp: 128,
    speed: 2.42,
    radius: 0.34,
    scale: 0.98,
    hover: true,
    attackRange: 10.0,
    windupTime: 0.32,
    attackCooldown: 1.24,
    damage: 15,
    mode: 'projectile',
    projType: 'fireball',
    projSpeed: 8.2,
    painChance: 0.24,
    headRatio: 0.73,
    headRadiusMult: 0.50,
    leadFactor: 0.44,
    spriteKey: 'imp',
  },
  reaper: {
    name: 'Briar Reaper',
    hp: 215,
    speed: 2.08,
    radius: 0.38,
    scale: 1.18,
    elite: true,
    attackRange: 10.2,
    meleeRange: 1.68,
    windupTime: 0.38,
    attackCooldown: 1.42,
    damage: 16,
    mode: 'reaper',
    projType: 'wisp',
    projSpeed: 6.2,
    painChance: 0.16,
    headRatio: 0.76,
    headRadiusMult: 0.50,
    leadFactor: 0.32,
    spriteKey: 'reaper',
    drop: 'ammo_bolts',
  },
  werewolf: {
    name: 'Werewolf Brute',
    hp: 295,
    speed: 2.38,
    radius: 0.42,
    scale: 1.22,
    elite: true,
    attackRange: 7.8,
    meleeRange: 1.62,
    windupTime: 0.32,
    attackCooldown: 1.12,
    damage: 20,
    mode: 'werewolf',
    projType: 'bone',
    projSpeed: 8.8,
    painChance: 0.12,
    headRatio: 0.75,
    headRadiusMult: 0.50,
    leadFactor: 0.45,
    spriteKey: 'werewolf',
  },
  boss: {
    name: 'THE BIG BAD WOLF',
    hp: 980,
    speed: 2.28,
    radius: 0.52,
    scale: 1.46,
    attackRange: 11.8,
    meleeRange: 1.82,
    windupTime: 0.36,
    attackCooldown: 1.02,
    damage: 22,
    mode: 'boss',
    projType: 'bone',
    projSpeed: 9.2,
    painChance: 0.05,
    headRatio: 0.76,
    headRadiusMult: 0.48,
    leadFactor: 0.52,
    spriteKey: 'boss_grandma',
    isBoss: true,
  },
  witch: {
    name: 'Briar Witch',
    hp: 168,
    speed: 2.28,
    radius: 0.34,
    scale: 1.06,
    attackRange: 10.6,
    windupTime: 0.36,
    attackCooldown: 1.35,
    damage: 15,
    mode: 'witch',
    projType: 'hex',
    projSpeed: 7.6,
    painChance: 0.18,
    headRatio: 0.74,
    headRadiusMult: 0.50,
    leadFactor: 0.48,
    spriteKey: 'witch',
    drop: 'ammo_embers',
  },
  golem: {
    name: 'Gingerbread Golem',
    hp: 365,
    speed: 1.64,
    radius: 0.46,
    scale: 1.32,
    elite: true,
    armored: true,
    helmeted: true,
    attackRange: 7.4,
    meleeRange: 1.78,
    windupTime: 0.44,
    attackCooldown: 1.38,
    damage: 24,
    mode: 'golem',
    projType: 'fireball',
    projSpeed: 7.8,
    painChance: 0.08,
    headRatio: 0.78,
    headRadiusMult: 0.48,
    leadFactor: 0.35,
    spriteKey: 'golem',
    drop: 'medkit_basket',
  },
  wraith: {
    name: 'Frost Wraith',
    hp: 148,
    speed: 2.82,
    radius: 0.34,
    scale: 1.08,
    hover: true,
    attackRange: 11.2,
    windupTime: 0.31,
    attackCooldown: 1.22,
    damage: 12,
    mode: 'wraith',
    projType: 'frost',
    projSpeed: 9.6,
    painChance: 0.22,
    headRatio: 0.74,
    headRadiusMult: 0.50,
    leadFactor: 0.54,
    spriteKey: 'wraith',
    drop: 'ammo_bolts',
  },
  stalker: {
    name: 'Shadow Stalker',
    hp: 92,
    speed: 3.68,
    radius: 0.32,
    scale: 0.78,
    attackRange: 3.9,
    meleeRange: 1.28,
    windupTime: 0.2,
    attackCooldown: 0.84,
    damage: 13,
    mode: 'pounce',
    painChance: 0.3,
    headRatio: 0.72,
    headRadiusMult: 0.44,
    spriteKey: 'stalker',
  },
  knight: {
    name: 'Cinder Knight',
    hp: 265,
    speed: 1.96,
    radius: 0.4,
    scale: 1.2,
    elite: true,
    shielded: true,
    helmeted: true,
    attackRange: 8.8,
    meleeRange: 1.72,
    windupTime: 0.36,
    attackCooldown: 1.24,
    damage: 19,
    mode: 'knight',
    projType: 'cinder',
    projSpeed: 9.4,
    painChance: 0.1,
    headRatio: 0.78,
    headRadiusMult: 0.46,
    leadFactor: 0.42,
    spriteKey: 'knight',
    drop: 'ammo_shells',
  },
  boss_witch: {
    name: 'THE CANDY WITCH',
    hp: 1120,
    speed: 2.38,
    radius: 0.5,
    scale: 1.46,
    attackRange: 12.2,
    meleeRange: 1.82,
    windupTime: 0.34,
    attackCooldown: 0.98,
    damage: 20,
    mode: 'boss_witch',
    projType: 'hex',
    projSpeed: 8.6,
    painChance: 0.05,
    headRatio: 0.76,
    headRadiusMult: 0.48,
    leadFactor: 0.55,
    spriteKey: 'boss_witch1',
    isBoss: true,
  },
  boss_queen: {
    name: 'THE SNOW QUEEN',
    hp: 1240,
    speed: 2.55,
    radius: 0.48,
    scale: 1.46,
    hover: true,
    attackRange: 13.0,
    meleeRange: 1.8,
    windupTime: 0.32,
    attackCooldown: 0.94,
    damage: 19,
    mode: 'boss_queen',
    projType: 'frost',
    projSpeed: 10.2,
    painChance: 0.05,
    headRatio: 0.76,
    headRadiusMult: 0.48,
    leadFactor: 0.58,
    spriteKey: 'boss_queen1',
    isBoss: true,
  },
  boss_giant: {
    name: 'THE SKY GIANT',
    hp: 1450,
    speed: 2.15,
    radius: 0.56,
    scale: 1.56,
    armored: true,
    helmeted: true,
    attackRange: 12.5,
    meleeRange: 2.05,
    windupTime: 0.38,
    attackCooldown: 1.04,
    damage: 25,
    mode: 'boss_giant',
    projType: 'cinder',
    projSpeed: 9.6,
    painChance: 0.04,
    headRatio: 0.78,
    headRadiusMult: 0.48,
    leadFactor: 0.5,
    spriteKey: 'boss_giant1',
    isBoss: true,
  },
  boss_king: {
    name: 'THE ASHEN KING',
    hp: 1680,
    speed: 2.48,
    radius: 0.54,
    scale: 1.54,
    armored: true,
    helmeted: true,
    attackRange: 13.2,
    meleeRange: 1.98,
    windupTime: 0.31,
    attackCooldown: 0.9,
    damage: 26,
    mode: 'boss_king',
    projType: 'cinder',
    projSpeed: 10.4,
    painChance: 0.03,
    headRatio: 0.78,
    headRadiusMult: 0.46,
    leadFactor: 0.62,
    spriteKey: 'boss_king1',
    isBoss: true,
  },
};

export function createEnemyInstance(raw, diffScale, level = null) {
  const spec = ENEMY_SPECS[raw.type] || ENEMY_SPECS.wolf;
  const hp = Math.round(spec.hp * diffScale.enemyHp);
  const baseZ = level ? getFloorHeight(level, raw.x, raw.y) : 0;
  // Orient enemy away from nearest wall toward open room space for authentic Wolf3D/DOOM patrol facing!
  let startAngle = raw.angle !== undefined ? raw.angle : ((raw.id * 1.618) % (Math.PI * 2));
  if (raw.angle === undefined && level) {
    const mx = Math.floor(raw.x), my = Math.floor(raw.y);
    const dirs = [[1, 0, 0], [-1, 0, Math.PI], [0, 1, Math.PI / 2], [0, -1, -Math.PI / 2]];
    let bestOpen = -1;
    for (const [dx, dy, ang] of dirs) {
      let open = 0;
      for (let step = 1; step <= 4; step++) {
        const nx = mx + dx * step, ny = my + dy * step;
        if (ny < 0 || nx < 0 || ny >= level.h || nx >= level.w || level.grid[ny][nx] !== 0) break;
        open++;
      }
      if (open > bestOpen) { bestOpen = open; startAngle = ang; }
    }
  }
  const canPatrol = !spec.isBoss && (raw.type === 'wolf' || raw.type === 'huntsman' || raw.type === 'knight' || raw.type === 'stalker' || raw.type === 'witch');
  return {
    id: raw.id,
    type: raw.type,
    name: spec.name,
    x: raw.x,
    y: raw.y,
    z: baseZ,
    vz: 0,
    angle: startAngle,
    patrol: canPatrol && (raw.id % 2 === 0),
    patrolTimer: 1.4 + (raw.id % 4) * 0.65,
    lastSeenX: raw.x,
    lastSeenY: raw.y,
    kbVx: 0,
    kbVy: 0,
    kbTimer: 0,
    kbWallSlammed: false,
    doorCooldown: 0,
    hp,
    maxHp: hp,
    speed: spec.speed * diffScale.enemySpeed,
    radius: spec.radius,
    scale: spec.scale,
    hover: !!spec.hover,
    hoverZ: spec.hover ? 0.2 : 0,
    elite: !!spec.elite,
    armored: !!spec.armored,
    shielded: !!spec.shielded,
    helmeted: !!spec.helmeted,
    headRatio: spec.headRatio || 0.74,
    headRadiusMult: spec.headRadiusMult || 0.5,
    leadFactor: Math.min(0.85, (spec.leadFactor || 0) * (diffScale.leadMult || 1.0)),
    alertRadius: diffScale.alertRadius || 5.8,
    respawnDelay: spec.isBoss ? 0 : (diffScale.respawnTime || 0),
    respawnTimer: 0,
    blinkCooldown: 1.8 + Math.random() * 1.6,
    jukeTimer: 0,
    jukeDir: Math.random() > 0.5 ? 1 : -1,
    attackCount: 0,
    attackRange: spec.attackRange,
    meleeRange: spec.meleeRange || 1.3,
    windupTime: spec.windupTime / Math.max(0.82, Math.min(1.45, diffScale.fireRate || diffScale.enemySpeed || 1)),
    attackCooldown: spec.attackCooldown / Math.max(0.82, Math.min(1.45, diffScale.fireRate || diffScale.enemySpeed || 1)),
    damage: Math.round(spec.damage * diffScale.enemyDamage),
    mode: spec.mode,
    projType: spec.projType,
    projSpeed: (spec.projSpeed || 6.5) * (diffScale.projSpeed || 1.0),
    painChance: spec.painChance * (diffScale.painMult ?? 1.0),
    spriteKey: spec.spriteKey,
    drop: spec.drop || null,
    isBoss: !!spec.isBoss,
    bossPhase: 1,
    bossPattern: 0,
    summonedWolf: false,
    frenzied: false,
    alive: true,
    alerted: false,
    state: 'idle', // idle | chase | windup | pounce | attack | hurt | dying | corpse
    stateTimer: 0,
    pounceVx: 0,
    pounceVy: 0,
    pounceHit: false,
    cooldown: 0.25 + Math.random() * 0.45,
    animTimer: Math.random() * 2,
    flankBias: (raw.id % 2 === 0 ? 1 : -1) * (0.35 + Math.random() * 0.35),
    strafeDir: Math.random() > 0.5 ? 1 : -1,
    strafeTimer: 1.0 + Math.random(),
    targetEnemy: null,
  };
}

export function hasLineOfSight(level, x0, y0, x1, y1) {
  if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) return false;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) return true;
  const steps = Math.ceil(dist / 0.15);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x0 + dx * t;
    const y = y0 + dy * t;
    const mx = Math.floor(x);
    const my = Math.floor(y);
    if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) return false;
    const cell = level.grid[my][mx];
    if (cell === 0 || isSeeThroughWall(cell)) continue;
    if (cell === PUSHWALL_TILE) {
      const pw = level.pushwalls?.get(`${mx},${my}`);
      if (pw && pw.progress > 0.65) continue;
    }
    if (isDoorTile(cell)) {
      const door = level.doors.get(`${mx},${my}`);
      if (door && door.open > 0.28) continue;
    }
    return false;
  }
  return true;
}

export function isPointWalkable(game, x, y, radius, ignoreEnemyId = -1, actorZ = null, maxStepUp = 0.34, minHeadroom = 0.72) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const { level } = game;
  const pts = [
    [x - radius, y - radius],
    [x + radius, y - radius],
    [x - radius, y + radius],
    [x + radius, y + radius],
  ];
  for (const [px, py] of pts) {
    const mx = Math.floor(px);
    const my = Math.floor(py);
    if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) return false;
    const cell = level.grid[my][mx];
    if (cell !== 0) {
      if (cell === PUSHWALL_TILE) {
        const pw = level.pushwalls?.get(`${mx},${my}`);
        if (!pw || pw.progress < 0.85) return false;
      } else if (isDoorTile(cell)) {
        const door = level.doors.get(`${mx},${my}`);
        if (!door || door.open < 0.65) return false;
      } else {
        return false;
      }
    }
    // Elevation step-up & crouch-crawl headroom check (supports deep negative underground ceilings!)
    if (actorZ !== null) {
      const targetFloor = level.floorHGrid[my][mx];
      if (targetFloor > actorZ + maxStepUp) return false;
      if ((level.ceilGrid?.[my]?.[mx] || 0) > 0) {
        const targetCeil = level.ceilHGrid[my][mx];
        if (targetCeil - Math.max(actorZ, targetFloor) < minHeadroom) return false;
      }
    }
  }

  for (const prop of level.props) {
    if (!prop.solid) continue;
    if (Math.hypot(prop.x - x, prop.y - y) < radius + 0.28) return false;
  }
  for (const b of game.barrels) {
    if (!b.alive) continue;
    if (Math.hypot(b.x - x, b.y - y) < radius + 0.3) return false;
  }

  if (ignoreEnemyId !== -1) {
    for (const other of game.enemies) {
      if (!other.alive || other.id === ignoreEnemyId) continue;
      if (Math.hypot(other.x - x, other.y - y) < radius + other.radius * 0.75) return false;
    }
  }
  return true;
}

/**
 * Squad Alert Propagation: alerting or wounding a monster wakes nearby allies who have LOS to it!
 */
export function alertNearbyAllies(game, src, targetX, targetY, radius = 5.8) {
  for (const ally of game.enemies) {
    if (!ally.alive || ally.alerted || ally.id === src.id) continue;
    const d = Math.hypot(ally.x - src.x, ally.y - src.y);
    if (d <= radius && hasLineOfSight(game.level, src.x, src.y, ally.x, ally.y)) {
      ally.alerted = true;
      ally.state = 'chase';
      ally.lastSeenX = targetX;
      ally.lastSeenY = targetY;
      ally.cooldown = Math.min(ally.cooldown, 0.35 + Math.random() * 0.3);
    }
  }
}

/**
 * Reactive Evasive Maneuver on Damage: Briar Witches shadow-blink sideways to break headshot chains,
 * and ranged skirmishers immediately burst-juke laterally out of Red's crosshairs!
 */
export function tryEnemyEvasiveReact(game, e) {
  if (!e || !e.alive) return;
  const { player } = game;
  alertNearbyAllies(game, e, player.x, player.y, e.alertRadius || 6.2);
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const perpX = -dy / dist;
  const perpY = dx / dist;
  if ((e.mode === 'witch' || e.mode === 'boss_witch' || e.mode === 'boss_queen') && e.blinkCooldown <= 0 && dist < 11.5) {
    const dir = Math.random() > 0.5 ? 1 : -1;
    for (const sgn of [dir, -dir]) {
      const bx = e.x + perpX * sgn * 2.25;
      const by = e.y + perpY * sgn * 2.25;
      if (isPointWalkable(game, bx, by, e.radius, e.id, e.z, 0.34) && Math.hypot(bx - player.x, by - player.y) > 1.7) {
        const c1 = e.mode === 'boss_queen' ? packABGR(120, 235, 255) : packABGR(155, 58, 240);
        const c2 = e.mode === 'boss_queen' ? packABGR(220, 252, 255) : packABGR(78, 250, 128);
        game.spawnParticles(e.x, e.y, (e.z || 0) + 0.58, 12, c1);
        e.x = bx;
        e.y = by;
        game.spawnParticles(e.x, e.y, (e.z || 0) + 0.58, 12, c2);
        e.blinkCooldown = e.isBoss ? 2.2 : 3.2;
        e.strafeDir = -sgn;
        return;
      }
    }
  }
  if (e.mode === 'tracer_spread' || e.mode === 'projectile' || e.mode === 'wraith' || e.mode === 'reaper') {
    e.jukeDir = Math.random() > 0.5 ? 1 : -1;
    e.jukeTimer = 0.42 + Math.random() * 0.22;
    e.strafeDir = e.jukeDir;
  }
}

export function updateEnemies(game, dt) {
  const { player, level, audio } = game;

  for (const e of game.enemies) {
    e.animTimer += dt;

    // Smooth vertical gravity & stair climbing for every enemy!
    const targetGround = getFloorHeight(level, e.x, e.y);
    if (e.state === 'pounce') {
      e.z += e.vz * dt;
      e.vz -= 12.0 * dt;
      if (e.z < targetGround) { e.z = targetGround; e.vz = 0; }
    } else if (e.z > targetGround + 0.01) {
      e.vz -= 11.5 * dt;
      e.z = Math.max(targetGround, e.z + e.vz * dt);
      if (e.z <= targetGround) e.vz = 0;
    } else {
      e.z += (targetGround - e.z) * Math.min(1, dt * 12);
      e.vz = 0;
    }

    if (!e.alive) {
      if (e.state === 'dying') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'corpse';
          if (e.respawnDelay > 0 && !e.isBoss) {
            e.respawnTimer = e.respawnDelay + Math.random() * 10;
          }
        }
      } else if (e.state === 'corpse' && e.respawnTimer > 0 && !e.isBoss && !level.isArena) {
        // Classic 1993 DOOM NIGHTMARE! Corpse Resurrection!
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0) {
          const dPlayer = Math.hypot(player.x - e.x, player.y - e.y);
          if (dPlayer > 2.2 && isPointWalkable(game, e.x, e.y, e.radius, e.id)) {
            e.alive = true;
            e.hp = Math.round(e.maxHp * 0.78);
            e.alerted = true;
            e.state = 'chase';
            e.lastSeenX = player.x;
            e.lastSeenY = player.y;
            e.cooldown = 0.65;
            e.respawnTimer = 0;
            game.spawnParticles(e.x, e.y, (e.z || 0) + 0.55, 22, packABGR(255, 42, 72));
            audio.withSpatial(e.x, e.y, player, () => audio.playEnemyAlert(e.type));
            if (dPlayer < 12) {
              game.addMessage(`NIGHTMARE! ${e.name.toUpperCase()} RISES AGAIN!`, 2.6, '#ff4d62');
            }
          } else {
            e.respawnTimer = 4.0;
          }
        }
      }
      continue;
    }

    if (e.cooldown > 0) e.cooldown -= dt;
    if (e.blinkCooldown > 0) e.blinkCooldown -= dt;
    if (e.doorCooldown > 0) e.doorCooldown -= dt;
    if (e.jukeTimer > 0) e.jukeTimer = Math.max(0, e.jukeTimer - dt);
    e.hoverZ = e.hover ? (0.20 + Math.sin(e.animTimer * 4.4 + e.id * 1.3) * 0.14) : 0;
    if (e.provokedTimer > 0) {
      e.provokedTimer = Math.max(0, e.provokedTimer - dt);
      if (Math.random() < dt * 8) {
        game.particles.push({
          x: e.x + (Math.random() - 0.5) * 0.3,
          y: e.y + (Math.random() - 0.5) * 0.3,
          z: (e.z || 0) + e.scale * 0.85,
          vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, vz: 0.9,
          life: 0.24, size: 2.2, abgr: packABGR(255, 68, 86), float: true,
        });
      }
    }
    // Sunfire Lantern Burning DoT (sizzling flames + bonus melt vs Frost Wraiths!)
    if (e.burnTimer > 0) {
      e.burnTimer = Math.max(0, e.burnTimer - dt);
      e.burnTick = (e.burnTick || 0.5) - dt;
      if (Math.random() < dt * 16) {
        game.particles.push({
          x: e.x + (Math.random() - 0.5) * 0.34,
          y: e.y + (Math.random() - 0.5) * 0.34,
          z: (e.z || 0) + 0.25 + Math.random() * (e.scale * 0.65),
          vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, vz: 1.2 + Math.random() * 0.7,
          life: 0.24, size: 2.6, abgr: Math.random() > 0.35 ? packABGR(255, 138, 32) : packABGR(255, 224, 96), float: true,
        });
      }
      if (e.burnTick <= 0) {
        e.burnTick = 0.52;
        game.damageEnemy(e, 7, 0, 0, { fire: true, armorPierce: true, isBurnTick: true, kbMult: 0.05 });
        if (!e.alive) continue;
      }
    }
    // Skip AI walk while flying backward from Silver Repulsion Bell shockwave!
    if (e.kbTimer > 0) continue;

    // Werewolf Blood Frenzy at 60% HP!
    if (e.mode === 'werewolf' && !e.frenzied && e.hp <= e.maxHp * 0.6) {
      e.frenzied = true;
      e.speed *= 1.3;
      e.attackCooldown *= 0.78;
      audio.playEnemyAlert('werewolf');
      game.addShake(4.0);
      game.spawnParticles(e.x, e.y, 0.55, 14, packABGR(255, 45, 65));
      game.addMessage('WEREWOLF BRUTE ENTERS BLOOD FRENZY!', 2.4, '#ff6675');
    }

    // Episode Boss Phase 2 Transitions at 55% HP!
    if (e.isBoss && e.bossPhase === 1 && e.hp <= e.maxHp * 0.55) {
      e.bossPhase = 2;
      e.speed *= 1.28;
      e.attackCooldown *= 0.76;
      game.addShake(9.5);
      game.lightning = 0.85;
      if (e.mode === 'boss_witch') {
        e.spriteKey = 'boss_witch2';
        game.addMessage('THE CANDY WITCH IGNITES THE OVEN! "GRAND MATRON UNLEASHED!"', 4.6, '#58f084');
        audio.playEnemyAlert('boss_witch');
        game.spawnParticles(e.x, e.y, 0.7, 28, packABGR(85, 245, 115));
      } else if (e.mode === 'boss_queen') {
        e.spriteKey = 'boss_queen2';
        game.addMessage('THE SNOW QUEEN SHATTERS HER THRONE! "ETERNAL BLIZZARD UNLEASHED!"', 4.6, '#9ceeff');
        audio.playEnemyAlert('wraith');
        game.spawnParticles(e.x, e.y, 0.75, 30, packABGR(140, 238, 255));
      } else if (e.mode === 'boss_giant') {
        e.spriteKey = 'boss_giant2';
        game.addMessage('THE SKY GIANT SUMMONS THE TEMPEST! "THUNDER COLOSSUS UNLEASHED!"', 4.6, '#ffe278');
        audio.playCrusherThud();
        game.spawnParticles(e.x, e.y, 0.85, 32, packABGR(255, 228, 118));
      } else if (e.mode === 'boss_king') {
        e.spriteKey = 'boss_king2';
        game.addMessage('THE ASHEN KING RENDS HIS OBSIDIAN PLATE! "LORD OF CINDERS UNLEASHED!"', 4.8, '#ff5238');
        audio.playExplosion();
        game.spawnParticles(e.x, e.y, 0.8, 36, packABGR(255, 92, 34));
      } else {
        e.spriteKey = 'boss_true';
        game.addMessage('BIG BAD WOLF RIPS OFF GRANDMA\'S DISGUISE! "THE BETTER TO EAT YOU WITH!"', 4.6, '#ff4d5c');
        audio.playEnemyAlert('boss');
        game.spawnParticles(e.x, e.y, 0.6, 26, packABGR(255, 85, 95));
      }
      if (game.voices) game.voices.say('boss_phase2', { force: true });
    }

    // Clear dead infighting target so monster returns focus to Red
    if (e.targetEnemy && !e.targetEnemy.alive) e.targetEnemy = null;
    const tgt = e.targetEnemy || player;
    const tgtIsPlayer = tgt === player;

    const dx = tgt.x - e.x;
    const dy = tgt.y - e.y;
    const dist = Math.hypot(dx, dy);
    const canSee = dist < 13.5 && hasLineOfSight(level, e.x, e.y, tgt.x, tgt.y);

    if (!e.alerted) {
      if (tgtIsPlayer && canSee && dist < 12.0) {
        // Wolf3D / DOOM Vision Cone + Stealth Awareness!
        // Enemies see within a 145° front cone, OR hear footsteps close behind unless Red is crouching!
        const angToPlayer = Math.atan2(dy, dx);
        let aDiff = angToPlayer - (e.angle || 0);
        while (aDiff > Math.PI) aDiff -= Math.PI * 2;
        while (aDiff < -Math.PI) aDiff += Math.PI * 2;
        const hearDist = (player.crouch > 0.4) ? 1.1 : 2.6;
        if (Math.abs(aDiff) < 1.28 || dist < hearDist || e.isBoss) {
          e.alerted = true;
          e.state = 'chase';
          e.angle = angToPlayer;
          e.lastSeenX = player.x;
          e.lastSeenY = player.y;
          alertNearbyAllies(game, e, player.x, player.y, e.alertRadius || 5.8);
          audio.withSpatial(e.x, e.y, player, () => audio.playEnemyAlert(e.type));
          if (e.isBoss) {
            audio.setMusicMode('boss');
            if (e.mode === 'boss_witch') {
              game.addMessage('"STEP INTO THE OVEN, LITTLE RED..." — THE CANDY WITCH AWAKENS!', 4.2, '#62f28c');
            } else if (e.mode === 'boss_queen') {
              game.addMessage('"YOUR CRIMSON CLOAK WILL FREEZE SOLID..." — THE SNOW QUEEN AWAKENS!', 4.2, '#9ceeff');
            } else if (e.mode === 'boss_giant') {
              game.addMessage('"FEE FI FO FUM — LITTLE PEST!" — THE SKY GIANT AWAKENS!', 4.2, '#ffe278');
            } else if (e.mode === 'boss_king') {
              game.addMessage('"ALL FAIRY TALES END IN ASH!" — THE ASHEN KING AWAKENS!', 4.4, '#ff6842');
            } else {
              game.addMessage('"MY, WHAT BIG TEETH I HAVE..." — THE BIG BAD WOLF AWAKENS!', 4.2, '#ffbf47');
            }
            if (game.voices) game.voices.say('boss_start', { force: true });
          }
          continue;
        }
      }
      // Subtle Wolfenstein 3D corridor patrol while unaware!
      if (e.patrol) {
        e.patrolTimer -= dt;
        const pSpd = e.speed * 0.38 * dt;
        const px = e.x + Math.cos(e.angle) * pSpd;
        const py = e.y + Math.sin(e.angle) * pSpd;
        const fcNext = level.floorGrid?.[Math.floor(py)]?.[Math.floor(px)] || 0;
        const safeFloor = e.hover || (fcNext !== 4 && fcNext !== 5);
        if (safeFloor && isPointWalkable(game, px, py, e.radius, e.id, e.hover ? null : e.z, 0.28) && e.patrolTimer > 0) {
          e.x = px;
          e.y = py;
        } else {
          e.angle = (e.angle + Math.PI) % (Math.PI * 2);
          e.patrolTimer = 2.0 + Math.random() * 2.2;
        }
      }
      continue;
    }

    // Track last-known target location for DOOM corner pursuit!
    if (canSee) {
      e.lastSeenX = tgt.x;
      e.lastSeenY = tgt.y;
      e.angle = Math.atan2(dy, dx);
    }

    if (e.state === 'hurt') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) e.state = 'chase';
      continue;
    }

    // ACTIVE MID-AIR POUNCE LUNGE (Bramble Wolf & Boss Charge!)
    if (e.state === 'pounce') {
      e.stateTimer -= dt;
      const nx = e.x + e.pounceVx * dt;
      const ny = e.y + e.pounceVy * dt;
      if (isPointWalkable(game, nx, e.y, e.radius, e.id)) e.x = nx;
      if (isPointWalkable(game, e.x, ny, e.radius, e.id)) e.y = ny;

      const curDist = Math.hypot(tgt.x - e.x, tgt.y - e.y);
      if (!e.pounceHit && curDist < e.radius + (tgtIsPlayer ? 0.68 : tgt.radius + 0.35) && Math.abs((tgt.z || 0) - e.z) < 0.72) {
        e.pounceHit = true;
        if (tgtIsPlayer) {
          game.damagePlayer(e.damage, e.x, e.y, e.name);
        } else {
          game.damageEnemy(tgt, e.damage, e.pounceVx, e.pounceVy, { infighter: e });
        }
        audio.playMeleeHit();
      }
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.cooldown = e.attackCooldown * (0.85 + Math.random() * 0.3);
      }
      continue;
    }

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      // Crisp visual attack-telegraph sparks so players can time dashes & Counter-Shots!
      if (Math.random() < dt * 14) {
        const tCol = e.type === 'reaper' ? packABGR(95, 255, 115)
          : e.type === 'huntsman' ? packABGR(255, 224, 110)
          : packABGR(255, 72, 72);
        game.particles.push({
          x: e.x + (Math.random() - 0.5) * 0.25,
          y: e.y + (Math.random() - 0.5) * 0.25,
          z: (e.z || 0) + e.scale * 0.58 + (Math.random() - 0.5) * 0.14,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          vz: 0.45 + Math.random() * 0.5,
          life: 0.16,
          size: 2.2,
          abgr: tCol,
          float: true,
        });
      }
      if (e.stateTimer <= 0) {
        const enteredPounce = performEnemyAttack(game, e, tgt, tgtIsPlayer, dx, dy, dist, canSee);
        if (!enteredPounce) {
          e.state = 'attack';
          e.stateTimer = 0.22;
          e.cooldown = e.attackCooldown * (0.85 + Math.random() * 0.3);
        }
      }
      continue;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) e.state = 'chase';
      continue;
    }

    // Attack Trigger
    if (e.cooldown <= 0 && canSee && dist <= e.attackRange) {
      e.state = 'windup';
      e.stateTimer = e.windupTime;
      if (e.mode === 'pounce') audio.withSpatial(e.x, e.y, player, () => audio.playEnemyAlert('wolf'));
      continue;
    }

    // Tactical Movement, Last-Known-Position Corner Pursuit & DOOM Unlocked Door Opening!
    e.strafeTimer -= dt;
    if (e.strafeTimer <= 0) {
      e.strafeTimer = 0.85 + Math.random() * 1.25;
      e.strafeDir = -e.strafeDir;
    }

    const navX = canSee ? tgt.x : (e.lastSeenX ?? tgt.x);
    const navY = canSee ? tgt.y : (e.lastSeenY ?? tgt.y);
    const ndx = navX - e.x;
    const ndy = navY - e.y;
    const navDist = Math.hypot(ndx, ndy);
    const invD = 1 / Math.max(0.01, navDist);
    let moveX = ndx * invD;
    let moveY = ndy * invD;
    const perpX = -ndy * invD;
    const perpY = ndx * invD;

    if (canSee) {
      if (e.mode === 'pounce') {
        // Aggressive serpentine pack-zigzag closing in — breaks lazy horizontal headshots!
        const zig = Math.sin(e.animTimer * 5.6 + e.id * 1.7) * (dist > 2.2 ? 0.92 : 0.35);
        const flank = dist > 2.2 ? (e.flankBias * 0.75 + zig) : 0.25 * e.strafeDir;
        moveX += perpX * flank;
        moveY += perpY * flank;
      } else if (e.mode === 'tracer_spread') {
        const push = dist < 3.6 ? -0.58 : dist > 7.2 ? 0.72 : 0.12;
        const jukeBoost = e.jukeTimer > 0 ? 1.55 : 0.95;
        moveX = moveX * push + perpX * jukeBoost * (e.jukeTimer > 0 ? e.jukeDir : e.strafeDir);
        moveY = moveY * push + perpY * jukeBoost * (e.jukeTimer > 0 ? e.jukeDir : e.strafeDir);
      } else if (e.mode === 'projectile' || e.mode === 'reaper' || e.mode === 'witch' || e.mode === 'wraith' || e.mode === 'boss_queen') {
        const push = dist < 3.4 ? -0.45 : dist > 7.8 ? 0.65 : 0.28;
        const jukeBoost = e.jukeTimer > 0 ? 1.65 : 1.05;
        moveX = moveX * push + perpX * jukeBoost * (e.jukeTimer > 0 ? e.jukeDir : e.strafeDir);
        moveY = moveY * push + perpY * jukeBoost * (e.jukeTimer > 0 ? e.jukeDir : e.strafeDir);
        if ((e.mode === 'witch' || e.mode === 'boss_witch' || e.mode === 'boss_queen') && e.blinkCooldown <= 0 && dist < 10.5) {
          for (const sgn of [e.strafeDir, -e.strafeDir]) {
            const bx = e.x + perpX * sgn * 2.25;
            const by = e.y + perpY * sgn * 2.25;
            if (isPointWalkable(game, bx, by, e.radius, e.id, e.z, 0.34) && Math.hypot(bx - player.x, by - player.y) > 1.8) {
              game.spawnParticles(e.x, e.y, (e.z || 0) + 0.55, 10, e.mode === 'boss_queen' ? packABGR(125, 238, 255) : packABGR(140, 52, 225));
              e.x = bx;
              e.y = by;
              game.spawnParticles(e.x, e.y, (e.z || 0) + 0.55, 10, e.mode === 'boss_queen' ? packABGR(220, 252, 255) : packABGR(72, 245, 118));
              e.blinkCooldown = e.isBoss ? 2.5 : 3.6;
              break;
            }
          }
        }
      } else if (e.mode === 'knight') {
        // Disciplined advancing shield-wall marching aggressively with slight flanking angle
        moveX = moveX * 0.92 + perpX * 0.38 * e.strafeDir;
        moveY = moveY * 0.92 + perpY * 0.38 * e.strafeDir;
      } else if (dist > 2.0) {
        moveX += perpX * 0.42 * e.strafeDir;
        moveY += perpY * 0.42 * e.strafeDir;
      }
    }

    // Tactical Barrel Avoidance: smart alerted monsters steer clear of live explosive barrels unless Provoked!
    if ((e.provokedTimer || 0) <= 0 && game.barrels && game.barrels.length > 0) {
      for (const b of game.barrels) {
        if (!b.alive) continue;
        const bdx = e.x - b.x;
        const bdy = e.y - b.y;
        const bd = Math.hypot(bdx, bdy);
        if (bd > 0.05 && bd < 2.55) {
          const repel = (2.55 - bd) / 2.55;
          moveX += (bdx / bd) * repel * 1.45;
          moveY += (bdy / bd) * repel * 1.45;
        }
      }
    }

    const len = Math.hypot(moveX, moveY) || 1;
    const vxNorm = moveX / len;
    const vyNorm = moveY / len;
    const jukeSpd = e.jukeTimer > 0 ? 1.28 : 1.0;
    const step = e.speed * jukeSpd * ((e.provokedTimer || 0) > 0 ? 1.22 : 1.0) * dt;
    const nx = e.x + vxNorm * step;
    const ny = e.y + vyNorm * step;

    // Classic DOOM Monster Door Opening: alerted non-boss monsters open closed UNLOCKED wooden doors in their path!
    if (!e.isBoss && e.doorCooldown <= 0) {
      const checkX = Math.floor(e.x + vxNorm * (e.radius + 0.55));
      const checkY = Math.floor(e.y + vyNorm * (e.radius + 0.55));
      if (checkY >= 0 && checkX >= 0 && checkY < level.h && checkX < level.w && level.grid[checkY][checkX] === 10) {
        const door = level.doors.get(`${checkX},${checkY}`);
        if (door && !door.lock && door.state === 'closed' && typeof game._openDoorPair === 'function') {
          game._openDoorPair(door, false);
          e.doorCooldown = 2.4;
        }
      }
    }

    let moved = false;
    if (Math.hypot(nx - player.x, e.y - player.y) > e.radius + 0.34 &&
        isPointWalkable(game, nx, e.y, e.radius, e.id, e.hover ? null : e.z, 0.38)) {
      e.x = nx;
      moved = true;
    }
    if (Math.hypot(e.x - player.x, ny - player.y) > e.radius + 0.34 &&
        isPointWalkable(game, e.x, ny, e.radius, e.id, e.hover ? null : e.z, 0.38)) {
      e.y = ny;
      moved = true;
    }

    // Smart corner detour slide when blocked by a pillar/doorframe while pursuing!
    if (!moved) {
      const baseAng = Math.atan2(vyNorm, vxNorm);
      for (const turn of [0.85 * e.strafeDir, -0.85 * e.strafeDir, 1.45 * e.strafeDir]) {
        const dxAlt = Math.cos(baseAng + turn) * step;
        const dyAlt = Math.sin(baseAng + turn) * step;
        if (Math.hypot(e.x + dxAlt - player.x, e.y + dyAlt - player.y) > e.radius + 0.34 &&
            isPointWalkable(game, e.x + dxAlt, e.y + dyAlt, e.radius, e.id, e.hover ? null : e.z, 0.38)) {
          e.x += dxAlt;
          e.y += dyAlt;
          break;
        }
      }
    }
  }
}

function getLeadAngle(e, tgt, projSpeed, baseAngle, dist, leadOverride = null) {
  const lead = leadOverride !== null ? leadOverride : (e.leadFactor || 0);
  if (lead <= 0 || (!tgt.vx && !tgt.vy)) return baseAngle;
  const flightT = Math.min(0.68, dist / Math.max(4.5, projSpeed));
  const predX = tgt.x + (tgt.vx || 0) * flightT * lead;
  const predY = tgt.y + (tgt.vy || 0) * flightT * lead;
  const a = Math.atan2(predY - e.y, predX - e.x);
  return Number.isFinite(a) ? a : baseAngle;
}

function spawnEnemyProj(game, e, tgt, angle, speed, type, extra = {}) {
  const dist = Math.max(0.5, Math.hypot(tgt.x - e.x, tgt.y - e.y));
  const startZ = (e.z || 0) + (e.hover ? (0.58 + (e.hoverZ || 0)) : e.scale * 0.52);
  const targetZ = tgt.eyeZ !== undefined ? (tgt.eyeZ - 0.1) : ((tgt.z || 0) + (tgt.scale || 1) * 0.5);
  const vz = ((targetZ - startZ) / dist) * speed;
  game.projectiles.push({
    fromPlayer: false,
    ownerId: e.id,
    ownerType: e.type,
    owner: e,
    type,
    x: e.x + Math.cos(angle) * 0.45,
    y: e.y + Math.sin(angle) * 0.45,
    z: startZ,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    vz,
    damage: e.damage,
    sourceName: e.name,
    life: 3.4,
    ...extra,
  });
}

function performEnemyAttack(game, e, tgt, tgtIsPlayer, dx, dy, dist, canSee) {
  const { audio } = game;
  const rawAngle = Math.atan2(dy, dx);
  const angle = getLeadAngle(e, tgt, e.projSpeed || 9.0, rawAngle, dist);
  e.attackCount = (e.attackCount || 0) + 1;
  const hitTarget = (dmg) => {
    if (tgtIsPlayer) game.damagePlayer(dmg, e.x, e.y, e.name);
    else game.damageEnemy(tgt, dmg, dx, dy, { infighter: e });
  };

  if (e.mode === 'pounce') {
    if (dist <= e.meleeRange && Math.abs((tgt.z || 0) - e.z) < 0.72) {
      hitTarget(e.damage);
      audio.playMeleeHit();
      return false;
    }
    const pounceAngle = getLeadAngle(e, tgt, 8.8, rawAngle, dist, 0.35);
    const leapSpeed = e.type === 'stalker' ? 9.2 : 8.5;
    e.state = 'pounce';
    e.stateTimer = 0.36;
    e.pounceVx = Math.cos(pounceAngle) * leapSpeed;
    e.pounceVy = Math.sin(pounceAngle) * leapSpeed;
    e.vz = 2.75; // Fast predatory 3D lunge!
    e.pounceHit = false;
    return true;
  }

  if (e.mode === 'tracer_spread') {
    audio.withSpatial(e.x, e.y, game.player, () => audio.playWeapon('flintlock'));
    if (canSee) {
      const leadAng = getLeadAngle(e, tgt, 15.4, rawAngle, dist);
      for (const off of [-0.105, -0.032, 0.032, 0.105]) {
        const a = leadAng + off + (Math.random() - 0.5) * 0.025;
        spawnEnemyProj(game, e, tgt, a, 15.4, 'tracer', { life: 1.7 });
      }
      // Immediately burst-strafe after firing so Red can't stand still trading headshots!
      e.jukeDir = Math.random() > 0.5 ? 1 : -1;
      e.jukeTimer = 0.52;
    }
    return false;
  }

  if (e.mode === 'reaper') {
    if (dist <= e.meleeRange + 0.25 && Math.abs((tgt.z || 0) - e.z) < 0.75) {
      hitTarget(e.damage + 6);
      audio.withSpatial(e.x, e.y, game.player, () => audio.playMeleeHit());
      return false;
    }
    audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('hex'));
    for (const off of [-0.28, 0.28]) {
      spawnEnemyProj(game, e, tgt, angle + off, e.projSpeed, 'wisp', { homing: true, speed: e.projSpeed, life: 4.0 });
    }
    e.jukeDir = -e.strafeDir;
    e.jukeTimer = 0.55;
    return false;
  }

  if (e.mode === 'werewolf') {
    if (dist <= e.meleeRange + 0.35 && Math.abs((tgt.z || 0) - e.z) < 0.8) {
      hitTarget(e.damage);
      audio.withSpatial(e.x, e.y, game.player, () => audio.playMeleeHit());
      return false;
    }
    // Frenzied Werewolf alternates bone fans with a violent bull-rush pounce!
    if (e.frenzied && e.attackCount % 2 === 0 && dist < 5.8) {
      audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyAlert('werewolf'));
      e.state = 'pounce';
      e.stateTimer = 0.42;
      e.pounceVx = Math.cos(angle) * 8.4;
      e.pounceVy = Math.sin(angle) * 8.4;
      e.vz = 2.6;
      e.pounceHit = false;
      return true;
    }
    const count = e.frenzied ? 3 : 2;
    const half = (count - 1) / 2;
    audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('bone'));
    for (let i = 0; i < count; i++) {
      spawnEnemyProj(game, e, tgt, angle + (i - half) * 0.14, e.projSpeed, 'bone');
    }
    return false;
  }

  if (e.mode === 'witch') {
    audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('hex'));
    for (const off of [-0.16, 0.16]) {
      spawnEnemyProj(game, e, tgt, angle + off, e.projSpeed, 'hex', { split: true });
    }
    return false;
  }

  if (e.mode === 'golem') {
    if (dist <= e.meleeRange + 0.45 && Math.abs((tgt.z || 0) - e.z) < 0.9) {
      hitTarget(e.damage + 6);
      audio.withSpatial(e.x, e.y, game.player, () => audio.playCrusherThud());
      game.addShake(6.5);
      return false;
    }
    // Signature Seismic Ground-Slam at mid-close range (< 4.8m): shakes the room & hurls triple magma rollers!
    if (dist < 4.8) {
      audio.withSpatial(e.x, e.y, game.player, () => audio.playCrusherThud());
      game.addShake(6.0);
      game.spawnParticles(e.x, e.y, (e.z || 0) + 0.15, 18, packABGR(255, 145, 42));
      for (const off of [-0.24, 0, 0.24]) {
        spawnEnemyProj(game, e, tgt, angle + off, 7.6, 'fireball', { splashRadius: 1.5, life: 1.65 });
      }
      return false;
    }
    audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('fire'));
    spawnEnemyProj(game, e, tgt, angle, e.projSpeed, 'fireball', { splashRadius: 1.75 });
    return false;
  }

  if (e.mode === 'wraith') {
    // Signature Cryo-Chill 3-Shard Converging Fan: punishes lazy strafing & forces Dash/cover!
    audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('frost'));
    for (const off of [-0.11, 0, 0.11]) {
      spawnEnemyProj(game, e, tgt, angle + off, e.projSpeed * 1.06, 'frost', { chills: true });
    }
    e.jukeDir = -e.strafeDir;
    e.jukeTimer = 0.46;
    return false;
  }

  if (e.mode === 'knight') {
    if (dist <= e.meleeRange + 0.42 && Math.abs((tgt.z || 0) - e.z) < 0.85) {
      hitTarget(e.damage + 6);
      audio.withSpatial(e.x, e.y, game.player, () => audio.playMeleeHit());
      return false;
    }
    // Aggressive shield-charge lunge at close quarters!
    if (dist < 3.4 && e.attackCount % 2 === 0) {
      audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyAlert('knight'));
      e.state = 'pounce';
      e.stateTimer = 0.34;
      e.pounceVx = Math.cos(rawAngle) * 7.6;
      e.pounceVy = Math.sin(rawAngle) * 7.6;
      e.vz = 1.6;
      e.pounceHit = false;
      return true;
    }
    audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('fire'));
    for (const off of [-0.18, -0.06, 0.06, 0.18]) {
      spawnEnemyProj(game, e, tgt, angle + off, e.projSpeed, 'cinder');
    }
    return false;
  }

  if (e.mode === 'boss_witch') {
    if (dist <= e.meleeRange + 0.4 && Math.abs((tgt.z || 0) - e.z) < 0.9) {
      hitTarget(e.damage + 6);
      audio.playMeleeHit();
      game.addShake(7.5);
      return false;
    }
    e.bossPattern = (e.bossPattern + 1) % 3;
    if (!e.summonedWolf && e.hp < e.maxHp * 0.78) {
      e.summonedWolf = true;
      const sx = e.x + Math.cos(angle + 1.3) * 1.25;
      const sy = e.y + Math.sin(angle + 1.3) * 1.25;
      if (isPointWalkable(game, sx, sy, 0.34, e.id)) {
        const helper = createEnemyInstance({ id: Date.now(), type: e.bossPhase === 2 ? 'stalker' : 'witch', x: sx, y: sy }, { enemyHp: 0.85, enemyDamage: 0.9, enemySpeed: 1.0 }, game.level);
        helper.alerted = true;
        helper.state = 'chase';
        game.enemies.push(helper);
        audio.playEnemyAlert('witch');
        game.addMessage('THE CANDY WITCH SUMMONS HER COVEN!', 2.8, '#62f28c');
      }
    }
    if (e.bossPhase === 2 && e.bossPattern === 2) {
      audio.playExplosion();
      game.addShake(6.5);
      const orbs = 12;
      for (let i = 0; i < orbs; i++) {
        spawnEnemyProj(game, e, tgt, (i / orbs) * Math.PI * 2 + angle, e.projSpeed * 0.82, i % 2 === 0 ? 'hex' : 'cinder');
      }
      return false;
    }
    if (e.bossPattern === 1) {
      audio.playWeapon('lantern');
      for (const off of [-0.32, 0, 0.32]) {
        spawnEnemyProj(game, e, tgt, angle + off, e.projSpeed * 0.78, 'hex', { homing: true, speed: e.projSpeed * 0.78, life: 4.0 });
      }
      return false;
    }
    const count = e.bossPhase === 2 ? 5 : 3;
    const half = (count - 1) / 2;
    audio.playWeapon('lantern');
    for (let i = 0; i < count; i++) {
      spawnEnemyProj(game, e, tgt, angle + (i - half) * 0.17, e.projSpeed, i % 2 === 0 ? 'hex' : 'fireball', { split: e.bossPhase === 2 && i === Math.floor(count / 2) });
    }
    return false;
  }

  if (e.mode === 'boss_queen') {
    if (dist <= e.meleeRange + 0.35 && Math.abs((tgt.z || 0) - e.z) < 0.9) {
      hitTarget(e.damage + 5);
      audio.playMeleeHit();
      return false;
    }
    e.bossPattern = (e.bossPattern + 1) % 3;
    if (!e.summonedWolf && e.hp < e.maxHp * 0.76) {
      e.summonedWolf = true;
      const sx = e.x + Math.cos(angle + 1.35) * 1.25;
      const sy = e.y + Math.sin(angle + 1.35) * 1.25;
      if (isPointWalkable(game, sx, sy, 0.34, e.id)) {
        const helper = createEnemyInstance({ id: Date.now(), type: 'wraith', x: sx, y: sy }, { enemyHp: 0.9, enemyDamage: 0.95, enemySpeed: 1.05 }, game.level);
        helper.alerted = true;
        helper.state = 'chase';
        game.enemies.push(helper);
        audio.playEnemyCast('frost');
        game.addMessage('THE SNOW QUEEN CONJURES A FROST WRAITH!', 2.8, '#9ceeff');
      }
    }
    if (e.bossPhase === 2 && e.bossPattern === 2) {
      audio.playEnemyCast('frost');
      game.addShake(6.0);
      const shards = 12;
      for (let i = 0; i < shards; i++) {
        spawnEnemyProj(game, e, tgt, (i / shards) * Math.PI * 2 + angle, e.projSpeed * 0.86, 'frost', { chills: true });
      }
      return false;
    }
    if (e.bossPattern === 1) {
      audio.playEnemyCast('frost');
      for (const off of [-0.28, 0, 0.28]) {
        spawnEnemyProj(game, e, tgt, angle + off, e.projSpeed * 0.76, 'frost', { homing: true, speed: e.projSpeed * 0.76, chills: true, life: 3.8 });
      }
      return false;
    }
    const count = e.bossPhase === 2 ? 5 : 3;
    const half = (count - 1) / 2;
    audio.playEnemyCast('frost');
    for (let i = 0; i < count; i++) {
      spawnEnemyProj(game, e, tgt, angle + (i - half) * 0.13, e.projSpeed * 1.08, 'frost', { chills: true });
    }
    return false;
  }

  if (e.mode === 'boss_giant') {
    if (dist <= e.meleeRange + 0.5 && Math.abs((tgt.z || 0) - e.z) < 1.0) {
      hitTarget(e.damage + 8);
      audio.playCrusherThud();
      game.addShake(9.0);
      return false;
    }
    e.bossPattern = (e.bossPattern + 1) % 3;
    if (!e.summonedWolf && e.hp < e.maxHp * 0.75) {
      e.summonedWolf = true;
      const sx = e.x + Math.cos(angle + 1.25) * 1.4;
      const sy = e.y + Math.sin(angle + 1.25) * 1.4;
      if (isPointWalkable(game, sx, sy, 0.4, e.id)) {
        const guard = createEnemyInstance({ id: Date.now(), type: 'knight', x: sx, y: sy }, { enemyHp: 0.9, enemyDamage: 0.95, enemySpeed: 1.0 }, game.level);
        guard.alerted = true;
        guard.state = 'chase';
        game.enemies.push(guard);
        audio.playCrusherThud();
        game.addMessage('THE SKY GIANT CALLS HIS CLOUD GUARD!', 2.8, '#ffe278');
      }
    }
    if (e.bossPattern === 2) {
      audio.playCrusherThud();
      game.addShake(8.0);
      const count = e.bossPhase === 2 ? 12 : 8;
      for (let i = 0; i < count; i++) {
        spawnEnemyProj(game, e, tgt, (i / count) * Math.PI * 2 + angle, e.projSpeed * 0.85, i % 2 === 0 ? 'fireball' : 'cinder', { splashRadius: 1.4 });
      }
      return false;
    }
    if (e.bossPhase === 2 && e.bossPattern === 1 && dist < 7.5) {
      audio.playCrusherThud();
      e.state = 'pounce';
      e.stateTimer = 0.42;
      e.pounceVx = Math.cos(angle) * 7.8;
      e.pounceVy = Math.sin(angle) * 7.8;
      e.vz = 2.6;
      e.pounceHit = false;
      return true;
    }
    const count = e.bossPhase === 2 ? 5 : 3;
    const half = (count - 1) / 2;
    audio.playEnemyCast('fire');
    for (let i = 0; i < count; i++) {
      spawnEnemyProj(game, e, tgt, angle + (i - half) * 0.16, e.projSpeed, i % 2 === 0 ? 'cinder' : 'fireball', { splashRadius: 1.5 });
    }
    return false;
  }

  if (e.mode === 'boss_king') {
    if (dist <= e.meleeRange + 0.5 && Math.abs((tgt.z || 0) - e.z) < 0.95) {
      hitTarget(e.damage + 9);
      audio.playMeleeHit();
      game.addShake(9.5);
      return false;
    }
    e.bossPattern = (e.bossPattern + 1) % 3;
    if (!e.summonedWolf && e.hp < e.maxHp * 0.72) {
      e.summonedWolf = true;
      const sx = e.x + Math.cos(angle + 1.3) * 1.35;
      const sy = e.y + Math.sin(angle + 1.3) * 1.35;
      if (isPointWalkable(game, sx, sy, 0.4, e.id)) {
        const guard = createEnemyInstance({ id: Date.now(), type: 'knight', x: sx, y: sy }, { enemyHp: 0.95, enemyDamage: 1.0, enemySpeed: 1.08 }, game.level);
        guard.alerted = true;
        guard.state = 'chase';
        game.enemies.push(guard);
        audio.playExplosion();
        game.addMessage('THE ASHEN KING RAISES AN OBSIDIAN CHAMPION!', 2.8, '#ff6842');
      }
    }
    if (e.bossPhase === 2 && e.bossPattern === 2) {
      audio.playExplosion();
      game.addShake(8.5);
      const orbs = 14;
      for (let i = 0; i < orbs; i++) {
        spawnEnemyProj(game, e, tgt, (i / orbs) * Math.PI * 2 + angle, e.projSpeed * 0.86, i % 2 === 0 ? 'cinder' : 'fireball');
      }
      return false;
    }
    if (e.bossPattern === 1 && dist < 8.0) {
      audio.playEnemyAlert('boss');
      e.state = 'pounce';
      e.stateTimer = 0.42;
      e.pounceVx = Math.cos(angle) * 8.6;
      e.pounceVy = Math.sin(angle) * 8.6;
      e.vz = 2.6;
      e.pounceHit = false;
      return true;
    }
    const count = e.bossPhase === 2 ? 7 : 5;
    const half = (count - 1) / 2;
    audio.playWeapon('lantern');
    for (let i = 0; i < count; i++) {
      spawnEnemyProj(game, e, tgt, angle + (i - half) * 0.13, e.projSpeed, i % 2 === 0 ? 'cinder' : 'fireball', { split: e.bossPhase === 2 && i === Math.floor(count / 2) });
    }
    return false;
  }

  if (e.mode === 'boss') {
    if (dist <= e.meleeRange + 0.4 && Math.abs((tgt.z || 0) - e.z) < 0.9) {
      hitTarget(e.damage + 5);
      audio.playMeleeHit();
      game.addShake(7.5);
      return false;
    }

    e.bossPattern = (e.bossPattern + 1) % 3;

    if (e.bossPhase === 1 && !e.summonedWolf && e.hp < e.maxHp * 0.82) {
      e.summonedWolf = true;
      const sx = e.x + Math.cos(angle + 1.2) * 1.1;
      const sy = e.y + Math.sin(angle + 1.2) * 1.1;
      if (isPointWalkable(game, sx, sy, 0.34, e.id)) {
        const pup = createEnemyInstance({ id: Date.now(), type: 'wolf', x: sx, y: sy }, { enemyHp: 0.9, enemyDamage: 0.9, enemySpeed: 1.0 }, game.level);
        pup.alerted = true;
        pup.state = 'chase';
        game.enemies.push(pup);
        audio.playEnemyAlert('wolf');
        game.addMessage('THE BIG BAD WOLF HOWLS FOR ITS PACK!', 2.6, '#ff9a52');
      }
    }

    if (e.bossPhase === 2 && e.bossPattern === 2) {
      audio.playExplosion();
      game.addShake(6.5);
      const orbs = 10;
      for (let i = 0; i < orbs; i++) {
        spawnEnemyProj(game, e, tgt, (i / orbs) * Math.PI * 2 + angle, e.projSpeed * 0.82, 'fireball');
      }
      return false;
    }

    if (e.bossPhase === 2 && e.bossPattern === 1 && dist < 7.0) {
      audio.playEnemyAlert('boss');
      e.state = 'pounce';
      e.stateTimer = 0.44;
      e.pounceVx = Math.cos(angle) * 6.8;
      e.pounceVy = Math.sin(angle) * 6.8;
      e.vz = 2.8;
      e.pounceHit = false;
      return true;
    }

    const count = e.bossPhase === 2 ? 5 : 3;
    const spread = e.bossPhase === 2 ? 0.15 : 0.18;
    const half = (count - 1) / 2;
    audio.playWeapon('lantern');
    for (let i = 0; i < count; i++) {
      spawnEnemyProj(game, e, tgt, angle + (i - half) * spread, e.projSpeed, i % 2 === 0 ? 'bone' : 'fireball');
    }
    return false;
  }

  // Briar Imp: agile aerial twin-ember cut at mid-close range, or fast led fireball at range!
  audio.withSpatial(e.x, e.y, game.player, () => audio.playEnemyCast('fire'));
  if (e.type === 'imp' && dist < 7.8) {
    spawnEnemyProj(game, e, tgt, angle, e.projSpeed, 'fireball');
    spawnEnemyProj(game, e, tgt, rawAngle + (e.strafeDir || 1) * 0.14, e.projSpeed * 0.92, 'fireball');
    e.jukeDir = -(e.strafeDir || 1);
    e.jukeTimer = 0.44;
  } else {
    spawnEnemyProj(game, e, tgt, angle, e.projSpeed, e.projType || 'fireball');
  }
  return false;
}

export function getEnemySprite(e, sprites) {
  const set = sprites.enemies[e.spriteKey] || sprites.enemies.wolf;
  if (!e.alive) {
    if (e.state === 'corpse') return set.corpse;
    return e.stateTimer > 0.18 ? set.death1 : set.death2;
  }
  if (e.state === 'hurt') return set.hurt;
  if (e.state === 'windup') return set.windup;
  if (e.state === 'attack' || e.state === 'pounce') return set.attack;
  return Math.floor(e.animTimer * 4.8) % 2 === 0 ? set.walk1 : set.walk2;
}

export function updateProjectiles(game, dt) {
  const { player, level, enemies, barrels, projectiles } = game;

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      if (p.flechette) {
        spawnGasCloud(game, p.x, p.y, p.z);
      } else if (p.splashRadius > 0 && p.fromPlayer) {
        game.triggerExplosion(p.x, p.y, p.splashRadius, p.damage, p.z, p.type === 'sunfire' || p.type === 'mortar_bomb', {
          noSelfDmg: !!p.noSelfDmg,
          fire: !!p.fire,
          kbMult: p.kbMult || 1.4,
        });
        if (p.bfgChain && typeof game.triggerBfgChain === 'function') game.triggerBfgChain(p.x, p.y, p.z, p.tomeBoost ? 10.2 : 7.8);
        if (p.clusterBombs > 0) spawnClusterBomblets(game, p);
      }
      projectiles.splice(i, 1);
      continue;
    }

    // Tome of Power Homing Player Solar Orb!
    if (p.homingPlayer && p.fromPlayer) {
      let bestE = null;
      let bestD = 12.0;
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bestD && hasLineOfSight(level, p.x, p.y, e.x, e.y)) {
          bestD = d;
          bestE = e;
        }
      }
      if (bestE) {
        const tgtA = Math.atan2(bestE.y - p.y, bestE.x - p.x);
        const curA = Math.atan2(p.vy, p.vx);
        let diff = tgtA - curA;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const spd = Math.hypot(p.vx, p.vy) || 9.6;
        const na = curA + Math.max(-3.6 * dt, Math.min(3.6 * dt, diff));
        p.vx = Math.cos(na) * spd;
        p.vy = Math.sin(na) * spd;
      }
    }

    // Gravity for arcing bouncing Brimstone Mortar grenades!
    if (p.gravity) {
      p.vz = (p.vz || 0) - p.gravity * dt;
    }

    // Blood Moon Grimoire (BFG) mid-flight crackling crimson lightning arcs!
    if (p.bfgChain && p.fromPlayer) {
      p.zapTimer = (p.zapTimer || 0) - dt;
      if (p.zapTimer <= 0) {
        p.zapTimer = 0.16;
        for (const e of enemies) {
          if (!e.alive) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < 5.2 && hasLineOfSight(level, p.x, p.y, e.x, e.y)) {
            game.damageEnemy(e, 24, e.x - p.x, e.y - p.y, { armorPierce: true });
            if (game.tracers) {
              game.tracers.push({
                x0: p.x, y0: p.y, z0: p.z,
                x1: e.x, y1: e.y, z1: (e.z || 0) + e.scale * 0.55,
                life: 0.14, steps: 10, abgr: packABGR(255, 68, 92),
              });
            }
          }
        }
      }
    }

    // Gently homing cursed willow-wisps from Briar Reaper!
    if (p.homing && !p.fromPlayer) {
      const toX = player.x - p.x;
      const toY = player.y - p.y;
      const targetA = Math.atan2(toY, toX);
      const curA = Math.atan2(p.vy, p.vx);
      let diff = targetA - curA;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const newA = curA + Math.max(-1.4 * dt, Math.min(1.4 * dt, diff));
      const spd = p.speed || 5.2;
      p.vx = Math.cos(newA) * spd;
      p.vy = Math.sin(newA) * spd;
      const targetZ = (player.eyeZ ?? 0.52) - 0.08;
      const dz = targetZ - (p.z ?? 0.5);
      p.vz = Math.max(-2.2, Math.min(2.2, dz * 2.4));
    }

    const nx = p.x + p.vx * dt;
    const ny = p.y + p.vy * dt;
    const nz = (p.z ?? 0.45) + (p.vz || 0) * dt;

    const mx = Math.floor(nx);
    const my = Math.floor(ny);
    let hitWall = false;
    let hitFloor = false;
    if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) {
      hitWall = true;
    } else {
      const cell = level.grid[my][mx];
      const floorZ = level.floorHGrid[my][mx];
      const ceilZ = level.ceilHGrid[my][mx];
      const hasCeil = (level.ceilGrid?.[my]?.[mx] || 0) > 0;
      if (nz < floorZ + 0.04) {
        hitFloor = true;
        hitWall = true;
      } else if (hasCeil && nz > ceilZ - 0.04) {
        hitWall = true;
      } else if (cell === 17 && nz < floorZ + 0.52) {
        // Low parapet wall blocks low projectiles — so crouching behind a low wall ACTUALLY PROTECTS YOU!
        hitWall = true;
      } else if (cell === PUSHWALL_TILE) {
        const pw = level.pushwalls?.get(`${mx},${my}`);
        if (!pw || pw.progress < 0.72) hitWall = true;
      } else if (cell !== 0 && !isSeeThroughWall(cell)) {
        if (isDoorTile(cell)) {
          const door = level.doors.get(`${mx},${my}`);
          if (!door || door.open < 0.7) hitWall = true;
        } else {
          hitWall = true;
        }
      }
    }

    // Bouncing Alchemical Mortar Bombs bank off floors and walls!
    if (hitWall && p.bounces > 0) {
      p.bounces--;
      if (hitFloor) {
        const floorZ = level.floorHGrid[Math.max(0, Math.min(level.h - 1, my))][Math.max(0, Math.min(level.w - 1, mx))];
        p.z = floorZ + 0.08;
        p.vz = Math.abs(p.vz || 2.0) * 0.56;
        p.vx *= 0.82;
        p.vy *= 0.82;
      } else {
        if (Math.floor(p.x) !== mx) p.vx = -p.vx * 0.72;
        else p.vy = -p.vy * 0.72;
      }
      game.spawnParticles(p.x, p.y, p.z, 5, packABGR(255, 175, 58));
      game.audio.withSpatial(p.x, p.y, player, () => game.audio.playLocked());
      continue;
    }

    if (hitWall) {
      // Shootable Switch triggered by player projectiles!
      if (p.fromPlayer && my >= 0 && mx >= 0 && my < level.h && mx < level.w &&
          level.grid[my][mx] === SWITCH_OFF_TILE && typeof game.activateSwitch === 'function') {
        game.activateSwitch(mx, my);
      }
      // Briar Witch's splitting hex bursts into 2 angled shards on impact!
      if (p.split && !p.fromPlayer) {
        const baseA = Math.atan2(p.vy, p.vx) + Math.PI;
        for (const off of [-0.55, 0.55]) {
          game.projectiles.push({
            fromPlayer: false, ownerId: p.ownerId, ownerType: p.ownerType, owner: p.owner,
            type: 'hex', x: p.x, y: p.y, z: p.z,
            vx: Math.cos(baseA + off) * 5.2, vy: Math.sin(baseA + off) * 5.2, vz: 0,
            damage: Math.round(p.damage * 0.7), sourceName: p.sourceName, life: 1.4,
          });
        }
      }
      if (p.flechette) {
        spawnGasCloud(game, p.x, p.y, nz);
      } else if (p.splashRadius > 0) {
        game.triggerExplosion(p.x, p.y, p.splashRadius, p.damage, nz, p.type === 'sunfire' || p.type === 'mortar_bomb', {
          noSelfDmg: !!p.noSelfDmg,
          fire: !!p.fire,
          kbMult: p.kbMult || 1.4,
        });
        if (p.bfgChain && typeof game.triggerBfgChain === 'function') game.triggerBfgChain(p.x, p.y, nz, p.tomeBoost ? 10.2 : 7.8);
        if (p.clusterBombs > 0) spawnClusterBomblets(game, p);
      } else {
        const sparkCol = p.type === 'wisp' || p.type === 'hex' ? packABGR(115, 255, 110)
          : p.type === 'frost' ? packABGR(135, 228, 255)
          : packABGR(255, 185, 95);
        game.spawnParticles(p.x, p.y, nz, 5, sparkCol);
      }
      // Stamp fiery scorch crater / bolt hole onto the wall it struck!
      if (my >= 0 && mx >= 0 && my < level.h && mx < level.w && level.grid[my][mx] > 0 && !isDoorTile(level.grid[my][mx]) && !isSeeThroughWall(level.grid[my][mx])) {
        const hitSide = Math.floor(p.x) !== mx ? 0 : 1;
        const wallU = hitSide === 0 ? (ny - Math.floor(ny)) : (nx - Math.floor(nx));
        const rad = p.splashRadius > 0 ? 0.24 : 0.08;
        game.addWallDecal(mx, my, wallU, nz, rad, packABGR(28, 18, 22), packABGR(10, 6, 8));
      }
      projectiles.splice(i, 1);
      continue;
    }

    p.x = nx;
    p.y = ny;
    p.z = nz;

    if (p.fromPlayer) {
      let hit = false;
      for (const e of enemies) {
        if (!e.alive) continue;
        if (p.hitIds && p.hitIds.has(e.id)) continue;
        const eBaseZ = (e.z || 0) + (e.hoverZ || 0);
        const hDist = Math.hypot(e.x - p.x, e.y - p.y);
        if (hDist < e.radius + 0.24 &&
            p.z >= eBaseZ - 0.12 && p.z <= eBaseZ + e.scale + 0.18) {
          if (p.flechette) {
            game.damageEnemy(e, p.damage, p.vx, p.vy, { armorPierce: true });
            spawnGasCloud(game, p.x, p.y, p.z);
            hit = true;
          } else if (p.splashRadius > 0) {
            game.triggerExplosion(p.x, p.y, p.splashRadius, p.damage, p.z, p.type === 'sunfire' || p.type === 'mortar_bomb', {
              noSelfDmg: !!p.noSelfDmg,
              fire: !!p.fire,
              kbMult: p.kbMult || 1.4,
            });
            if (p.bfgChain && typeof game.triggerBfgChain === 'function') game.triggerBfgChain(p.x, p.y, p.z, p.tomeBoost ? 10.2 : 7.8);
            if (p.clusterBombs > 0) spawnClusterBomblets(game, p);
            hit = true;
          } else {
            const headR = e.radius * (e.headRadiusMult || 0.5) + 0.08;
            const headBot = eBaseZ + e.scale * (e.headRatio || 0.74);
            const isBoltHead = p.type === 'bolt' && hDist <= headR && p.z >= headBot && p.z <= eBaseZ + e.scale * 1.06;
            game.damageEnemy(e, p.damage, p.vx, p.vy, {
              armorPierce: p.type === 'bolt' || p.type === 'axe_wave' || p.parried || p.pierceAll,
              headshot: isBoltHead,
              headshotMult: 1.45,
            });
            if (isBoltHead) {
              game.headshotHitmarker = 0.24;
              game.audio.playHeadshot();
            }
            // Tome Piercing projectiles & Piercing Crimson Crossbow Bolts skewer straight through foes!
            if (p.pierceAll || (p.type === 'bolt' && !e.alive)) {
              if (!p.hitIds) p.hitIds = new Set();
              p.hitIds.add(e.id);
              p.damage = Math.round(p.damage * 0.9);
              if (p.pierced) game.showCallout('IMPALED!', '#9ce8ff', 1.15);
              p.pierced = true;
              hit = false;
            } else {
              hit = true;
            }
          }
          game.hitmarkerTimer = 0.16;
          if (hit) break;
        }
      }
      if (!hit) {
        for (const b of barrels) {
          if (!b.alive) continue;
          const bz = getFloorHeight(level, b.x, b.y);
          if (Math.hypot(b.x - p.x, b.y - p.y) < 0.45 && p.z >= bz - 0.1 && p.z <= bz + 0.9) {
            if (p.splashRadius > 0) {
              game.triggerExplosion(p.x, p.y, p.splashRadius, p.damage, p.z, p.type === 'sunfire');
            } else {
              game.damageBarrel(b, p.damage);
            }
            game.hitmarkerTimer = 0.16;
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (const pr of level.props) {
          if ((pr.type !== 'pumpkin' && pr.type !== 'urn') || pr.broken) continue;
          const pz = getFloorHeight(level, pr.x, pr.y);
          if (Math.hypot(pr.x - p.x, pr.y - p.y) < 0.42 && p.z >= pz - 0.1 && p.z <= pz + 0.92) {
            if (pr.type === 'urn' && typeof game.smashUrn === 'function') game.smashUrn(pr);
            else game.smashPumpkin(pr);
            hit = true;
            break;
          }
        }
      }
      if (hit) projectiles.splice(i, 1);
    } else {
      const pFeet = player.z || 0;
      const pHead = (player.eyeZ || 0.54) + 0.12;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 0.42 && p.z >= pFeet - 0.1 && p.z <= pHead) {
        game.damagePlayer(p.damage, p.x, p.y, p.sourceName || 'Dark Magic');
        if (p.chills && (game.wardTimer || 0) <= 0) {
          game.chillTimer = Math.max(game.chillTimer || 0, 2.2);
          game.addMessage('FROST CHILL! DASH [SHIFT] TO SHATTER ICE!', 2.0, '#9ce8ff');
        }
        projectiles.splice(i, 1);
      } else {
        // Classic DOOM Monster Infighting + Two-Way Barrel Detonation Hazard!
        let infightHit = false;
        for (const other of enemies) {
          if (!other.alive || other.id === p.ownerId) continue;
          if (Math.hypot(other.x - p.x, other.y - p.y) < other.radius + 0.24 &&
              p.z >= (other.z || 0) - 0.1 && p.z <= (other.z || 0) + other.scale + 0.2) {
            if (other.type !== p.ownerType) {
              game.damageEnemy(other, Math.round(p.damage * 1.1), p.vx, p.vy, { infighter: p.owner });
            }
            infightHit = true;
            break;
          }
        }
        if (!infightHit) {
          for (const b of barrels) {
            if (!b.alive) continue;
            const bz = getFloorHeight(level, b.x, b.y);
            if (Math.hypot(b.x - p.x, b.y - p.y) < 0.42 && p.z >= bz - 0.1 && p.z <= bz + 0.92) {
              game.damageBarrel(b, Math.max(16, Math.round(p.damage * 1.35)));
              infightHit = true;
              break;
            }
          }
        }
        if (infightHit) projectiles.splice(i, 1);
      }
    }
  }
}

function spawnClusterBomblets(game, parent) {
  const count = parent.clusterBombs || 3;
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2 + Math.random() * 0.6;
    const spd = 4.2 + Math.random() * 1.4;
    game.projectiles.push({
      fromPlayer: true,
      type: parent.type === 'sunfire' ? 'sunfire' : 'mortar_bomb',
      x: parent.x + Math.cos(a) * 0.25,
      y: parent.y + Math.sin(a) * 0.25,
      z: (parent.z || 0.35) + 0.15,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 2.8 + Math.random() * 0.9,
      gravity: 10.5,
      bounces: 1,
      damage: 58,
      splashRadius: 2.1,
      life: 0.95,
    });
  }
}
