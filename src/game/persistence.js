// Full LocalStorage Persistence Engine for RED RIDING DOOM!
// Handles:
// 1. Player Settings (sensitivity, audio/voice modes, CRT/VGA, preferred difficulty & episode)
// 2. Persistent Saga Profile (per-chapter best rank, fastest time, par medal, 100% kills/secrets,
//    highest difficulty cleared, Arena best wave, unlocked progression & legacy migration!)
// 3. Auto-Save Campaign Checkpoint (CONTINUE CAMPAIGN right from Title Screen with exact loadout/relics!)
// 4. Mid-Level Quick-Save / Quick-Load (F5 / F9 + Pause & Game Over load!) preserving exact player
//    coordinates, live enemy states, pickups, doors, switches, pushwalls, barrels, urns & keys!

const KEYS = {
  SETTINGS: 'rrd_settings_v1',
  PROFILE: 'rrd_profile_v1',
  CAMPAIGN: 'rrd_campaign_save_v1',
  QUICKSAVE: 'rrd_quicksave_v1',
  LEGACY_RANKS: 'rrd_best_ranks',
};

const RANK_ORDER = { S: 4, A: 3, B: 2, C: 1 };
const DIFF_ORDER = { easy: 1, normal: 2, hard: 3, nightmare: 4 };

function safeGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch (_) {
    return fallback;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

function safeRemove(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (_) {
    return false;
  }
}

// ============================================================================
// 1. PERSISTED PLAYER SETTINGS
// ============================================================================
export function loadSettings() {
  const s = safeGet(KEYS.SETTINGS, {});
  return {
    mouseSens: typeof s.mouseSens === 'number' ? Math.max(0.4, Math.min(2.2, s.mouseSens)) : 1.0,
    musicEnabled: s.musicEnabled !== undefined ? !!s.musicEnabled : true,
    voiceMode: typeof s.voiceMode === 'string' ? (s.voiceMode === 'both' ? 'on' : s.voiceMode) : 'on',
    vgaDither: s.vgaDither !== undefined ? !!s.vgaDither : true,
    crtEnabled: s.crtEnabled !== undefined ? !!s.crtEnabled : true,
    showRadar: !!s.showRadar,
    difficulty: ['easy', 'normal', 'hard', 'nightmare'].includes(s.difficulty) ? s.difficulty : 'normal',
    selectedEpisode: [1, 2, 3, 4, 5].includes(s.selectedEpisode) ? s.selectedEpisode : 1,
  };
}

export function saveSettings(partial) {
  const cur = loadSettings();
  return safeSet(KEYS.SETTINGS, { ...cur, ...partial });
}

// ============================================================================
// 2. PERSISTENT SAGA PROFILE & PER-CHAPTER MEDALS (MIGRATES LEGACY rrd_best_ranks)
// ============================================================================
export function loadProfile() {
  const prof = safeGet(KEYS.PROFILE, null);
  if (prof && prof.stages) return prof;

  // Seamlessly migrate legacy rrd_best_ranks records so existing players keep their medals!
  const legacy = safeGet(KEYS.LEGACY_RANKS, {});
  const stages = {};
  let arenaBestWave = 0;
  for (const [id, rec] of Object.entries(legacy)) {
    if (id === 'ARENA') {
      arenaBestWave = Math.max(arenaBestWave, rec?.wave || 0);
    } else if (rec && rec.rank) {
      stages[id] = {
        rank: rec.rank,
        time: rec.time ?? 999,
        parBeaten: false,
        allKills: false,
        allSecrets: false,
        bestDiff: 'normal',
      };
    }
  }
  const migrated = { version: 1, stages, arenaBestWave, arenaBestScore: 0 };
  safeSet(KEYS.PROFILE, migrated);
  return migrated;
}

export function recordStageClear(stageId, { rank, timeSec, parTime, killPct, secPct, difficulty }) {
  const prof = loadProfile();
  const prev = prof.stages[stageId] || null;
  const beatPar = parTime ? timeSec <= parTime : false;
  const allKills = killPct >= 100;
  const allSecrets = secPct >= 100;

  const betterRank = !prev || (RANK_ORDER[rank] || 0) > (RANK_ORDER[prev.rank] || 0);
  const sameRankFaster = prev && rank === prev.rank && Math.round(timeSec) < (prev.time ?? 9999);
  const higherDiff = !prev || (DIFF_ORDER[difficulty] || 0) > (DIFF_ORDER[prev.bestDiff] || 0);

  prof.stages[stageId] = {
    rank: betterRank ? rank : (prev ? prev.rank : rank),
    time: (betterRank || sameRankFaster || !prev) ? Math.round(timeSec) : prev.time,
    parBeaten: (prev?.parBeaten || false) || beatPar,
    allKills: (prev?.allKills || false) || allKills,
    allSecrets: (prev?.allSecrets || false) || allSecrets,
    bestDiff: higherDiff ? difficulty : (prev?.bestDiff || difficulty),
  };

  safeSet(KEYS.PROFILE, prof);
  // Keep legacy key mirrored for any external tooling
  const legacy = safeGet(KEYS.LEGACY_RANKS, {});
  legacy[stageId] = { rank: prof.stages[stageId].rank, time: prof.stages[stageId].time };
  safeSet(KEYS.LEGACY_RANKS, legacy);
  return prof;
}

export function recordArenaProgress(wave, score = 0) {
  const prof = loadProfile();
  let changed = false;
  if (wave > (prof.arenaBestWave || 0)) {
    prof.arenaBestWave = wave;
    changed = true;
  }
  if (score > (prof.arenaBestScore || 0)) {
    prof.arenaBestScore = score;
    changed = true;
  }
  if (changed) {
    safeSet(KEYS.PROFILE, prof);
    const legacy = safeGet(KEYS.LEGACY_RANKS, {});
    legacy.ARENA = { wave: prof.arenaBestWave };
    safeSet(KEYS.LEGACY_RANKS, legacy);
  }
  return prof;
}

// ============================================================================
// 3. AUTO-SAVE CAMPAIGN CHECKPOINT (CONTINUE FROM TITLE SCREEN)
// ============================================================================
export function serializePlayerLoadout(player) {
  return {
    hp: Math.round(player.hp),
    maxHp: player.maxHp,
    armor: Math.round(player.armor),
    maxArmor: player.maxArmor,
    weapon: player.weapon,
    weapons: Array.from(player.weapons || ['hatchet', 'flintlock']),
    ammo: {
      shells: player.ammo?.shells ?? 24,
      bolts: player.ammo?.bolts ?? 0,
      embers: player.ammo?.embers ?? 0,
    },
    inventory: {
      counts: { ...(player.inventory?.counts || {}) },
      selected: player.inventory?.selected || null,
    },
    upgrades: {
      bandolier: !!player.upgrades?.bandolier,
      vitality: !!player.upgrades?.vitality,
      fury: !!player.upgrades?.fury,
    },
  };
}

export function saveCampaignCheckpoint(game, overrideMeta = null) {
  if (!game || !game.level || game.level.isArena) return false;
  const rawIdx = overrideMeta ? (overrideMeta.levelIndex ?? overrideMeta.index) : null;
  const lvlIdx = typeof rawIdx === 'number' ? rawIdx : game.levelIndex;
  const data = {
    version: 1,
    savedAt: Date.now(),
    levelIndex: lvlIdx,
    levelId: overrideMeta?.levelId || overrideMeta?.id || game.level.id,
    levelShort: overrideMeta?.levelShort || overrideMeta?.shortName || game.level.shortName || game.level.id,
    episode: overrideMeta?.episode || game.level.episode || 1,
    difficulty: game.difficulty || 'normal',
    player: serializePlayerLoadout(game.player),
    stats: {
      score: game.score || 0,
      totalKills: game.totalKills || 0,
      totalSecrets: game.totalSecrets || 0,
      totalHeadshots: game.totalHeadshots || 0,
      totalParries: game.totalParries || 0,
      totalTime: game.totalTime || 0,
      bestStreak: game.bestStreak || 0,
    },
  };
  return safeSet(KEYS.CAMPAIGN, data);
}

export function loadCampaignCheckpoint() {
  const data = safeGet(KEYS.CAMPAIGN, null);
  if (!data || typeof data.levelIndex !== 'number' || !data.player) return null;
  return data;
}

export function clearCampaignCheckpoint() {
  return safeRemove(KEYS.CAMPAIGN);
}

// ============================================================================
// 4. MID-LEVEL QUICK-SAVE / QUICK-LOAD (F5 / F9)
// ============================================================================
export function saveQuickState(game) {
  if (!game || !game.level || game.level.isArena || !game.player || game.player.hp <= 0) return false;
  const { player, level } = game;

  const doors = [];
  for (const [k, d] of level.doors.entries()) {
    doors.push({ k, open: d.open, state: d.state, timer: d.timer, lock: d.lock || null, everOpened: !!d.everOpened });
  }

  const pushwalls = [];
  if (level.pushwalls) {
    for (const [k, pw] of level.pushwalls.entries()) {
      pushwalls.push({ k, ...pw });
    }
  }

  const switches = (level.switches || []).map((s) => ({ x: s.x, y: s.y, activated: !!s.activated }));

  const enemies = game.enemies.map((e) => ({
    id: e.id,
    type: e.type,
    x: +e.x.toFixed(3),
    y: +e.y.toFixed(3),
    z: +(e.z || 0).toFixed(3),
    angle: +(e.angle || 0).toFixed(3),
    hp: e.hp,
    maxHp: e.maxHp,
    alive: !!e.alive,
    alerted: !!e.alerted,
    state: e.state,
    bossPhase: e.bossPhase || 1,
    frenzied: !!e.frenzied,
    summonedWolf: !!e.summonedWolf,
    spriteKey: e.spriteKey,
    respawnTimer: e.respawnTimer || 0,
  }));

  const pickups = game.pickups.map((p) => ({
    id: p.id,
    type: p.type,
    x: +p.x.toFixed(3),
    y: +p.y.toFixed(3),
    collected: !!p.collected,
  }));

  const barrels = game.barrels.map((b) => ({
    id: b.id,
    x: +b.x.toFixed(3),
    y: +b.y.toFixed(3),
    hp: b.hp,
    alive: !!b.alive,
  }));

  const brokenProps = [];
  for (const pr of level.props) {
    if (pr.broken) brokenProps.push(pr.id);
  }

  const explored = level.explored.map((row) => Array.from(row).join(''));

  const snapshot = {
    version: 1,
    savedAt: Date.now(),
    levelIndex: game.levelIndex,
    levelId: level.id,
    levelShort: level.shortName || level.id,
    episode: level.episode || 1,
    difficulty: game.difficulty || 'normal',
    player: {
      ...serializePlayerLoadout(player),
      x: +player.x.toFixed(3),
      y: +player.y.toFixed(3),
      z: +(player.z || 0).toFixed(3),
      angle: +(player.angle || 0).toFixed(4),
      pitch: +(player.pitch || 0).toFixed(4),
      keys: Array.from(player.keys || []),
    },
    run: {
      score: game.score || 0,
      kills: game.kills || 0,
      secretsFound: game.secretsFound || 0,
      itemsCollected: game.itemsCollected || 0,
      treasuresFound: game.treasuresFound || 0,
      headshotCount: game.headshotCount || 0,
      parryCount: game.parryCount || 0,
      levelTime: +(game.levelTime || 0).toFixed(2),
      fury: game.fury || 0,
      overdriveTimer: +(game.overdriveTimer || 0).toFixed(2),
      tomeTimer: +(game.tomeTimer || 0).toFixed(2),
      wardTimer: +(game.wardTimer || 0).toFixed(2),
      berserkTimer: +(game.berserkTimer || 0).toFixed(2),
      bossDefeated: !!game.bossDefeated,
      totalKills: game.totalKills || 0,
      totalSecrets: game.totalSecrets || 0,
      totalHeadshots: game.totalHeadshots || 0,
      totalParries: game.totalParries || 0,
      totalTime: +(game.totalTime || 0).toFixed(2),
      bestStreak: game.bestStreak || 0,
    },
    world: {
      grid: level.grid.map((r) => Array.from(r)),
      remainingSecrets: Array.from(level.secrets || []),
      ambushesTriggered: (level.ambushes || []).map((a) => !!a.triggered),
      doors,
      pushwalls,
      switches,
      enemies,
      pickups,
      barrels,
      brokenProps,
      explored,
    },
  };

  // Also refresh campaign checkpoint so Title Screen CONTINUE stays in sync!
  saveCampaignCheckpoint(game);
  return safeSet(KEYS.QUICKSAVE, snapshot);
}

export function loadQuickState() {
  const data = safeGet(KEYS.QUICKSAVE, null);
  if (!data || typeof data.levelIndex !== 'number' || !data.player || !data.world) return null;
  return data;
}

export function clearQuickState() {
  return safeRemove(KEYS.QUICKSAVE);
}
