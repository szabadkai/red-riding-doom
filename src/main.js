import { loadTextures } from './assets/textures.js?v=saga5';
import { loadSprites } from './assets/sprites.js?v=saga5';
import { packABGR } from './assets/pixelArt.js';
import { Raycaster, isDoorTile, isSeeThroughWall, SWITCH_OFF_TILE, SWITCH_ON_TILE, SWITCH_DOOR_TILE, PUSHWALL_TILE } from './engine/raycaster.js?v=saga5';
import { SoundEngine } from './engine/audio.js?v=saga5';
import { VoiceEngine } from './engine/voices.js?v=saga5';
import { parseLevel, getLevelMeta, EPISODES, LEVEL_COUNT, CAMPAIGN_COUNT, ARENA_INDEX, getFloorHeight, getCeilHeight } from './game/levels.js?v=saga5';
import { WEAPON_LIST, fireCurrentWeapon, triggerQuickMelee, renderWeaponViewmodel, getCrosshairTargetKind } from './game/weapons.js?v=saga5';
import {
  createEnemyInstance,
  updateEnemies,
  getEnemySprite,
  updateProjectiles,
  hasLineOfSight,
  isPointWalkable,
  tryEnemyEvasiveReact,
} from './game/enemies.js?v=saga5';
import {
  ARTIFACT_DEFS,
  createEmptyInventory,
  giveArtifact,
  cycleArtifact,
  useActiveArtifact,
  updateArtifactSystems,
} from './game/artifacts.js?v=saga5';
import { renderHudAndOverlays } from './game/hud.js?v=saga5';
import {
  loadSettings,
  saveSettings,
  loadProfile,
  recordStageClear,
  recordArenaProgress,
  saveCampaignCheckpoint,
  loadCampaignCheckpoint,
  saveQuickState,
  loadQuickState,
} from './game/persistence.js?v=saga5';

const DIFFICULTIES = {
  easy: {
    name: 'Storybook', enemyHp: 0.72, enemyDamage: 0.65, enemySpeed: 0.88,
    projSpeed: 0.88, fireRate: 0.86, leadMult: 0.45, painMult: 1.35,
    alertRadius: 4.8, ammoMult: 1.4, healMult: 1.25, extraAmbush: 0, respawnTime: 0,
  },
  normal: {
    name: 'Grimm Woods', enemyHp: 1.0, enemyDamage: 1.0, enemySpeed: 1.0,
    projSpeed: 1.0, fireRate: 1.0, leadMult: 1.0, painMult: 1.0,
    alertRadius: 5.8, ammoMult: 1.0, healMult: 1.0, extraAmbush: 0, respawnTime: 0,
  },
  hard: {
    name: 'Blood Moon', enemyHp: 1.32, enemyDamage: 1.38, enemySpeed: 1.16,
    projSpeed: 1.18, fireRate: 1.22, leadMult: 1.28, painMult: 0.72,
    alertRadius: 7.4, ammoMult: 0.9, healMult: 0.85, extraAmbush: 1, respawnTime: 0,
  },
  nightmare: {
    name: 'Nightmare!', enemyHp: 1.55, enemyDamage: 1.68, enemySpeed: 1.28,
    projSpeed: 1.32, fireRate: 1.42, leadMult: 1.45, painMult: 0.35,
    alertRadius: 9.0, ammoMult: 0.82, healMult: 0.75, extraAmbush: 2, respawnTime: 42,
  },
};

const MAX_AMMO = { shells: 80, bolts: 150, embers: 40 };

class RedRidingDoom {
  constructor(textures, sprites) {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.textures = textures;
    this.sprites = sprites;
    this.raycaster = new Raycaster(this.textures);
    this.audio = new SoundEngine();
    this.voices = new VoiceEngine(this.audio);
    this.tauntFuryCooldown = 0;

    this.mode = 'title';
    const savedCfg = loadSettings();
    this.difficulty = savedCfg.difficulty;
    this.selectedEpisode = savedCfg.selectedEpisode;
    const initEp = EPISODES.find((e) => e.id === this.selectedEpisode) || EPISODES[0];
    this.startStage = initEp.startIndex;
    this.hazardTimer = 0;
    this.teleCooldown = 0;
    this.teleFlash = 0;
    this.mouseSens = savedCfg.mouseSens;
    this.onSlickIce = false;
    this.levelIndex = 0;
    this.time = 0;
    this.levelTime = 0;
    this.totalTime = 0;
    this.totalKills = 0;
    this.totalSecrets = 0;
    this.totalHeadshots = 0;
    this.totalParries = 0;
    this.score = 0;
    this.treasuresFound = 0;
    this.totalTreasures = 0;
    this.tomeTimer = 0;
    this.wardTimer = 0;
    this.berserkTimer = 0;
    this.chillTimer = 0;
    this.siphonCooldown = 0;
    this._shownShieldTip = false;
    this.ambushAlarm = 0;
    this.godMode = false;
    this._cheatBuf = '';
    this._tallyTimerId = null;
    this.gasClouds = [];
    this.nextAmbientTimer = 9 + Math.random() * 7;

    this.keysDown = new Set();
    this.mouseDown = false;
    this.pointerLocked = false;
    this.crtEnabled = savedCfg.crtEnabled;
    this.vgaDither = savedCfg.vgaDither;
    this.showAutomap = false;
    this.showRadar = savedCfg.showRadar;
    this.audio.setMusicEnabled(savedCfg.musicEnabled);
    if (savedCfg.voiceMode && this.voices && typeof this.voices.setMode === 'function') {
      this.voices.setMode(savedCfg.voiceMode);
    }

    // Combat juice & atmosphere state
    this.muzzleLight = 0;
    this.painFlash = 0;
    this.pickupFlash = 0;
    this.dashFlash = 0;
    this.teleFlash = 0;
    this.hazardTimer = 0;
    this.teleCooldown = 0;
    this.hitmarkerTimer = 0;
    this.headshotHitmarker = 0;
    this.crosshairBloom = 0;
    this.crosshairTarget = null;
    this.killStreak = 0;
    this.killStreakTimer = 0;
    this.bestStreak = 0;
    this.fury = 0;
    this.overdriveTimer = 0;
    this.headshotCount = 0;
    this.parryCount = 0;
    this.hitStopTimer = 0;
    this.callout = null;
    this.weaponToast = null;
    this.lastDamageAngle = null;
    this.shakeAmt = 0;
    this.lightning = 0;
    this.lightningSeed = 17;
    this.nextLightningTimer = 9 + Math.random() * 8;
    this.stepAccum = 0;

    this.interactPrompt = '';
    this.messages = [];
    this.particles = [];
    this.tracers = [];
    this.lightShafts = [];
    this.weatherDrops = [];
    this.ambientMotes = [];
    this.decals = [];
    this.wallDecals = [];
    this.firePools = [];
    this.arenaWave = 0;
    this.arenaInterTimer = 0;

    // Classic 1993 DOOM Vertical Column Screen-Melt Wipe Buffer!
    this._meltCanvas = document.createElement('canvas');
    this._meltCanvas.width = this.canvas.width;
    this._meltCanvas.height = this.canvas.height;
    this._meltCtx = this._meltCanvas.getContext('2d');
    this.meltWipe = null;
    this.explosions = [];
    this.projectiles = [];
    this.enemies = [];
    this.pickups = [];
    this.barrels = [];
    this.level = null;
    this.player = null;
    this.levelStartSnapshot = null;
    this.bossDefeated = false;
    this.secretsFound = 0;
    this.itemsCollected = 0;
    this.totalItems = 0;
    this.kills = 0;

    this._bindUI();
    this._bindInput();
    this._applySettingsToUI();
    this._renderStageBadges();
    this._refreshSaveButtons();

    this.player = this._createFreshPlayer();
    this._loadLevel(this.startStage, false);

    this._lastTs = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _applySettingsToUI() {
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.toggle('selected', b.dataset.diff === this.difficulty));
    document.querySelectorAll('.ep-btn').forEach((b) => b.classList.toggle('selected', Number(b.dataset.ep) === this.selectedEpisode));
    const sensSlider = document.getElementById('sens-slider');
    const sensVal = document.getElementById('sens-val');
    if (sensSlider) sensSlider.value = String(this.mouseSens);
    if (sensVal) sensVal.textContent = `${this.mouseSens.toFixed(1)}x`;
    const crtEl = document.getElementById('crt-overlay');
    if (crtEl) crtEl.classList.toggle('crt-on', this.crtEnabled);
    const crtBtn = document.getElementById('btn-toggle-crt');
    if (crtBtn) crtBtn.textContent = `CRT SCANLINES: ${this.crtEnabled ? 'ON' : 'OFF'}`;
    const vgaBtn = document.getElementById('btn-toggle-vga');
    if (vgaBtn) vgaBtn.textContent = `VGA DITHERING: ${this.vgaDither ? 'ON' : 'OFF'}`;
    const musBtn = document.getElementById('btn-toggle-music');
    if (musBtn) musBtn.textContent = `MUSIC: ${this.audio.musicEnabled ? 'ON' : 'OFF'}`;
    const voiceBtn = document.getElementById('btn-toggle-voice');
    if (voiceBtn && this.voices) voiceBtn.textContent = `RED QUIPS: ${this.voices.getModeLabel()}`;
  }

  _bossNameForEpisode(ep) {
    if (ep === 2) return 'THE CANDY WITCH';
    if (ep === 3) return 'THE SNOW QUEEN';
    if (ep === 4) return 'THE SKY GIANT';
    if (ep === 5) return 'THE ASHEN KING';
    return 'THE BIG BAD WOLF';
  }

  _refreshSaveButtons() {
    const camp = loadCampaignCheckpoint();
    const qs = loadQuickState();
    const contBtn = document.getElementById('btn-continue');
    if (contBtn) {
      if (camp && camp.levelIndex >= 0 && camp.levelIndex < CAMPAIGN_COUNT) {
        const diffLbl = (DIFFICULTIES[camp.difficulty]?.name || 'Grimm Woods').toUpperCase();
        contBtn.textContent = `CONTINUE ${camp.levelId || 'GAME'} • ${diffLbl}`;
        contBtn.classList.remove('hidden');
      } else {
        contBtn.classList.add('hidden');
      }
    }
    const qLoadBtn = document.getElementById('btn-quickload');
    if (qLoadBtn) {
      qLoadBtn.disabled = !qs;
      qLoadBtn.textContent = qs ? `LOAD ${qs.levelId} (F9)` : 'NO QUICKSAVE';
      qLoadBtn.style.opacity = qs ? '1' : '0.45';
    }
    const goLoadBtn = document.getElementById('btn-gameover-load');
    if (goLoadBtn) {
      if (qs) {
        goLoadBtn.textContent = `LOAD QUICKSAVE: ${qs.levelId} (F9)`;
        goLoadBtn.classList.remove('hidden');
      } else {
        goLoadBtn.classList.add('hidden');
      }
    }
  }

  _applySavedLoadout(savedPlayer) {
    const p = this._createFreshPlayer();
    p.hp = savedPlayer.hp ?? 100;
    p.maxHp = savedPlayer.maxHp ?? 100;
    p.armor = savedPlayer.armor ?? 0;
    p.maxArmor = savedPlayer.maxArmor ?? 100;
    p.weapon = savedPlayer.weapon || 'flintlock';
    p.weapons = new Set(savedPlayer.weapons || ['hatchet', 'flintlock']);
    p.ammo = {
      shells: savedPlayer.ammo?.shells ?? 24,
      bolts: savedPlayer.ammo?.bolts ?? 0,
      embers: savedPlayer.ammo?.embers ?? 0,
    };
    p.upgrades = {
      bandolier: !!savedPlayer.upgrades?.bandolier,
      vitality: !!savedPlayer.upgrades?.vitality,
      fury: !!savedPlayer.upgrades?.fury,
    };
    p.inventory = createEmptyInventory();
    if (savedPlayer.inventory?.counts) {
      for (const [k, v] of Object.entries(savedPlayer.inventory.counts)) {
        if (k in p.inventory.counts) p.inventory.counts[k] = Math.max(0, Number(v) || 0);
      }
      p.inventory.selected = savedPlayer.inventory.selected || p.inventory.selected;
    }
    return p;
  }

  _continueCampaign() {
    const camp = loadCampaignCheckpoint();
    if (!camp) return;
    this.audio.unlock();
    this.audio.startMusic();
    this._startMeltWipe(true);
    this.difficulty = DIFFICULTIES[camp.difficulty] ? camp.difficulty : 'normal';
    this.selectedEpisode = camp.episode || 1;
    this._applySettingsToUI();
    this.player = this._applySavedLoadout(camp.player);
    this.score = camp.stats?.score || 0;
    this.totalKills = camp.stats?.totalKills || 0;
    this.totalSecrets = camp.stats?.totalSecrets || 0;
    this.totalHeadshots = camp.stats?.totalHeadshots || 0;
    this.totalParries = camp.stats?.totalParries || 0;
    this.totalTime = camp.stats?.totalTime || 0;
    this.bestStreak = camp.stats?.bestStreak || 0;
    const idx = Math.max(0, Math.min(CAMPAIGN_COUNT - 1, camp.levelIndex));
    this._loadLevel(idx, false);
    this._setMode('playing');
    this._requestPointerLock();
    this.addMessage(`RESUMED CAMPAIGN AT ${this.level.id} (${DIFFICULTIES[this.difficulty].name.toUpperCase()})`, 3.4, '#ffe275');
  }

  _quickSave() {
    if (!this.level || this.level.isArena) {
      this.addMessage('QUICKSAVE UNAVAILABLE IN HORDE ARENA', 2.2, '#ff8a96');
      return false;
    }
    if (this.player.hp <= 0) return false;
    const ok = saveQuickState(this);
    if (ok) {
      this.audio.playPickup('item');
      this.showCallout('GAME SAVED!', '#8ef5ea', 1.2);
      this.addMessage(`QUICKSAVED ${this.level.id} — PRESS [F9] ANYTIME TO LOAD`, 2.8, '#8ef5ea');
      this._refreshSaveButtons();
    }
    return ok;
  }

  _quickLoad() {
    const qs = loadQuickState();
    if (!qs) {
      this.addMessage('NO QUICKSAVE FOUND — PRESS [F5] TO SAVE FIRST', 2.4, '#ff8a96');
      return false;
    }
    this.audio.unlock();
    this.audio.startMusic();
    this._startMeltWipe(false);
    this.difficulty = DIFFICULTIES[qs.difficulty] ? qs.difficulty : 'normal';
    this.selectedEpisode = qs.episode || 1;
    this._applySettingsToUI();
    this.player = this._applySavedLoadout(qs.player);
    const idx = Math.max(0, Math.min(CAMPAIGN_COUNT - 1, qs.levelIndex));
    this._loadLevel(idx, false, true);

    // Restore exact player position, orientation, keys & timers
    this.player.x = qs.player.x;
    this.player.y = qs.player.y;
    this.player.z = qs.player.z ?? getFloorHeight(this.level, qs.player.x, qs.player.y);
    this.player.eyeZ = this.player.z + 0.56;
    this.player.angle = qs.player.angle ?? this.level.startAngle;
    this.player.pitch = qs.player.pitch ?? 0;
    this.player.keys = new Set(qs.player.keys || []);

    // Restore live run stats & buffs
    const r = qs.run || {};
    this.score = r.score || 0;
    this.kills = r.kills || 0;
    this.secretsFound = r.secretsFound || 0;
    this.itemsCollected = r.itemsCollected || 0;
    this.treasuresFound = r.treasuresFound || 0;
    this.headshotCount = r.headshotCount || 0;
    this.parryCount = r.parryCount || 0;
    this.levelTime = r.levelTime || 0;
    this.fury = r.fury || 0;
    this.overdriveTimer = r.overdriveTimer || 0;
    this.tomeTimer = r.tomeTimer || 0;
    this.wardTimer = r.wardTimer || 0;
    this.berserkTimer = r.berserkTimer || 0;
    this.bossDefeated = !!r.bossDefeated;
    this.totalKills = r.totalKills || 0;
    this.totalSecrets = r.totalSecrets || 0;
    this.totalHeadshots = r.totalHeadshots || 0;
    this.totalParries = r.totalParries || 0;
    this.totalTime = r.totalTime || 0;
    this.bestStreak = r.bestStreak || 0;

    // Restore exact world grid, doors, switches, pushwalls, explored fog, pickups, barrels & enemies!
    const w = qs.world;
    if (w.grid && w.grid.length === this.level.h) {
      for (let y = 0; y < this.level.h; y++) {
        for (let x = 0; x < this.level.w; x++) this.level.grid[y][x] = w.grid[y][x];
      }
    }
    this.level.secrets = new Set(w.remainingSecrets || []);
    if (w.ambushesTriggered && this.level.ambushes) {
      this.level.ambushes.forEach((a, i) => { a.triggered = !!w.ambushesTriggered[i]; });
    }
    for (const d of (w.doors || [])) {
      const target = this.level.doors.get(d.k);
      if (target) {
        target.open = d.open;
        target.state = d.state;
        target.timer = d.timer;
        target.lock = d.lock ?? null;
        target.everOpened = !!d.everOpened;
      }
    }
    this.level.pushwalls = new Map();
    for (const pw of (w.pushwalls || [])) {
      const { k, ...rest } = pw;
      this.level.pushwalls.set(k, rest);
    }
    for (const sw of (w.switches || [])) {
      const match = this.level.switches.find((s) => s.x === sw.x && s.y === sw.y);
      if (match) match.activated = !!sw.activated;
    }
    if (w.explored && w.explored.length === this.level.h) {
      for (let y = 0; y < this.level.h; y++) {
        const rowStr = w.explored[y];
        for (let x = 0; x < Math.min(this.level.w, rowStr.length); x++) {
          this.level.explored[y][x] = rowStr[x] === '1' ? 1 : 0;
        }
      }
    }
    const diff = DIFFICULTIES[this.difficulty];
    this.enemies = (w.enemies || []).map((se) => {
      const inst = createEnemyInstance({ id: se.id, type: se.type, x: se.x, y: se.y, angle: se.angle }, diff, this.level);
      inst.z = se.z ?? inst.z;
      inst.hp = se.hp;
      inst.maxHp = se.maxHp || inst.maxHp;
      inst.alive = !!se.alive;
      inst.alerted = !!se.alerted;
      inst.state = se.state || (se.alive ? 'idle' : 'corpse');
      inst.bossPhase = se.bossPhase || 1;
      inst.frenzied = !!se.frenzied;
      inst.summonedWolf = !!se.summonedWolf;
      inst.spriteKey = se.spriteKey || inst.spriteKey;
      inst.respawnTimer = se.respawnTimer || 0;
      return inst;
    });
    this.pickups = (w.pickups || []).map((p) => ({ ...p }));
    this.barrels = (w.barrels || []).map((b) => ({ ...b }));
    const brokenSet = new Set(w.brokenProps || []);
    for (const pr of this.level.props) {
      if (brokenSet.has(pr.id)) { pr.broken = true; pr.solid = false; }
    }

    this._setMode('playing');
    this._requestPointerLock();
    this.audio.playPickup('secret');
    this.showCallout('QUICKSAVE LOADED!', '#8ef5ea', 1.2);
    this.addMessage(`LOADED QUICKSAVE: ${this.level.id}`, 2.6, '#8ef5ea');
    return true;
  }

  _createFreshPlayer() {
    return {
      x: 2.5,
      y: 2.5,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      eyeZ: 0.56,
      pitch: 0,
      crouch: 0,
      landDip: 0,
      onGround: true,
      dashTimer: 0,
      dashCooldown: 0,
      dashVx: 0,
      dashVy: 0,
      dashStrafe: 0,
      angle: Math.PI / 2,
      hp: 100,
      maxHp: 100,
      armor: 0,
      maxArmor: 100,
      upgrades: { bandolier: false, vitality: false, fury: false },
      weapons: new Set(['hatchet', 'flintlock']),
      weapon: 'flintlock',
      ammo: { shells: 24, bolts: 0, embers: 0 },
      keys: new Set(),
      inventory: createEmptyInventory(),
      bobPhase: 0,
      bobMag: 0,
      bobY: 0,
      strafeSway: 0,
      turnSway: 0,
      pitchKick: 0,
      weaponCooldown: 0,
      weaponAnimTimer: 0,
      weaponAnimTotal: 0.4,
      quickMeleeTimer: 0,
      quickMeleeTotal: 0.38,
      weaponSwitchOffset: 0,
      faceExpr: 'center',
      faceTimer: 0,
    };
  }

  _getMaxAmmo() {
    const mult = this.player?.upgrades?.bandolier ? 1.5 : 1.0;
    return {
      shells: Math.round(MAX_AMMO.shells * mult),
      bolts: Math.round(MAX_AMMO.bolts * mult),
      embers: Math.round(MAX_AMMO.embers * mult),
    };
  }

  _snapshotPlayer() {
    return {
      hp: Math.max(60, this.player.hp),
      maxHp: this.player.maxHp,
      armor: this.player.armor,
      maxArmor: this.player.maxArmor,
      upgrades: { ...(this.player.upgrades || { bandolier: false, vitality: false, fury: false }) },
      weapons: new Set(this.player.weapons),
      weapon: this.player.weapon,
      ammo: { ...this.player.ammo },
      inventory: {
        counts: { ...this.player.inventory.counts },
        selected: this.player.inventory.selected,
      },
      score: this.score,
    };
  }

  _restorePlayerSnapshot(snap) {
    const fresh = this._createFreshPlayer();
    if (snap) {
      fresh.hp = snap.hp;
      fresh.maxHp = snap.maxHp || 100;
      fresh.armor = snap.armor;
      fresh.maxArmor = snap.maxArmor || 100;
      if (snap.upgrades) fresh.upgrades = { ...snap.upgrades };
      fresh.weapons = new Set(snap.weapons);
      fresh.weapon = snap.weapon;
      fresh.ammo = { ...snap.ammo };
      if (snap.inventory) {
        fresh.inventory = {
          counts: { ...snap.inventory.counts },
          selected: snap.inventory.selected,
        };
      }
      if (snap.score !== undefined) this.score = snap.score;
    }
    this.player = fresh;
  }

  _loadLevel(index, resetCarry = false, skipAutoSave = false) {
    this.levelIndex = index;
    const diff = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    this.level = parseLevel(index);

    if (resetCarry) {
      this.player = this._createFreshPlayer();
      this.score = 0;
      // Starter Hexen Belt: 1 Quartz Flask + 1 Silver Repulsion Bell so every chapter has immediate tactical depth!
      this.player.inventory.counts.flask = 1;
      this.player.inventory.counts.repulsion = 1;
      this.player.inventory.selected = 'repulsion';
      // Fair chapter-start loadouts when launching directly into later chapters, Episodes 2–5, or Horde Arena!
      if (this.level.isArena) {
        this.player.weapons.add('shotgun');
        this.player.weapon = 'shotgun';
        this.player.ammo.shells = 30;
        this.player.armor = 25;
        this.player.inventory.counts.flechette = 1;
      } else if (this.level.episode >= 2) {
        const ep = this.level.episode;
        const m = index - (ep - 1) * 9; // 0..8 within episode
        this.player.weapons.add('shotgun');
        this.player.weapons.add('crossbow');
        this.player.weapon = 'shotgun';
        this.player.ammo.shells = 30 + m * 2;
        this.player.ammo.bolts = 44 + m * 6;
        this.player.ammo.embers = (ep >= 3 || m >= 2) ? 8 + m * 2 : 0;
        this.player.armor = Math.min(75, 25 + (ep - 1) * 8 + m * 4);
        this.player.inventory.counts.ward = 1;
        this.player.inventory.counts.flechette = 1;
        if (ep >= 3 || m >= 1) { this.player.weapons.add('crankgun'); this.player.weapon = 'crankgun'; }
        if (ep >= 3 || m >= 2) { this.player.weapons.add('lantern'); }
        if (ep >= 4 || m >= 3) { this.player.weapons.add('mortar'); }
        if (ep >= 5 || m >= 7) { this.player.weapons.add('grimoire'); this.player.inventory.counts.tome = 1; }
      } else if (index === 1 || index === 2 || index === 3) {
        this.player.weapons.add('shotgun');
        this.player.weapon = 'shotgun';
        this.player.ammo.shells = index === 1 ? 24 : 26;
        this.player.armor = index === 1 ? 20 : 25;
      } else if (index === 4 || index === 5) {
        this.player.weapons.add('shotgun');
        this.player.weapons.add('crossbow');
        this.player.weapon = 'shotgun';
        this.player.ammo.shells = 26;
        this.player.ammo.bolts = 26;
        this.player.armor = index === 4 ? 35 : 40;
      } else if (index === 6 || index === 7) {
        this.player.weapons.add('shotgun');
        this.player.weapons.add('crossbow');
        this.player.weapons.add('lantern');
        this.player.weapon = 'shotgun';
        this.player.ammo.shells = 28;
        this.player.ammo.bolts = 28;
        this.player.ammo.embers = 6;
        this.player.armor = 45;
      } else if (index >= 8) {
        this.player.weapons.add('shotgun');
        this.player.weapons.add('crossbow');
        this.player.weapons.add('lantern');
        this.player.weapon = 'shotgun';
        this.player.ammo.shells = 32;
        this.player.ammo.bolts = 32;
        this.player.ammo.embers = 8;
        this.player.armor = 50;
      }
    } else {
      this.player.hp = Math.max(65, this.player.hp);
      this.player.keys = new Set();
    }
    this.player.x = this.level.startX;
    this.player.y = this.level.startY;
    this.player.vx = 0;
    this.player.vy = 0;
    const startZ = getFloorHeight(this.level, this.level.startX, this.level.startY);
    this.player.z = startZ;
    this.player.vz = 0;
    this.player.eyeZ = startZ + 0.56;
    this.player.pitch = 0;
    this.player.crouch = 0;
    this.player.landDip = 0;
    this.player.onGround = true;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.turnSway = 0;
    this.player.angle = this.level.startAngle;
    this.player.weaponCooldown = 0;
    this.player.weaponAnimTimer = 0;
    this.player.weaponSwitchOffset = 0;
    this.player.pitchKick = 0;
    this.player.faceExpr = 'center';
    this.player.faceTimer = 0;

    if (this.player.ammo.shells < 12) this.player.ammo.shells = 12;
    this.levelStartSnapshot = this._snapshotPlayer();

    this.audio.setMusicMode(this.level.musicMode || 'e1m1');

    this.enemies = this.level.enemies.map((raw) => createEnemyInstance(raw, diff, this.level));
    this.pickups = this.level.pickups.map((p) => ({ ...p }));
    this.barrels = this.level.barrels.map((b) => ({ ...b }));
    this.projectiles = [];
    this.particles = [];
    this.tracers = [];
    this.decals = [];
    this.wallDecals = [];
    this.firePools = [];
    this.gasClouds = [];
    this.explosions = [];
    this.messages = [];
    this.levelTime = 0;
    this.arenaWave = 0;
    this.arenaInterTimer = this.level.isArena ? 1.6 : 0;
    this.secretsFound = 0;
    this.treasuresFound = 0;
    this.totalTreasures = this.pickups.filter((p) => p.type === 'treasure').length;
    this.kills = 0;
    this.headshotCount = 0;
    this.parryCount = 0;
    this.itemsCollected = 0;
    this.totalItems = this.pickups.length;
    this.tomeTimer = 0;
    this.wardTimer = 0;
    this.berserkTimer = 0;
    this.ambushAlarm = 0;
    this.chillTimer = 0;
    this.siphonCooldown = 0;
    this._enteredBasement = false;
    this.nextAmbientTimer = 8 + Math.random() * 8;
    if (this._tallyTimerId) { clearInterval(this._tallyTimerId); this._tallyTimerId = null; }
    this.bossDefeated = !this.level.bossRequired;
    this.showAutomap = false;
    this.painFlash = 0;
    this.pickupFlash = 0;
    this.dashFlash = 0;
    this.teleFlash = 0;
    this.hazardTimer = 0;
    this.teleCooldown = 0;
    this.crosshairBloom = 0;
    this.headshotHitmarker = 0;
    this.killStreak = 0;
    this.killStreakTimer = 0;
    this.fury = resetCarry ? 0 : Math.min(100, this.fury);
    this.overdriveTimer = 0;
    this.muzzleLight = 0;
    this.shakeAmt = 0;
    this.lightning = 0;
    this.lastDamageAngle = null;

    // Seed biome weather particles (Rain + Leaves / Arctic Blizzard Snow / Rising Volcanic Embers!)
    this.weatherDrops = [];
    const wKind = this.level.weather || (this.level.outdoor ? 'rain' : null);
    if (wKind === 'snow') {
      const snow1 = packABGR(220, 244, 255);
      const snow2 = packABGR(158, 222, 255);
      for (let i = 0; i < 68; i++) {
        this.weatherDrops.push({
          x: this.player.x + (Math.random() - 0.5) * 12,
          y: this.player.y + (Math.random() - 0.5) * 12,
          z: 0.4 + Math.random() * 2.6,
          vz: -(0.72 + Math.random() * 0.65),
          phase: Math.random() * Math.PI * 2,
          streak: false,
          size: 1.8 + (i % 3) * 0.55,
          abgr: i % 3 === 0 ? snow2 : snow1,
        });
      }
    } else if (wKind === 'embers') {
      const emb1 = packABGR(255, 138, 38);
      const emb2 = packABGR(255, 224, 96);
      for (let i = 0; i < 58; i++) {
        this.weatherDrops.push({
          x: this.player.x + (Math.random() - 0.5) * 12,
          y: this.player.y + (Math.random() - 0.5) * 12,
          z: 0.15 + Math.random() * 2.2,
          vz: 0.48 + Math.random() * 0.65,
          rising: true,
          phase: Math.random() * Math.PI * 2,
          streak: false,
          size: 1.8 + (i % 2) * 0.7,
          abgr: i % 3 === 0 ? emb2 : emb1,
        });
      }
    } else if (this.level.outdoor) {
      const rainCol = packABGR(148, 174, 224);
      const leafCol = packABGR(196, 38, 54);
      for (let i = 0; i < 64; i++) {
        const isLeaf = i >= 48;
        this.weatherDrops.push({
          x: this.player.x + (Math.random() - 0.5) * 12,
          y: this.player.y + (Math.random() - 0.5) * 12,
          z: 0.4 + Math.random() * 2.6,
          vz: isLeaf ? -(0.45 + Math.random() * 0.35) : -(4.4 + Math.random() * 1.8),
          phase: Math.random() * Math.PI * 2,
          streak: !isLeaf,
          size: isLeaf ? 2.4 : 1.4,
          abgr: isLeaf ? leafCol : rainCol,
        });
      }
    }

    // Seed atmospheric 3D biome fireflies / frost crystals / cloud sparks / magma embers!
    this.ambientMotes = [];
    const moteColor = this.level.episode === 5
      ? packABGR(255, 118, 42)
      : this.level.episode === 4
        ? packABGR(255, 232, 138)
        : this.level.episode === 3
          ? packABGR(135, 238, 255)
          : this.level.episode === 2
            ? (index >= 15 ? packABGR(255, 130, 48) : packABGR(115, 245, 132))
            : (index === 4 || index === 5 || index === 8) ? packABGR(255, 165, 65) : packABGR(255, 224, 128);
    for (let i = 0; i < 42; i++) {
      const rx = 1 + Math.random() * (this.level.w - 2);
      const ry = 1 + Math.random() * (this.level.h - 2);
      if (this.level.grid[Math.floor(ry)][Math.floor(rx)] === 0) {
        const floorZ = getFloorHeight(this.level, rx, ry);
        this.ambientMotes.push({
          x: rx,
          y: ry,
          z: floorZ + 0.25 + Math.random() * 0.72,
          phase: Math.random() * Math.PI * 2,
          abgr: moteColor,
        });
      }
    }

    // Build 3D Volumetric God-Ray Light Shafts (Stained Glass, Cottage Windows, Torches, Exit Portal & Moonbeams!)
    this.lightShafts = this._buildLightShafts();

    this._markExplored();
    this.addMessage(`ENTERING ${this.level.name}`, 3.5, '#f2be52');
    if (this.level.isArena) {
      this.addMessage('HOLD THE COLOSSEUM! Claim the rising central altar & survive the Horde!', 4.8, '#ffbf47');
    } else if (index === 0) {
      this.addMessage('The dark woods close in. Search the clearings & cabins for the Brass Key.', 4.5, '#ece0cf');
    } else if (index === 1) {
      this.addMessage('The Huntsman\'s Mill reeks of wet fur. Grab the Brass Key, then breach the sawmill.', 4.5, '#ece0cf');
    } else if (index === 2) {
      this.addMessage('Fog blankets the Tollbridge ford. Claim the Brass Key to storm the Chapel.', 4.5, '#ece0cf');
    } else if (index === 3) {
      this.addMessage('Unseen horrors wait behind locked stone doors. Find the Silver & Ruby Keys.', 4.5, '#ece0cf');
    } else if (index === 4) {
      this.addMessage('Three seals guard the Catacombs. Brave the ossuary lift for all 3 Keys.', 4.5, '#ece0cf');
    } else if (index === 5) {
      this.addMessage('The Abandoned Orphanage creaks with whispers. Clear the wards & coal cellar.', 4.5, '#ece0cf');
    } else if (index === 6) {
      this.addMessage('Briarwatch Fortress looms ahead. Breach the bastions, armory & war hall.', 4.5, '#ece0cf');
    } else if (index === 7) {
      this.addMessage('Storm clouds gather over the Estate. Breach the maze, conservatory & guardhouse.', 4.5, '#ece0cf');
    } else if (index === 8) {
      this.addMessage('Grandma\'s Manor is eerily silent... claim the Brass & Ruby Keys for the Parlor.', 4.5, '#ff8a96');
    } else if (index === 9) {
      this.addMessage('EP2: Watch the bubbling acid! Flip or shoot the lever switch to lower the gate.', 4.8, '#72f298');
    } else if (index === 10) {
      this.addMessage('Gingerbread Golems prowl the village. Use the bakery rune pad to warp across.', 4.6, '#ece0cf');
    } else if (index === 11) {
      this.addMessage('Cursed teleport pads link the Mirror Hall. Flip switches to claim the Mortar!', 4.6, '#d8b4ff');
    } else if (index === 12) {
      this.addMessage('Time your sprint past the iron crushers—or lure Golems & Knights underneath!', 4.6, '#ffae66');
    } else if (index === 13) {
      this.addMessage('Stick to the boardwalks over the Toadstool Fen. Jump or dash across acid gaps.', 4.6, '#72f298');
    } else if (index === 14) {
      this.addMessage('Crushers and a switch vault guard the Bone Pantry. Hunt secrets for the Grimoire.', 4.6, '#ece0cf');
    } else if (index === 15) {
      this.addMessage('Molten trenches flank the Sugar-Glass Cathedral. Claim the Grimoire on the altar!', 4.6, '#ff8a96');
    } else if (index === 16) {
      this.addMessage('The Oven Gauntlet burns hot. Flip the furnace switch and fight through the magma.', 4.6, '#ff8a66');
    } else if (index === 17) {
      this.addMessage('Baba Yaga\'s Oven roars ahead. Use the corner teleport pads to outmaneuver the Witch!', 4.8, '#72f298');
    } else if (this.level.episode === 3) {
      this.addMessage(this.level.bossRequired ? 'The Snow Queen awaits upon her Ice Throne—watch your footing on slick ice!' : 'EP3: Beware slick glacier ice! Ironbark Ward Boots grant full ice traction.', 4.8, '#9ceeff');
    } else if (this.level.episode === 4) {
      this.addMessage(this.level.bossRequired ? 'The Sky Giant commands the storm-lit Cloud Throne!' : 'EP4: Soaring marble sky-citadels ahead—use lifts & teleporters for high ground!', 4.8, '#ffe278');
    } else if (this.level.episode === 5) {
      this.addMessage(this.level.bossRequired ? 'The Ashen King awaits under the Blood Eclipse! End the curse forever!' : 'EP5: Ashen Hell burns—watch the magma channels and relentless Obsidian Guard!', 4.8, '#ff7854');
    }
    if (!skipAutoSave && this.mode === 'playing' && !this.level.isArena) {
      saveCampaignCheckpoint(this);
      this._refreshSaveButtons();
    }
  }

  _bindUI() {
    const diffBtns = document.querySelectorAll('.diff-btn');
    diffBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        diffBtns.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.difficulty = btn.dataset.diff;
        saveSettings({ difficulty: this.difficulty });
      });
    });

    const epBtns = document.querySelectorAll('.ep-btn');
    epBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const epId = Number(btn.dataset.ep) || 1;
        const ep = EPISODES.find((e) => e.id === epId);
        if (!ep || !ep.unlocked) return;
        epBtns.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedEpisode = epId;
        this.startStage = ep.startIndex;
        saveSettings({ selectedEpisode: epId });
        this._renderStageBadges();
        this._loadLevel(this.startStage, true, true);
      });
    });

    const stageBtns = document.querySelectorAll('.stage-btn');
    stageBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        stageBtns.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.startStage = Number(btn.dataset.stage) || 0;
        this._renderStageBadges();
        this._loadLevel(this.startStage, true, true);
      });
    });

    const sensSlider = document.getElementById('sens-slider');
    const sensVal = document.getElementById('sens-val');
    if (sensSlider) {
      sensSlider.addEventListener('input', () => {
        this.mouseSens = Number(sensSlider.value) || 1.0;
        if (sensVal) sensVal.textContent = `${this.mouseSens.toFixed(1)}x`;
        saveSettings({ mouseSens: this.mouseSens });
      });
    }

    const contBtn = document.getElementById('btn-continue');
    if (contBtn) contBtn.addEventListener('click', () => this._continueCampaign());

    const openCampBtn = document.getElementById('btn-open-campaign');
    if (openCampBtn) openCampBtn.addEventListener('click', () => this._setTitleView('setup'));
    const openCtrlBtn = document.getElementById('btn-open-controls');
    if (openCtrlBtn) openCtrlBtn.addEventListener('click', () => this._setTitleView('controls'));
    const setupBackBtn = document.getElementById('btn-setup-back');
    if (setupBackBtn) setupBackBtn.addEventListener('click', () => this._setTitleView('home'));
    const ctrlBackBtn = document.getElementById('btn-controls-back');
    if (ctrlBackBtn) ctrlBackBtn.addEventListener('click', () => this._setTitleView('home'));

    const launchRun = (stageIdx) => {
      this.audio.unlock();
      this.audio.startMusic();
      this._startMeltWipe(true);
      this.totalKills = 0;
      this.totalSecrets = 0;
      this.totalHeadshots = 0;
      this.totalParries = 0;
      this.totalTime = 0;
      this.bestStreak = 0;
      this._setMode('playing');
      this._loadLevel(stageIdx, true);
      this._requestPointerLock();
      this.voices.say(this.level.isArena ? 'arena_wave' : 'level_start', { force: true });
    };

    const arenaBtn = document.getElementById('btn-arena');
    if (arenaBtn) arenaBtn.addEventListener('click', () => launchRun(ARENA_INDEX));

    document.getElementById('btn-start').addEventListener('click', () => launchRun(this.startStage));

    document.getElementById('btn-resume').addEventListener('click', () => {
      this._setMode('playing');
      this._requestPointerLock();
    });

    const qSaveBtn = document.getElementById('btn-quicksave');
    if (qSaveBtn) {
      qSaveBtn.addEventListener('click', () => {
        if (this._quickSave()) {
          this._setMode('playing');
          this._requestPointerLock();
        }
      });
    }
    const qLoadBtn = document.getElementById('btn-quickload');
    if (qLoadBtn) qLoadBtn.addEventListener('click', () => this._quickLoad());
    const goLoadBtn = document.getElementById('btn-gameover-load');
    if (goLoadBtn) goLoadBtn.addEventListener('click', () => this._quickLoad());

    document.getElementById('btn-restart-level').addEventListener('click', () => {
      this._startMeltWipe(false);
      this._restorePlayerSnapshot(this.levelStartSnapshot);
      this._loadLevel(this.levelIndex, false);
      this._setMode('playing');
      this._requestPointerLock();
    });

    document.getElementById('btn-toggle-music').addEventListener('click', () => this._toggleMusic());
    const guideBtn = document.getElementById('btn-toggle-guide');
    const guideBox = document.getElementById('pause-guide');
    if (guideBtn && guideBox) {
      guideBtn.addEventListener('click', () => {
        const hidden = guideBox.classList.toggle('hidden');
        guideBtn.textContent = hidden ? 'ARSENAL & TACTICS GUIDE' : 'HIDE ARSENAL & TACTICS GUIDE';
      });
    }
    document.getElementById('btn-toggle-crt').addEventListener('click', () => this._toggleCRT());
    const vgaBtn = document.getElementById('btn-toggle-vga');
    if (vgaBtn) vgaBtn.addEventListener('click', () => this._toggleVGA());
    const fsBtn = document.getElementById('btn-toggle-fullscreen');
    if (fsBtn) fsBtn.addEventListener('click', () => this._toggleFullscreen());
    const voiceBtn = document.getElementById('btn-toggle-voice');
    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => {
        this.voices.cycleMode();
        voiceBtn.textContent = `RED QUIPS: ${this.voices.getModeLabel()}`;
        saveSettings({ voiceMode: this.voices.mode || 'on' });
      });
    }

    const toTitle = () => {
      if (this.level && !this.level.isArena && this.player && this.player.hp > 0) {
        saveCampaignCheckpoint(this);
      }
      this._exitPointerLock();
      this._refreshSaveButtons();
      this._renderStageBadges();
      this._loadLevel(this.startStage, true, true);
      this._setMode('title');
    };
    document.getElementById('btn-quit-title').addEventListener('click', toTitle);
    document.getElementById('btn-gameover-title').addEventListener('click', toTitle);
    const vicTitleBtn = document.getElementById('btn-victory-title');
    if (vicTitleBtn) vicTitleBtn.addEventListener('click', toTitle);

    document.getElementById('btn-retry').addEventListener('click', () => {
      this._startMeltWipe(true);
      this._restorePlayerSnapshot(this.levelStartSnapshot);
      this._loadLevel(this.levelIndex, this.level.isArena);
      this._setMode('playing');
      this._requestPointerLock();
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      this._startMeltWipe(false);
      this._loadLevel(this.levelIndex + 1, false);
      this._setMode('playing');
      this._requestPointerLock();
      this.voices.say('level_start', { chance: 0.7, globalCooldown: 2.0 });
    });

    document.getElementById('btn-play-again').addEventListener('click', () => {
      this._startMeltWipe(true);
      this.totalKills = 0;
      this.totalSecrets = 0;
      this.totalHeadshots = 0;
      this.totalParries = 0;
      this.totalTime = 0;
      this._loadLevel(0, true);
      this._setMode('playing');
      this._requestPointerLock();
    });
  }

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab', 'PageUp', 'PageDown'].includes(code)) {
        e.preventDefault();
      }
      this.keysDown.add(code);

      if (this.mode === 'playing') {
        if (code === 'Escape' || code === 'KeyP') {
          this._setMode('paused');
          this._exitPointerLock();
          return;
        }
        // Classic 1993 DOOM secret keyboard cheats (IDDQD / IDKFA / IDBEHOLD) — capture before single-key returns!
        if (!e.repeat && e.key && e.key.length === 1 && /[a-z]/i.test(e.key)) {
          this._cheatBuf = (this._cheatBuf + e.key.toLowerCase()).slice(-10);
          if (this._cheatBuf.endsWith('iddqd')) {
            this.godMode = !this.godMode;
            if (this.godMode) this.player.hp = Math.max(100, this.player.hp);
            this.audio.playPickup('secret');
            this.showCallout(this.godMode ? 'GOD MODE ON!' : 'GOD MODE OFF', '#ffe275', 1.6);
            this.addMessage(this.godMode ? 'IDDQD: DEGREELESSNESS MODE ON!' : 'IDDQD: DEGREELESSNESS MODE OFF', 3.0, '#ffe078');
            this._cheatBuf = '';
            return;
          } else if (this._cheatBuf.endsWith('idkfa')) {
            for (const w of WEAPON_LIST) this.player.weapons.add(w.id);
            this.player.ammo = { ...this._getMaxAmmo() };
            this.player.armor = this.player.maxArmor;
            this.player.keys.add('brass'); this.player.keys.add('silver'); this.player.keys.add('ruby');
            for (const k of Object.keys(ARTIFACT_DEFS)) this.player.inventory.counts[k] = 3;
            this.audio.playPickup('weapon');
            this.showCallout('VERY HAPPY AMMO + ARTIFACTS!', '#ffe275', 1.6);
            this.addMessage('IDKFA: ALL 8 WEAPONS, KEYS & HEXEN ARTIFACTS GRANTED!', 3.2, '#ffe078');
            this._cheatBuf = '';
            return;
          } else if (this._cheatBuf.endsWith('idbehold')) {
            this.tomeTimer = 20;
            this.wardTimer = 28;
            this.berserkTimer = 30;
            this.audio.playArtifactUse('tome');
            this.showCallout('TOME + WARD + BERSERK!', '#ffd25a', 1.6);
            this.addMessage('IDBEHOLD: TOME OF POWER + IRONBARK WARD + BERSERK!', 3.2, '#ffd25a');
            this._cheatBuf = '';
            return;
          }
          // Avoid consuming flask or triggering interact mid-typing "idbehold"
          if (this._cheatBuf.endsWith('idbeh') || this._cheatBuf.endsWith('idbe')) {
            return;
          }
        }
        if (code === 'Tab') { this.showAutomap = !this.showAutomap; return; }
        if (code === 'F5') { e.preventDefault(); this._quickSave(); return; }
        if (code === 'F9') { e.preventDefault(); this._quickLoad(); return; }
        if (code === 'KeyR') { this.showRadar = !this.showRadar; saveSettings({ showRadar: this.showRadar }); this.addMessage(`RADAR ${this.showRadar ? 'ON' : 'OFF'}`, 1.5, '#f2be52'); return; }
        if (code === 'KeyV') { this.audio.unlock(); triggerQuickMelee(this); return; }
        if (code === 'KeyT') { this.audio.unlock(); this._triggerTaunt(); return; }
        if (code === 'KeyQ') { this.audio.unlock(); this._triggerOverdrive(); return; }
        if (code === 'KeyZ' || code === 'Enter') { this.audio.unlock(); useActiveArtifact(this); return; }
        if (code === 'BracketLeft') { this.audio.unlock(); cycleArtifact(this, -1); return; }
        if (code === 'BracketRight') { this.audio.unlock(); cycleArtifact(this, 1); return; }
        if (code === 'KeyH') { this.audio.unlock(); useActiveArtifact(this, 'flask'); return; }
        if (code === 'KeyE') { this._interact(); return; }
        if (code === 'KeyM') { this._toggleMusic(); return; }
        if (code === 'KeyG') { this._toggleCRT(); return; }
        if (code === 'Home') { this.player.pitch = 0; return; }
        if (code === 'Digit1') this._switchWeapon('hatchet');
        if (code === 'Digit2') this._switchWeapon('flintlock');
        if (code === 'Digit3') this._switchWeapon('shotgun');
        if (code === 'Digit4') this._switchWeapon('crossbow');
        if (code === 'Digit5') this._switchWeapon('lantern');
        if (code === 'Digit6') this._switchWeapon('crankgun');
        if (code === 'Digit7') this._switchWeapon('mortar');
        if (code === 'Digit8') this._switchWeapon('grimoire');
        if (code === 'Space') {
          if (this.player.onGround) {
            this.player.vz = 4.65;
            this.player.onGround = false;
            this.audio.playJump();
          }
          return;
        }
        if ((code === 'KeyX' || code === 'ShiftLeft' || code === 'ShiftRight') && !e.repeat) {
          this._triggerDash();
        }
        if (code === 'KeyF') {
          this.audio.unlock();
          fireCurrentWeapon(this);
        }
      } else if (this.mode === 'paused') {
        if (code === 'F5') { e.preventDefault(); this._quickSave(); return; }
        if (code === 'F9') { e.preventDefault(); this._quickLoad(); return; }
        if (code === 'Escape' || code === 'KeyP') {
          this._setMode('playing');
          this._requestPointerLock();
        }
      } else if (this.mode === 'title') {
        if (code === 'Escape') {
          this._setTitleView('home');
          return;
        }
      } else if (this.mode === 'gameover') {
        if (code === 'F9') { e.preventDefault(); this._quickLoad(); return; }
      } else if (this.mode === 'intermission') {
        if ((code === 'Space' || code === 'Enter') && this._finishTallyNow) {
          this._finishTallyNow();
        }
      }
    });

    window.addEventListener('keyup', (e) => this.keysDown.delete(e.code));

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'playing') return;
      this.audio.unlock();
      if (!this.pointerLocked) this._requestPointerLock();
      if (e.button === 0) {
        this.mouseDown = true;
        fireCurrentWeapon(this);
      } else if (e.button === 1) {
        e.preventDefault();
        this._triggerOverdrive();
      } else if (e.button === 2) {
        triggerQuickMelee(this);
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.mode !== 'playing' || !this.pointerLocked) return;
      const dx = e.movementX * 0.0032 * this.mouseSens;
      this.player.angle += dx;
      this.player.turnSway = Math.max(-1, Math.min(1, (this.player.turnSway || 0) - dx * 2.8));
      this.player.pitch = Math.max(-0.52, Math.min(0.52, this.player.pitch - e.movementY * 0.0024 * this.mouseSens));
    });

    window.addEventListener('wheel', (e) => {
      if (this.mode !== 'playing') return;
      const owned = WEAPON_LIST.filter((w) => this.player.weapons.has(w.id));
      if (owned.length <= 1) return;
      const idx = owned.findIndex((w) => w.id === this.player.weapon);
      const next = (idx + (e.deltaY > 0 ? 1 : -1) + owned.length) % owned.length;
      this._switchWeapon(owned[next].id);
    }, { passive: true });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      this._updatePointerHint();
    });
  }

  _requestPointerLock() {
    try {
      if (this.canvas.requestPointerLock) {
        const res = this.canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (_) {}
  }

  _exitPointerLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    } catch (_) {}
  }

  _setTitleView(view = 'home') {
    const home = document.getElementById('title-home');
    const setup = document.getElementById('title-setup');
    const ctrls = document.getElementById('title-controls');
    if (home) home.classList.toggle('hidden', view !== 'home');
    if (setup) setup.classList.toggle('hidden', view !== 'setup');
    if (ctrls) ctrls.classList.toggle('hidden', view !== 'controls');
  }

  _setMode(mode) {
    this.mode = mode;
    this.mouseDown = false;
    this.keysDown.clear();

    const screens = {
      title: 'title-screen',
      paused: 'pause-screen',
      intermission: 'intermission-screen',
      gameover: 'gameover-screen',
      victory: 'victory-screen',
    };
    for (const [key, id] of Object.entries(screens)) {
      document.getElementById(id).classList.toggle('active', mode === key);
    }

    if (mode === 'title') {
      this._setTitleView('home');
    }
    if (mode === 'paused') {
      const diffName = (DIFFICULTIES[this.difficulty]?.name || 'Grimm Woods').toUpperCase();
      document.getElementById('pause-level-label').textContent = `${this.level.name} • ${diffName} — ${this.getCurrentObjective()}`;
    }
    if (mode === 'paused' || mode === 'gameover' || mode === 'title') {
      this._refreshSaveButtons();
    }
    this._updatePointerHint();
  }

  _updatePointerHint() {
    const hint = document.getElementById('pointer-hint');
    if (this.mode === 'playing' && !this.pointerLocked) {
      hint.classList.remove('hidden');
    } else {
      hint.classList.add('hidden');
    }
  }

  _toggleMusic() {
    const next = !this.audio.musicEnabled;
    this.audio.setMusicEnabled(next);
    saveSettings({ musicEnabled: next });
    document.getElementById('btn-toggle-music').textContent = `MUSIC: ${next ? 'ON' : 'OFF'}`;
    if (this.mode === 'playing') this.addMessage(`MUSIC ${next ? 'ON' : 'MUTED'}`, 1.8, '#d9c2a3');
  }

  _toggleCRT() {
    this.crtEnabled = !this.crtEnabled;
    saveSettings({ crtEnabled: this.crtEnabled });
    document.getElementById('crt-overlay').classList.toggle('crt-on', this.crtEnabled);
    document.getElementById('btn-toggle-crt').textContent = `CRT SCANLINES: ${this.crtEnabled ? 'ON' : 'OFF'}`;
  }

  _toggleVGA() {
    this.vgaDither = !this.vgaDither;
    saveSettings({ vgaDither: this.vgaDither });
    const btn = document.getElementById('btn-toggle-vga');
    if (btn) btn.textContent = `VGA DITHERING: ${this.vgaDither ? 'ON' : 'OFF'}`;
  }

  _toggleFullscreen() {
    const shell = document.getElementById('viewport-frame');
    if (!document.fullscreenElement) {
      if (shell && shell.requestFullscreen) shell.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  _loadBestRanks() {
    return loadProfile().stages || {};
  }

  _saveBestRank(stageId, rank, timeSec, extra = {}) {
    recordStageClear(stageId, {
      rank,
      timeSec,
      parTime: extra.parTime || 0,
      killPct: extra.killPct || 0,
      secPct: extra.secPct || 0,
      difficulty: this.difficulty || 'normal',
    });
    this._renderStageBadges();
  }

  _startMeltWipe(crimsonCurtain = false) {
    const w = this.canvas.width;
    const h = this.canvas.height;
    this._meltCtx.clearRect(0, 0, w, h);
    this._meltCtx.drawImage(this.canvas, 0, 0);
    if (crimsonCurtain) {
      // Classic 1993 DOOM crimson blood-curtain tint when launching into combat!
      this._meltCtx.fillStyle = 'rgba(135, 10, 24, 0.52)';
      this._meltCtx.fillRect(0, 0, w, h);
    }
    const colW = 8;
    const cols = Math.ceil(w / colW);
    const offsets = new Float32Array(cols);
    let cur = -(Math.random() * 28);
    for (let i = 0; i < cols; i++) {
      cur = Math.max(-96, Math.min(0, cur + (Math.random() * 28 - 14)));
      offsets[i] = cur;
    }
    this.meltWipe = { colW, cols, offsets };
  }

  _renderMeltWipe(dt) {
    const mw = this.meltWipe;
    if (!mw) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    let active = false;
    for (let i = 0; i < mw.cols; i++) {
      const prev = mw.offsets[i];
      const spd = prev < 0 ? 280 : (360 + prev * 1.65);
      mw.offsets[i] = prev + spd * dt;
      const dy = Math.max(0, Math.floor(mw.offsets[i]));
      if (dy < h) {
        active = true;
        const sx = i * mw.colW;
        this.ctx.drawImage(this._meltCanvas, sx, 0, mw.colW, h - dy, sx, dy, mw.colW, h - dy);
      }
    }
    if (!active) this.meltWipe = null;
  }

  _renderStageBadges() {
    const profile = loadProfile();
    const stages = profile.stages || {};
    const ep = EPISODES.find((e) => e.id === this.selectedEpisode) || EPISODES[0];
    const epStages = [];
    for (let k = 0; k < 9; k++) {
      const idx = ep.startIndex + k;
      const meta = getLevelMeta(idx);
      if (meta) epStages.push({ idx, id: meta.id, label: `${meta.id} ${meta.shortName}` });
    }

    const epSub = document.getElementById('setup-ep-subtitle');
    if (epSub) {
      epSub.textContent = `Episode ${ep.id}: ${ep.name} — Boss: ${ep.subtitle}`;
    }

    const startLabels = {
      1: 'ENTER THE WOODS',
      2: 'ENTER THE WITCH\'S MIRE',
      3: 'ASCEND THE FROZEN SPIRE',
      4: 'STORM THE CLOUD KEEP',
      5: 'DESCEND INTO ASHEN HELL',
    };
    const startBtn = document.getElementById('btn-start');
    if (startBtn) {
      const curMeta = getLevelMeta(this.startStage);
      const prefix = curMeta && !curMeta.isArena ? `${curMeta.id} • ` : '';
      startBtn.textContent = `${prefix}${startLabels[this.selectedEpisode] || 'ENTER THE WOODS'}`;
    }

    const badgeEl = document.getElementById('saga-progress-badge');
    if (badgeEl) {
      const cleared = Object.keys(stages).length;
      const parCount = Object.values(stages).filter((s) => s.parBeaten).length;
      const bestWave = profile.arenaBestWave || 0;
      if (cleared > 0 || bestWave > 0) {
        const parts = [`CLEARED ${cleared}/${CAMPAIGN_COUNT}`];
        if (parCount > 0) parts.push(`PAR ★${parCount}`);
        if (bestWave > 0) parts.push(`ARENA W${bestWave}`);
        badgeEl.textContent = parts.join(' • ');
      } else {
        badgeEl.textContent = '5-EPISODE GOTHIC FPS • 45 MAPS';
      }
    }

    const arenaBtn = document.getElementById('btn-arena');
    if (arenaBtn) {
      const w = profile.arenaBestWave || 0;
      arenaBtn.textContent = w > 0 ? `HORDE ARENA [W${w}]` : 'HORDE ARENA';
    }

    const btns = document.querySelectorAll('.stage-btn');
    btns.forEach((btn, slotIdx) => {
      const info = epStages[slotIdx];
      if (!info) return;
      btn.dataset.stage = String(info.idx);
      btn.classList.toggle('selected', this.startStage === info.idx);
      const rec = stages[info.id];
      if (rec && rec.rank) {
        const star = rec.parBeaten ? '★' : '';
        btn.textContent = `${info.label} [${rec.rank}${star}]`;
      } else {
        btn.textContent = info.label;
      }
    });
  }

  _saveArenaWave(wave) {
    recordArenaProgress(wave, this.score || 0);
    this._renderStageBadges();
  }

  _computeStageRank(killPct, secPct) {
    let score = killPct * 0.55 + secPct * 0.2 + Math.min(25, this.headshotCount * 4 + this.parryCount * 8);
    if (this.levelTime < 150) score += 10;
    if (score >= 92) return 'S';
    if (score >= 76) return 'A';
    if (score >= 58) return 'B';
    return 'C';
  }

  addWallDecal(mx, my, u, z, radius, abgr, coreAbgr = null) {
    this.wallDecals.push({ mx, my, u, z, rSq: radius * radius, abgr, coreAbgr });
    if (this.wallDecals.length > 140) this.wallDecals.shift();
  }

  addFury(amount) {
    if (this.overdriveTimer > 0) return;
    const wasFull = this.fury >= 100;
    const mult = this.player?.upgrades?.fury ? 1.5 : 1.0;
    this.fury = Math.min(100, this.fury + Math.round(amount * mult));
    if (!wasFull && this.fury >= 100) {
      this.audio.playPickup('secret');
      this.addMessage('BLOOD MOON FURY FULL! PRESS [Q] FOR OVERDRIVE!', 3.2, '#ffe078');
    }
  }

  _triggerOverdrive() {
    if (this.overdriveTimer > 0 || this.fury < 100) return;
    this.fury = 0;
    this.overdriveTimer = 6.5;
    this.audio.playOverdrive();
    this.addShake(6.5);
    this.pickupFlash = 0.7;
    this.player.faceExpr = 'grin';
    this.player.faceTimer = 1.4;
    this.showCallout('BLOODLUST OVERDRIVE!', '#ff596c', 1.55);
    this.addMessage('BLOODLUST ACTIVE: LIFE SIPHON + RAPID FIRE + FREE AMMO + SPEED!', 3.4, '#ffe078');
    this.voices.say('overdrive', { force: true });
  }

  _triggerTaunt() {
    this.voices.say('taunt', { force: true });
    this.player.faceExpr = 'grin';
    this.player.faceTimer = 1.2;
    this.showCallout('COME GET SOME!', '#ffe275', 1.0);
    // Tactical Taunt: sound-lures nearby monsters into traps/barrels/crushers & PROVOKES them
    // (+25% damage taken & drops Cinder Knight shields for 4s!), awarding +12 Fury!
    let heard = 0;
    let provoked = 0;
    const level = this.level;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < 10.5 && (e.alerted || hasLineOfSight(level, this.player.x, this.player.y, e.x, e.y) || d < 5.5)) {
        if (!e.alerted) {
          e.alerted = true;
          e.state = 'chase';
          e.lastSeenX = this.player.x;
          e.lastSeenY = this.player.y;
          this.audio.withSpatial(e.x, e.y, this.player, () => this.audio.playEnemyAlert(e.type));
        }
        e.provokedTimer = Math.max(e.provokedTimer || 0, 4.2);
        this.spawnParticles(e.x, e.y, (e.z || 0) + e.scale * 0.75, 6, packABGR(255, 72, 88));
        heard++;
        provoked++;
      }
    }
    if (heard > 0 && this.tauntFuryCooldown <= 0) {
      this.addFury(12);
      this.tauntFuryCooldown = 4.0;
      this.addMessage(`PROVOKED ${provoked} FOE${provoked > 1 ? 'S' : ''}! (+25% DMG, SHIELDS BROKEN, +12 FURY)`, 2.5, '#ff8a96');
    }
  }

  launchBarrel(b, dirX, dirY) {
    if (!b || !b.alive) return;
    b.sliding = true;
    b.vx = dirX * 9.6;
    b.vy = dirY * 9.6;
    b.fuse = 1.15;
    b.hp = Math.min(b.hp, 12);
    const bz = getFloorHeight(this.level, b.x, b.y);
    this.spawnParticles(b.x, b.y, bz + 0.45, 10, packABGR(255, 185, 65));
    this.showCallout('BARREL LAUNCH!', '#ffbe4f', 0.95);
    this.voices.say('barrel_launch', { chance: 0.45 });
  }

  _updateBarrels(dt) {
    for (const b of this.barrels) {
      if (!b.alive || !b.sliding) continue;
      b.fuse -= dt;
      const nx = b.x + b.vx * dt;
      const ny = b.y + b.vy * dt;
      const bz = getFloorHeight(this.level, b.x, b.y);

      if (Math.random() < dt * 28) {
        this.particles.push({
          x: b.x, y: b.y, z: bz + 0.65,
          vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, vz: 1.2,
          life: 0.22, size: 2.4, abgr: packABGR(255, 145, 38),
        });
      }

      // Check direct enemy slam or wall collision!
      let hitEnemy = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - nx, e.y - ny) < e.radius + 0.48) {
          hitEnemy = true;
          break;
        }
      }
      const mx = Math.floor(nx);
      const my = Math.floor(ny);
      let hitWall = my < 0 || mx < 0 || my >= this.level.h || mx >= this.level.w;
      if (!hitWall) {
        const cell = this.level.grid[my][mx];
        if (cell !== 0) {
          if (isDoorTile(cell)) {
            const d = this.level.doors.get(`${mx},${my}`);
            if (!d || d.open < 0.7) hitWall = true;
          } else {
            hitWall = true;
          }
        }
      }

      if (hitEnemy || hitWall || b.fuse <= 0) {
        b.alive = false;
        b.sliding = false;
        if (hitEnemy) this.showCallout('BARREL STRIKE!', '#ff6a45', 1.25);
        this.triggerExplosion(b.x, b.y, 2.75, 112, bz, true);
      } else {
        b.x = nx;
        b.y = ny;
      }
    }
  }

  smashUrn(pr) {
    if (!pr || pr.broken) return;
    pr.broken = true;
    pr.solid = false;
    const pz = getFloorHeight(this.level, pr.x, pr.y);
    this.audio.withSpatial(pr.x, pr.y, this.player, () => this.audio.playUrnSmash());
    this.addDecal(pr.x, pr.y, 0.28, packABGR(112, 74, 52));
    this.spawnParticles(pr.x, pr.y, pz + 0.38, 14, packABGR(158, 108, 76));
    this.spawnParticles(pr.x, pr.y, pz + 0.44, 8, packABGR(222, 212, 188));
    // Hexen-style smashable urn loot table!
    const roll = Math.random();
    if (roll < 0.72) {
      const loot = roll < 0.24 ? 'art_flask'
        : roll < 0.44 ? 'treasure'
        : roll < 0.56 ? 'art_flechette'
        : roll < 0.64 ? 'ammo_shells'
        : 'ammo_bolts';
      this.pickups.push({
        id: Date.now() + Math.random(),
        type: loot,
        x: pr.x,
        y: pr.y,
        collected: false,
      });
      if (loot === 'treasure') this.totalTreasures++;
    }
  }

  /**
   * DOOM Key-Pickup Monster Closet / Warp Ambush!
   */
  _triggerAmbush(triggerKey) {
    const ambushes = this.level.ambushes;
    if (!ambushes || ambushes.length === 0) return;
    const diff = DIFFICULTIES[this.difficulty];
    let fired = false;
    for (const amb of ambushes) {
      if (amb.triggered || amb.trigger !== triggerKey) continue;
      amb.triggered = true;
      fired = true;
      if (amb.openDoors) {
        for (const dk of amb.openDoors) {
          const door = this.level.doors.get(dk);
          if (door) this._openDoorPair(door, false);
        }
      }
      if (amb.spawns) {
        for (let i = 0; i < amb.spawns.length; i++) {
          const sp = amb.spawns[i];
          const inst = createEnemyInstance({ id: Date.now() + i * 31 + Math.random(), type: sp.type, x: sp.x, y: sp.y }, diff, this.level);
          inst.alerted = true;
          inst.state = 'chase';
          this.enemies.push(inst);
          const ez = getFloorHeight(this.level, sp.x, sp.y);
          this.spawnParticles(sp.x, sp.y, ez + 0.5, 18, packABGR(190, 58, 245));
          this.spawnParticles(sp.x, sp.y, ez + 0.4, 12, packABGR(72, 245, 140));
        }
        // Blood Moon (+1) & Nightmare! (+2) Elite Ambush Reinforcements!
        const extraCnt = diff?.extraAmbush || 0;
        if (extraCnt > 0 && amb.spawns.length > 0) {
          const ep = this.level.episode || 1;
          const elitePool = ep >= 5 ? ['knight', 'wraith'] : ep >= 3 ? ['wraith', 'stalker'] : ['stalker', 'reaper'];
          for (let ex = 0; ex < extraCnt; ex++) {
            const base = amb.spawns[ex % amb.spawns.length];
            const etype = elitePool[ex % elitePool.length];
            let sx = base.x, sy = base.y;
            for (const [ox, oy] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) {
              if (isPointWalkable(this, base.x + ox, base.y + oy, 0.34, -1)) {
                sx = base.x + ox; sy = base.y + oy;
                break;
              }
            }
            const inst = createEnemyInstance({ id: Date.now() + 900 + ex * 43 + Math.random(), type: etype, x: sx, y: sy }, diff, this.level);
            inst.alerted = true;
            inst.state = 'chase';
            this.enemies.push(inst);
            const ez = getFloorHeight(this.level, sx, sy);
            this.spawnParticles(sx, sy, ez + 0.5, 18, packABGR(255, 42, 72));
          }
          this.addMessage(`${diff.name.toUpperCase()} REINFORCEMENTS WARPED IN!`, 3.2, '#ff4d62');
        }
      }
      this.addMessage(amb.message || 'AMBUSH! THE WALLS ECHO WITH HOWLS!', 3.8, '#ff596c');
    }
    if (fired) {
      this.ambushAlarm = 4.2;
      this.addShake(7.5);
      this.audio.playAmbushTrap();
      this.showCallout('AMBUSH TRAP!', '#ff384e', 1.5);
      this.voices.say('door_ambush', { chance: 0.7, catCooldown: 18 });
    }
  }

  smashPumpkin(pr) {
    if (!pr || pr.broken) return;
    pr.broken = true;
    const pz = getFloorHeight(this.level, pr.x, pr.y);
    // Extinguish the pumpkin's candle light!
    this.level.staticLights = this.level.staticLights.filter(
      (sl) => !(Math.abs(sl.x - pr.x) < 0.1 && Math.abs(sl.y - pr.y) < 0.1)
    );
    this.audio.playPumpkinSmash();
    this.voices.say('pumpkin', { chance: 0.22 });
    this.addDecal(pr.x, pr.y, 0.26, packABGR(145, 62, 16));
    this.spawnParticles(pr.x, pr.y, pz + 0.28, 12, packABGR(235, 118, 28));
    this.spawnParticles(pr.x, pr.y, pz + 0.34, 8, packABGR(255, 215, 78));
    // 45% lucky treat inside smashed Halloween pumpkins!
    if (Math.random() < 0.48) {
      const treat = this.player.hp < 80 ? 'apple_potion' : 'ammo_shells';
      this.pickups.push({
        id: Date.now() + Math.random(),
        type: treat,
        x: pr.x,
        y: pr.y,
        collected: false,
      });
    }
  }

  _buildLightShafts() {
    const shafts = [];
    const { level } = this;
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];

    for (let y = 0; y < level.h; y++) {
      for (let x = 0; x < level.w; x++) {
        const c = level.grid[y][x];
        if (c !== 4 && c !== 6 && c !== 14) continue;
        // Anchor shaft in each open adjacent floor cell so walls/doors occlude it naturally!
        for (const [dx, dy] of dirs) {
          const nx = x + dx, ny = y + dy;
          if (ny < 0 || nx < 0 || ny >= level.h || nx >= level.w) continue;
          if (level.grid[ny][nx] !== 0) continue;
          const floorZ = level.floorHGrid[ny][nx];
          const hasCeil = (level.ceilGrid?.[ny]?.[nx] || 0) > 0;
          const ceilZ = level.ceilHGrid[ny][nx];
          const topZ = hasCeil ? Math.min(ceilZ - 0.05, floorZ + 1.85) : floorZ + 1.55;
          const sx = x + 0.5 + dx * 0.58;
          const sy = y + 0.5 + dy * 0.58;
          if (c === 6) {
            // Dramatic crimson-violet stained glass cathedral god-ray!
            shafts.push({ x: sx, y: sy, zTop: topZ, zBot: floorZ, wTop: 0.45, wBot: 1.25, slant: 0.28, r: 235, g: 75, b: 145, alpha: 0.22, flicker: false });
          } else if (c === 4) {
            // Warm golden candlelit window shaft!
            shafts.push({ x: sx, y: sy, zTop: topZ, zBot: floorZ, wTop: 0.42, wBot: 1.15, slant: 0.22, r: 255, g: 175, b: 78, alpha: 0.16, flicker: true });
          } else if (c === 14) {
            // Radiant sanctuary exit portal beacon!
            shafts.push({ x: sx, y: sy, zTop: topZ + 0.35, zBot: floorZ, wTop: 0.55, wBot: 1.35, slant: 0.0, r: 255, g: 135, b: 72, alpha: 0.26, flicker: true });
          }
          break;
        }
      }
    }

    // Subtle atmospheric firelight columns over torches / braziers
    for (const pr of level.props) {
      if (pr.type !== 'torch') continue;
      const floorZ = getFloorHeight(level, pr.x, pr.y);
      const ceilZ = getCeilHeight(level, pr.x, pr.y);
      shafts.push({
        x: pr.x,
        y: pr.y,
        zTop: ceilZ !== null ? Math.min(ceilZ, floorZ + 1.75) : floorZ + 1.45,
        zBot: floorZ + 0.25,
        wTop: 0.72,
        wBot: 0.42,
        slant: 0.0,
        r: 255,
        g: 145,
        b: 52,
        alpha: 0.11,
        flicker: true,
      });
    }

    // Atmospheric Blood-Moon clearing skybeams in outdoor stages!
    if (level.index === 0) {
      shafts.push(
        { x: 6.5, y: 8.5, zTop: 2.9, zBot: 0.0, wTop: 0.85, wBot: 1.95, slant: 0.42, r: 210, g: 135, b: 150, alpha: 0.11, flicker: false },
        { x: 15.5, y: 4.5, zTop: 2.9, zBot: -0.26, wTop: 0.75, wBot: 1.75, slant: 0.38, r: 225, g: 145, b: 155, alpha: 0.12, flicker: false }
      );
    } else if (level.index === 1) {
      shafts.push(
        { x: 11.5, y: 8.5, zTop: 3.0, zBot: -0.24, wTop: 0.9, wBot: 2.05, slant: 0.42, r: 215, g: 130, b: 150, alpha: 0.12, flicker: false },
        { x: 19.5, y: 15.5, zTop: 3.0, zBot: 0.0, wTop: 0.8, wBot: 1.85, slant: 0.38, r: 225, g: 138, b: 152, alpha: 0.12, flicker: false }
      );
    } else if (level.index === 2) {
      shafts.push(
        { x: 10.5, y: 10.0, zTop: 3.0, zBot: 0.0, wTop: 0.9, wBot: 2.1, slant: 0.4, r: 215, g: 135, b: 155, alpha: 0.12, flicker: false }
      );
    } else if (level.index === 3) {
      shafts.push(
        { x: 7.5, y: 7.5, zTop: 3.0, zBot: -0.22, wTop: 0.9, wBot: 2.1, slant: 0.42, r: 220, g: 120, b: 145, alpha: 0.13, flicker: false }
      );
    } else if (level.index === 6) {
      shafts.push(
        { x: 13.5, y: 12.0, zTop: 3.2, zBot: -0.24, wTop: 1.0, wBot: 2.25, slant: 0.38, r: 225, g: 122, b: 150, alpha: 0.13, flicker: false }
      );
    } else if (level.index === 7) {
      shafts.push(
        { x: 12.5, y: 10.0, zTop: 3.1, zBot: -0.22, wTop: 0.95, wBot: 2.2, slant: 0.4, r: 225, g: 125, b: 150, alpha: 0.13, flicker: false },
        { x: 12.5, y: 3.0, zTop: 3.1, zBot: 0.46, wTop: 0.8, wBot: 1.85, slant: 0.36, r: 235, g: 135, b: 155, alpha: 0.12, flicker: false }
      );
    } else if (level.isArena) {
      shafts.push(
        { x: 9.5, y: 9.5, zTop: 3.2, zBot: 0.0, wTop: 1.0, wBot: 2.35, slant: 0.35, r: 235, g: 115, b: 145, alpha: 0.15, flicker: false }
      );
    }
    return shafts;
  }

  _switchWeapon(id) {
    if (!this.player.weapons.has(id) || this.player.weapon === id) return;
    this.player.weapon = id;
    this.player.weaponSwitchOffset = 1.0;
    this.player.weaponCooldown = Math.max(this.player.weaponCooldown, 0.15);
    this.player.crankHeat = 0;
    const def = WEAPON_LIST.find((w) => w.id === id);
    if (def) {
      const role = def.role ? ` • ${def.role}` : '';
      this.weaponToast = { text: `[${def.slot}] ${def.name.toUpperCase()}${role}`, timer: 1.75 };
    }
  }

  autoSwitchWeapon() {
    this.voices.say('empty_ammo', { chance: 0.4 });
    const order = ['grimoire', 'mortar', 'crankgun', 'shotgun', 'crossbow', 'lantern', 'flintlock', 'hatchet'];
    for (const id of order) {
      if (!this.player.weapons.has(id)) continue;
      const def = WEAPON_LIST.find((w) => w.id === id);
      if (!def.ammoType || (this.player.ammo[def.ammoType] || 0) > 0) {
        this._switchWeapon(id);
        return;
      }
    }
  }

  addShake(amount) {
    this.shakeAmt = Math.min(12, Math.max(this.shakeAmt, amount));
  }

  addDecal(x, y, radius, abgr) {
    this.decals.push({ x, y, rSq: radius * radius, abgr });
    if (this.decals.length > 90) this.decals.shift();
  }

  showCallout(text, color = '#ffe066', duration = 1.1) {
    this.callout = { text, color, timer: duration };
  }

  addMessage(text, duration = 2.8, color = '#f5d98a') {
    this.messages.push({ text, timer: duration, color });
    if (this.messages.length > 4) this.messages.shift();
  }

  spawnParticles(x, y, z, count, abgr) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 2.8;
      this.particles.push({
        x,
        y,
        z: z + (Math.random() - 0.5) * 0.25,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 0.5 + Math.random() * 1.9,
        life: 0.28 + Math.random() * 0.34,
        size: 2.0 + Math.random() * 2.2,
        abgr,
      });
    }
  }

  getCurrentObjective() {
    if (this.level.isArena) {
      return `Survive Blood Moon Horde — Wave ${Math.max(1, this.arenaWave)}`;
    }
    const p = this.player;
    const req = this.level.requiredKeys || [];
    for (const k of req) {
      if (!p.keys.has(k)) {
        const label = k.charAt(0).toUpperCase() + k.slice(1);
        return `Find the ${label} Key in ${this.level.shortName}`;
      }
    }
    if (this.level.bossRequired) {
      const bossName = this._bossNameForEpisode(this.level.episode);
      if (!this.bossDefeated) {
        return `Confront & slay ${bossName} in ${this.level.shortName}!`;
      }
      if (this.level.episode === 1) return 'Open the Sanctuary & rescue Grandma!';
      if (this.level.episode >= 5) return 'Enter the Eclipse Portal & end the curse!';
      return `Enter the Episode ${this.level.episode + 1} Portal!`;
    }
    if (this.level.switches && this.level.switches.length > 0 && !this.level.switches.some((s) => s.activated)) {
      return 'Flip or shoot a Lever Switch to unlock the Iron Gate';
    }
    return 'Unlock the final gate & reach the Exit Portal';
  }

  _triggerDash() {
    const p = this.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;
    let forward = 0, strafe = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) forward += 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) forward -= 1;
    if (this.keysDown.has('KeyD')) strafe += 1;
    if (this.keysDown.has('KeyA')) strafe -= 1;
    if (forward === 0 && strafe === 0) forward = 1;

    const cos = Math.cos(p.angle);
    const sin = Math.sin(p.angle);
    let dx = cos * forward - sin * strafe;
    let dy = sin * forward + cos * strafe;
    const len = Math.hypot(dx, dy) || 1;
    p.dashVx = (dx / len) * 10.8;
    p.dashVy = (dy / len) * 10.8;
    p.dashStrafe = strafe;
    p.dashTimer = 0.15;
    p.dashCooldown = p.upgrades?.fury ? 0.92 : 1.35;
    this.dashFlash = 0.65;
    if (this.chillTimer > 0) {
      this.chillTimer = 0;
      this.addMessage('CLOAK DASH SHATTERED FROST CHILL!', 1.8, '#9ce8ff');
    }
    this.audio.playDash();
  }

  damageEnemy(e, amount, dirX = 0, dirY = 0, opts = {}) {
    if (!e.alive) return;
    const isInfight = !!opts.infighter;
    // Counter-Shot Critical Bonus when blasting a pouncing/mid-air enemy, OR 3D Headshot!
    let finalDmg = amount;
    const provoked = (e.provokedTimer || 0) > 0;
    // Shielded Cinder Knight blocks 65% of light frontal hitscan unless Provoked, staggered, or hit with Silver/Pierce/Explosives!
    if (!isInfight && e.shielded && !opts.armorPierce && !provoked && e.state !== 'hurt' && e.state !== 'attack') {
      finalDmg = Math.max(4, Math.round(finalDmg * 0.35));
      this.spawnParticles(e.x, e.y, (e.z || 0) + e.scale * 0.55, 7, packABGR(220, 235, 255));
      if (this.audio && typeof this.audio.playShieldClang === 'function') {
        this.audio.withSpatial(e.x, e.y, this.player, () => this.audio.playShieldClang());
      }
      if (!this._shownShieldTip) {
        this._shownShieldTip = true;
        this.addMessage('KNIGHT SHIELDED! PIERCE WITH SILVER [2], CROSSBOW [4], EXPLOSIVES OR TAUNT [T]!', 3.6, '#9ce8ff');
      }
    } else if (!isInfight && e.armored && !opts.armorPierce) {
      finalDmg = Math.max(5, Math.round(finalDmg * 0.62));
    }
    // Elemental & Tactical Counters!
    if (!isInfight && provoked) {
      finalDmg = Math.round(finalDmg * 1.25);
    }
    if (!isInfight && opts.fire && e.type === 'wraith') {
      finalDmg = Math.round(finalDmg * 1.5);
    }
    if (!isInfight && opts.explosive && e.type === 'golem') {
      finalDmg = Math.round(finalDmg * 1.4);
    }
    if (!isInfight && opts.fire && !opts.isBurnTick) {
      e.burnTimer = Math.max(e.burnTimer || 0, 3.0);
      if (!e.burnTick) e.burnTick = 0.52;
    }
    if (!isInfight && e.state === 'pounce') {
      finalDmg = Math.round(finalDmg * 1.5);
      e.state = 'hurt';
      e.stateTimer = 0.24;
      this.hitStopTimer = 0.032;
      this.addFury(18);
      this.showCallout('COUNTER-SHOT! 1.5x', '#ffe066', 1.1);
      this.voices.say('counter', { chance: 0.35 });
    } else if (!isInfight && opts.headshot) {
      // Helmeted elites (Cinder Knight / Stone Golem) deflect headshot crits unless Silver-pierced or Provoked!
      const helmetResist = e.helmeted && !opts.armorPierce && !provoked;
      const hm = helmetResist ? 1.12 : (opts.headshotMult || 1.4);
      finalDmg = Math.round(finalDmg * hm);
      if (!helmetResist) {
        this.headshotCount++;
        this.totalHeadshots++;
        this.addFury(12);
        if (!this.callout || this.callout.timer < 0.75) {
          this.showCallout(`HEADSHOT! ${hm.toFixed(1)}x`, '#ffdf6b', 0.9);
        }
      }
    }
    // Bloodlust Overdrive Life-Siphon on hit!
    if (!isInfight && !opts.isBurnTick && (this.overdriveTimer || 0) > 0 && this.siphonCooldown <= 0 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.siphonCooldown = 0.16;
    }
    e.hp -= finalDmg;
    e.alerted = true;
    if (isInfight) {
      if (!e.isBoss && opts.infighter.alive && opts.infighter.type !== e.type) {
        if (e.targetEnemy !== opts.infighter) {
          this.voices.say('monster_infight', { chance: 0.38, catCooldown: 26 });
        }
        e.targetEnemy = opts.infighter;
      }
    } else {
      e.targetEnemy = null;
    }

    const hitZ = (e.z ?? getFloorHeight(this.level, e.x, e.y)) + (e.scale || 1) * (opts.headshot ? 0.82 : 0.5);
    this.spawnParticles(e.x, e.y, hitZ, opts.headshot ? 13 : 8, packABGR(215, 22, 40));
    if (opts.headshot) {
      this.spawnParticles(e.x, e.y, hitZ, 5, packABGR(255, 225, 110));
    }
    this.addDecal(
      e.x + (Math.random() - 0.5) * 0.35,
      e.y + (Math.random() - 0.5) * 0.35,
      0.16 + Math.random() * 0.12,
      packABGR(115, 10, 22)
    );

    const len = Math.hypot(dirX, dirY) || 1;
    const kb = (e.isBoss ? 0.05 : (e.state === 'hurt' ? 0.28 : 0.18)) * (opts.kbMult || 1.0);
    const nx = e.x + (dirX / len) * kb;
    const ny = e.y + (dirY / len) * kb;
    if (isPointWalkable(this, nx, ny, e.radius, e.id, e.z ?? 0, 0.34)) {
      e.x = nx;
      e.y = ny;
    }

    if (e.hp <= 0) {
      const overkill = e.hp < -32 && !e.isBoss;
      e.alive = false;
      e.state = 'dying';
      e.stateTimer = 0.38;
      this.kills++;
      this.totalKills++;
      this.score += e.isBoss ? 2500 : e.elite ? 350 : 125;
      if (opts.backstab) this.score += 150;
      if (opts.headshot) this.score += 75;
      this.audio.withSpatial(e.x, e.y, this.player, () => this.audio.playEnemyDeath(e.isBoss));
      this.addShake(e.isBoss ? 11 : overkill ? 6.0 : 3.5);

      // Killstreak Combo & Crimson Bloodlust Siphon on player kills!
      if (!isInfight) {
        if ((this.overdriveTimer || 0) > 0 && this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 6);
          this.pickupFlash = Math.max(this.pickupFlash, 0.35);
        } else if (opts.meleeBloodlust && this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 4);
          this.pickupFlash = Math.max(this.pickupFlash, 0.28);
        }
        this.addFury(e.isBoss ? 100 : e.elite ? 34 : 20);
        this.killStreak++;
        this.killStreakTimer = 4.6;
        if (this.killStreak > this.bestStreak) this.bestStreak = this.killStreak;
        if (this.killStreak >= 2) {
          this.audio.playKillstreak(this.killStreak);
          const siphon = this.killStreak >= 5 ? 8 : this.killStreak >= 3 ? 5 : 0;
          if (siphon > 0 && this.player.hp < this.player.maxHp) {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + siphon);
            this.pickupFlash = Math.max(this.pickupFlash, 0.35);
          }
          const streakLabel = this.killStreak === 2 ? 'DOUBLE KILL!'
            : this.killStreak === 3 ? 'TRIPLE KILL! +5 HP'
            : this.killStreak === 4 ? 'WOLF SLAYER! +5 HP'
            : `BLOOD MOON RAMPAGE (${this.killStreak}x)! +8 HP`;
          this.showCallout(streakLabel, this.killStreak >= 4 ? '#ff5768' : '#ffe066', 1.25);
          if (this.killStreak >= 3) this.voices.say('streak', { chance: 0.45 });
        } else if (overkill) {
          this.hitStopTimer = 0.03;
          this.showCallout('OVERKILL!', '#ff4757', 0.95);
          this.voices.say('overkill', { chance: 0.28 });
        } else if (opts.headshot) {
          this.voices.say('headshot', { chance: 0.25 });
        }
      }

      // Violent DOOM gore splatter + physically bouncing 3D crimson gore gib chunks on Overkill / Headshots!
      this.spawnParticles(e.x, e.y, hitZ, e.isBoss ? 36 : overkill ? 28 : 16, packABGR(210, 18, 34));
      if (overkill || opts.headshot || e.isBoss) {
        const gibCount = e.isBoss ? 12 : 6;
        for (let g = 0; g < gibCount; g++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 1.6 + Math.random() * 3.1;
          this.particles.push({
            x: e.x,
            y: e.y,
            z: hitZ,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            vz: 2.2 + Math.random() * 2.1,
            life: 0.85 + Math.random() * 0.45,
            size: 3.6,
            bounce: true,
            bouncesLeft: 2,
            abgr: g % 2 === 0 ? packABGR(165, 14, 28) : packABGR(220, 26, 40),
          });
        }
      }
      this.addDecal(e.x, e.y, e.isBoss ? 0.54 : overkill ? 0.44 : 0.34, packABGR(96, 8, 18));
      this.player.faceExpr = 'grin';
      this.player.faceTimer = 0.65;

      if (e.drop) {
        this.pickups.push({
          id: Date.now() + Math.random(),
          type: e.drop,
          x: e.x,
          y: e.y,
          collected: false,
        });
      }

      if (e.isBoss) {
        this.bossDefeated = true;
        this.voices.say('boss_kill', { force: true });
        if (e.mode === 'boss_witch') {
          this.addMessage('THE CANDY WITCH IS INCINERATED! OPEN THE SANCTUM DOOR TO ENTER EPISODE 3!', 6.0, '#72f298');
        } else if (e.mode === 'boss_queen') {
          this.addMessage('THE SNOW QUEEN SHATTERS INTO ICE! ASCEND TO EPISODE 4: CLOUD KEEP!', 6.0, '#9ceeff');
        } else if (e.mode === 'boss_giant') {
          this.addMessage('THE SKY GIANT FALLS FROM THE CLOUDS! DESCEND TO EPISODE 5: ASHEN HELL!', 6.0, '#ffe278');
        } else if (e.mode === 'boss_king') {
          this.addMessage('THE ASHEN KING IS VANQUISHED! STEP THROUGH THE PORTAL TO COMPLETE THE SAGA!', 6.5, '#ff8a66');
        } else {
          this.addMessage('THE BIG BAD WOLF IS SLAIN! OPEN THE SANCTUARY DOOR TO RESCUE GRANDMA!', 6.0, '#ffe078');
        }
        const sanctumDoor = this.level.bossDoor ? this.level.doors.get(this.level.bossDoor) : null;
        if (sanctumDoor) this._openDoorPair(sanctumDoor, false);
      }
    } else {
      this.audio.withSpatial(e.x, e.y, this.player, () => this.audio.playEnemyHurt());
      if (!isInfight && !opts.isBurnTick) {
        tryEnemyEvasiveReact(this, e);
      }
      if (Math.random() < e.painChance && e.state !== 'windup') {
        e.state = 'hurt';
        e.stateTimer = 0.14;
      }
    }
  }

  damageBarrel(b, amount) {
    if (!b.alive) return;
    b.hp -= amount;
    const bz = getFloorHeight(this.level, b.x, b.y);
    this.spawnParticles(b.x, b.y, bz + 0.44, 5, packABGR(255, 165, 50));
    if (b.hp <= 0) {
      b.alive = false;
      this.triggerExplosion(b.x, b.y, 2.45, 88, bz, true);
    }
  }

  triggerExplosion(x, y, radius, damage, z = null, leaveFire = false, opts = {}) {
    const ez = z !== null ? z : getFloorHeight(this.level, x, y);
    this.audio.playExplosion();
    this.addShake(10.5);
    this.muzzleLight = Math.max(this.muzzleLight, 1.1);
    this.explosions.push({ x, y, z: ez, timer: 0.42, total: 0.42 });
    this.addDecal(x, y, 0.55, packABGR(22, 16, 18)); // permanent blast scorch mark!
    this.voices.say('explosion', { chance: 0.25 });
    this.spawnParticles(x, y, ez + 0.45, 22, packABGR(255, 130, 30));
    this.spawnParticles(x, y, ez + 0.55, 14, packABGR(255, 238, 125));
    if (leaveFire) {
      this.firePools.push({ x, y, z: ez, timer: 2.8, radius: 1.35, tick: 0 });
    }

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - x, e.y - y, ((e.z ?? 0) - ez) * 0.7);
      if (d < radius) {
        const dmg = Math.round(damage * (1 - d / (radius * 1.25)));
        this.damageEnemy(e, dmg, e.x - x, e.y - y, {
          armorPierce: true,
          explosive: true,
          fire: !!opts.fire || leaveFire,
          kbMult: opts.kbMult || 1.4,
        });
      }
    }

    for (const b of this.barrels) {
      if (!b.alive) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < radius) {
        b.hp = 0;
        b.alive = false;
        setTimeout(() => {
          if (this.mode === 'playing') this.triggerExplosion(b.x, b.y, 2.5, 85);
        }, 120);
      }
    }

    if (!opts.noSelfDmg) {
      const pd = Math.hypot(this.player.x - x, this.player.y - y, ((this.player.z || 0) - ez) * 0.7);
      if (pd < radius * 0.9) {
        const dmg = Math.round(damage * 0.5 * (1 - pd / radius));
        if (dmg > 2) this.damagePlayer(dmg, x, y, 'Blast Fire');
      }
    }
  }

  /**
   * Blood Moon Grimoire (BFG) Chain-Lightning Storm — zaps every monster with LOS within 7.8m!
   */
  triggerBfgChain(x, y, z = 0.5, range = 7.8) {
    this.addShake(11.0);
    this.pickupFlash = Math.max(this.pickupFlash, 0.75);
    this.showCallout('BLOOD MOON WRATH!', '#ff4764', 1.35);
    let hits = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < range && hasLineOfSight(this.level, x, y, e.x, e.y)) {
        this.damageEnemy(e, 105, e.x - x, e.y - y, { armorPierce: true });
        this.spawnParticles(e.x, e.y, (e.z || 0) + e.scale * 0.55, 14, packABGR(255, 62, 88));
        this.tracers.push({
          x0: x, y0: y, z0: z + 0.2,
          x1: e.x, y1: e.y, z1: (e.z || 0) + e.scale * 0.55,
          life: 0.26, steps: 14, abgr: packABGR(255, 72, 108),
        });
        hits++;
      }
    }
    if (hits > 0) this.audio.playOverdrive();
  }

  /**
   * Flip an interactive wall Lever Switch (via E interact OR shooting from afar!)
   */
  activateSwitch(mx, my) {
    if (this.level.grid[my]?.[mx] !== SWITCH_OFF_TILE) return;
    this.level.grid[my][mx] = SWITCH_ON_TILE;
    for (const sw of (this.level.switches || [])) {
      if (sw.x === mx && sw.y === my) sw.activated = true;
    }
    this.audio.playSwitch();
    this.pickupFlash = Math.max(this.pickupFlash, 0.45);
    this.addShake(3.0);
    this.showCallout('SWITCH ACTIVATED!', '#62f298', 1.25);
    let openedAny = false;
    for (const door of this.level.doors.values()) {
      if (door.lock === 'switch') {
        this._openDoorPair(door, false);
        openedAny = true;
      }
    }
    this.addMessage(openedAny ? 'LEVER FLIPPED — IRON BARRICADE GATE UNLOCKED!' : 'LEVER FLIPPED!', 3.2, '#72f298');
  }

  _getDarkObituary(sourceName) {
    const table = {
      'Bramble Wolf': 'Red became an organic, locally-sourced picnic lunch for a Bramble Wolf. Grandma never got her muffins.',
      'Hollow Huntsman': 'A Hollow Huntsman perforated Red into an ornate 19th-century gothic colander.',
      'Briar Imp': 'Red was charbroiled to a crispy medium-rare by a Briar Imp. Smells like burnt velvet and regret.',
      'Briar Reaper': 'A Briar Reaper harvested Red\'s soul and didn\'t even leave a gratuity.',
      'Werewolf Brute': 'A Werewolf Brute turned Red into a cautionary bedtime story for deeply traumatized village children.',
      'Briar Witch': 'A Briar Witch hexed Red into organic compost for her backyard nightshade garden.',
      'Gingerbread Golem': 'Red was flattened by an angry baked good. Death by high-fructose blunt trauma.',
      'Frost Wraith': 'A Frost Wraith turned Red into a seasonal crimson popsicle.',
      'Shadow Stalker': 'A Shadow Stalker skittered over Red with six legs and zero table manners.',
      'Cinder Knight': 'A Cinder Knight char-grilled Red to an iron-plated crisp.',
      'THE CANDY WITCH': 'Baba Yaga preheated the oven to 450 degrees and forgot to check Red\'s shotgun first.',
      'THE SNOW QUEEN': 'The Snow Queen turned Red into a decorative crimson ice sculpture for her foyer.',
      'THE SKY GIANT': 'Fee-Fi-Fo-Fum: Red became a flat red pancake at 30,000 feet.',
      'THE ASHEN KING': 'The Ashen King forged Red\'s cloak into a commemorative doormat for the Hellgate.',
      'Cauldron Acid': 'Red discovered the Witch\'s Mire swamp water fails every single EPA safety check.',
      'Molten Lava': 'Red learned that crimson velvet is emphatically not fire-retardant.',
      'Iron Crusher': 'Red lost an argument with a three-ton spiked iron ceiling.',
      'THE BIG BAD WOLF': 'The Big Bad Wolf ate Red, ate Grandma, and still left a two-star Yelp review complaining the cloak was chewy.',
      'Blast Fire': 'Red discovered that hugging an exploding pitch barrel voids the crimson cloak\'s lifetime warranty.',
    };
    return table[sourceName] || `Red was brutally un-alived by ${sourceName} in ${this.level.name}. Closed-casket fairy-tale ending.`;
  }

  damagePlayer(amount, srcX, srcY, sourceName = 'a Wolf') {
    if (this.mode !== 'playing') return;
    if (this.godMode) return;
    let remaining = amount;
    if ((this.wardTimer || 0) > 0) {
      remaining = Math.max(1, Math.round(remaining * 0.75));
    }
    if ((this.berserkTimer || 0) > 0) {
      remaining = Math.max(1, Math.round(remaining * 0.65));
    }
    if (this.player.armor > 0) {
      const absorbed = Math.min(this.player.armor, Math.ceil(remaining * 0.55));
      this.player.armor -= absorbed;
      remaining -= absorbed;
    }
    this.player.hp -= remaining;
    if (this.player.hp > 0 && this.player.hp <= 38) {
      this.voices.say('low_hp', { chance: 0.28, catCooldown: 30 });
    }
    this.painFlash = Math.min(1.0, this.painFlash + 0.62);
    this.addShake(5.5);
    this.audio.playPlayerHurt();

    const angleToSrc = Math.atan2(srcY - this.player.y, srcX - this.player.x);
    this.lastDamageAngle = angleToSrc;
    let diff = angleToSrc - this.player.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.player.faceExpr = diff < 0 ? 'ouch_left' : 'ouch_right';
    this.player.faceTimer = 0.45;

    if (this.player.hp <= 0) {
      this.player.hp = 0;
      if (this.level.isArena && this.arenaWave > 0) this._saveArenaWave(this.arenaWave);
      document.getElementById('gameover-reason').textContent = this.level.isArena
        ? `Red became colosseum confetti on WAVE ${Math.max(1, this.arenaWave)} (${this.kills} kills). ${this._getDarkObituary(sourceName)}`
        : this._getDarkObituary(sourceName);
      this._setMode('gameover');
      this._exitPointerLock();
    }
  }

  _openDoorPair(door, unlockMsg = false) {
    const mate = door.partner ? this.level.doors.get(door.partner) : null;
    const list = mate ? [door, mate] : [door];
    const lockName = door.lock;

    for (const d of list) {
      d.state = 'opening';
      if (d.lock) d.lock = null;
    }
    this.audio.playDoor(true);
    if (unlockMsg && lockName) {
      this.addMessage(`UNLOCKED WITH THE ${lockName.toUpperCase()} KEY!`, 2.4, '#ffe078');
    }
  }

  _interact() {
    const { player, level } = this;
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);

    for (const dist of [0.65, 1.05, 1.45, 1.85]) {
      const tx = Math.floor(player.x + dirX * dist);
      const ty = Math.floor(player.y + dirY * dist);
      if (ty < 0 || tx < 0 || ty >= level.h || tx >= level.w) continue;
      const cell = level.grid[ty][tx];

      if (isDoorTile(cell)) {
        const door = level.doors.get(`${tx},${ty}`);
        if (!door) continue;
        if (this.level.bossRequired && this.level.bossDoor && `${tx},${ty}` === this.level.bossDoor && !this.bossDefeated) {
          this.audio.playLocked();
          this.addMessage(`DEFEAT ${this._bossNameForEpisode(this.level.episode)} FIRST!`, 2.4, '#ff5b6a');
          return;
        }
        if (door.lock === 'switch') {
          this.audio.playLocked();
          this.addMessage('SEALED BY MECHANISM — FIND & FLIP OR SHOOT THE LEVER SWITCH!', 2.8, '#72f298');
          return;
        }
        if (door.lock && !player.keys.has(door.lock)) {
          this.audio.playLocked();
          this.addMessage(`LOCKED — YOU NEED THE ${door.lock.toUpperCase()} KEY!`, 2.5, '#ff6e7e');
          return;
        }
        if (door.state === 'closed' || door.state === 'closing') {
          this._openDoorPair(door, !!door.lock);
        } else if (door.state === 'open') {
          // Allow manually closing an open door if nobody is blocking it!
          const mate = door.partner ? level.doors.get(door.partner) : null;
          const list = mate ? [door, mate] : [door];
          const blocked = list.some((d) =>
            Math.hypot(player.x - (d.x + 0.5), player.y - (d.y + 0.5)) < 0.92 ||
            this.enemies.some((e) => e.alive && Math.hypot(e.x - (d.x + 0.5), e.y - (d.y + 0.5)) < 0.92)
          );
          if (!blocked) {
            for (const d of list) d.state = 'closing';
            this.audio.playDoor(false);
          }
        }
        return;
      }

      if (cell === SWITCH_OFF_TILE) {
        this.activateSwitch(tx, ty);
        return;
      }

      if (cell === 15) {
        // Wolfenstein 3D Sliding Pushwall + DOOM Lowering Secret Slab!
        const pdx = (tx + 0.5) - player.x;
        const pdy = (ty + 0.5) - player.y;
        const pushDirX = Math.abs(pdx) >= Math.abs(pdy) ? Math.sign(pdx) : 0;
        const pushDirY = Math.abs(pdy) > Math.abs(pdx) ? Math.sign(pdy) : 0;
        level.grid[ty][tx] = PUSHWALL_TILE;
        if (!level.pushwalls) level.pushwalls = new Map();
        level.pushwalls.set(`${tx},${ty}`, {
          x: tx, y: ty,
          dirX: pushDirX || 0,
          dirY: pushDirY || -1,
          progress: 0,
          revealedHalf: false,
        });
        this.secretsFound++;
        this.totalSecrets++;
        this.score += 500;
        this.audio.playPushwall();
        this.audio.playPickup('secret');
        this.addShake(4.2);
        this.pickupFlash = 0.7;
        this.player.faceExpr = 'grin';
        this.player.faceTimer = 0.9;
        const secLabel = this.level.secretName || 'SECRET PASSAGE UNCOVERED!';
        this.showCallout(secLabel, '#ffe57f', 1.75);
        this.voices.say('secret', { chance: 0.85, globalCooldown: 4.0 });
        this.addMessage(`SECRET FOUND: ${secLabel}`, 3.8, '#ffe57f');
        const sz = getFloorHeight(level, tx + 0.5, ty + 0.5);
        this.spawnParticles(tx + 0.5, ty + 0.5, sz + 0.5, 18, packABGR(190, 175, 145));
        return;
      }

      if (cell === 14) {
        if (this.level.bossRequired && !this.bossDefeated) {
          this.audio.playLocked();
          this.addMessage(`${this._bossNameForEpisode(this.level.episode)} STILL LIVES!`, 2.4, '#ff5b6a');
          return;
        }
        this._completeLevel();
        return;
      }
    }
  }

  _completeLevel() {
    this.audio.playPickup('secret');
    this.totalTime += this.levelTime;
    this._exitPointerLock();

    const totalEnemies = Math.max(1, this.enemies.length);
    const killPct = Math.round((this.kills / totalEnemies) * 100);
    const itemPct = this.totalItems > 0 ? Math.round((this.itemsCollected / this.totalItems) * 100) : 100;
    const secPct = this.level.totalSecrets > 0
      ? Math.round((this.secretsFound / this.level.totalSecrets) * 100)
      : 100;
    const rank = this._computeStageRank(killPct, secPct);
    const parTime = this.level.parTime || 150;
    const beatPar = this.levelTime <= parTime;
    if (beatPar) this.score += 2000;
    if (killPct >= 100) this.score += 1000;
    if (secPct >= 100 && this.level.totalSecrets > 0) this.score += 1000;
    this._saveBestRank(this.level.id, rank, this.levelTime, { parTime, killPct, secPct });

    if (this.levelIndex + 1 >= CAMPAIGN_COUNT) {
      document.getElementById('vic-kills').textContent = String(this.totalKills);
      document.getElementById('vic-secrets').textContent = String(this.totalSecrets);
      const vh = document.getElementById('vic-headshots');
      if (vh) vh.textContent = `${this.totalHeadshots} / ${this.totalParries}`;
      const vr = document.getElementById('vic-rank');
      if (vr) vr.textContent = `RANK ${rank}`;
      document.getElementById('vic-time').textContent = this._formatTime(this.totalTime);
      const vs = document.getElementById('vic-score');
      if (vs) vs.textContent = String(this.score);
      this._setMode('victory');
      return;
    }

    const nextMeta = getLevelMeta(this.levelIndex + 1);
    if (nextMeta && !nextMeta.isArena) {
      saveCampaignCheckpoint(this, nextMeta);
      this._refreshSaveButtons();
    }

    document.getElementById('inter-title').textContent = `${this.level.id} COMPLETE`;
    document.getElementById('inter-story').textContent = this.level.story;
    const nextBtn = document.getElementById('btn-next-level');
    if (nextBtn) {
      const epTransitions = {
        E1M9: 'ONWARD TO EPISODE 2: THE WITCH\'S MIRE',
        E2M9: 'ONWARD TO EPISODE 3: THE FROZEN SPIRE',
        E3M9: 'ONWARD TO EPISODE 4: THE CLOUD KEEP',
        E4M9: 'ONWARD TO EPISODE 5: ASHEN HELL',
      };
      nextBtn.textContent = epTransitions[this.level.id] || 'ONWARD TO NEXT STAGE';
    }
    const treasPct = this.totalTreasures > 0 ? Math.round((this.treasuresFound / this.totalTreasures) * 100) : 100;
    this._setMode('intermission');
    this._startIntermissionTally({
      killPct, kills: this.kills, totalEnemies,
      itemPct,
      treasPct, treasuresFound: this.treasuresFound, totalTreasures: this.totalTreasures,
      secPct, secretsFound: this.secretsFound, totalSecrets: this.level.totalSecrets,
      headshots: this.headshotCount, parries: this.parryCount,
      timeSec: this.levelTime, parTime, beatPar,
      score: this.score, rank,
    });
  }

  /**
   * Classic Wolfenstein 3D & DOOM Animated Ticking Intermission Tally!
   */
  _startIntermissionTally(data) {
    if (this._tallyTimerId) clearInterval(this._tallyTimerId);
    const elKills = document.getElementById('stat-kills');
    const elItems = document.getElementById('stat-items');
    const elTreas = document.getElementById('stat-treasure');
    const elSec = document.getElementById('stat-secrets');
    const elHs = document.getElementById('stat-headshots');
    const elTime = document.getElementById('stat-time');
    const elPar = document.getElementById('stat-par');
    const elScore = document.getElementById('stat-score');
    const elRank = document.getElementById('stat-rank');

    let curK = 0, curI = 0, curT = 0, curS = 0;
    let phase = 0;
    if (elKills) elKills.textContent = '0%';
    if (elItems) elItems.textContent = '0%';
    if (elTreas) elTreas.textContent = '0%';
    if (elSec) elSec.textContent = '0%';
    if (elHs) elHs.textContent = `${data.headshots} / ${data.parries}`;
    if (elTime) elTime.textContent = this._formatTime(data.timeSec);
    if (elPar) elPar.textContent = `${this._formatTime(data.parTime)}${data.beatPar ? ' ★ PAR BEATEN!' : ''}`;
    if (elScore) elScore.textContent = String(data.score);
    if (elRank) elRank.textContent = '...';

    this._finishTallyNow = () => {
      if (this._tallyTimerId) {
        clearInterval(this._tallyTimerId);
        this._tallyTimerId = null;
      }
      if (elKills) elKills.textContent = `${data.killPct}% (${data.kills}/${data.totalEnemies})`;
      if (elItems) elItems.textContent = `${data.itemPct}%`;
      if (elTreas) elTreas.textContent = data.totalTreasures > 0 ? `${data.treasPct}% (${data.treasuresFound}/${data.totalTreasures})` : '100%';
      if (elSec) elSec.textContent = `${data.secPct}% (${data.secretsFound}/${data.totalSecrets})`;
      if (elRank) elRank.textContent = `RANK ${data.rank}`;
      this.audio.playTallyStamp();
      this._finishTallyNow = null;
    };

    this._tallyTimerId = setInterval(() => {
      if (this.mode !== 'intermission') {
        clearInterval(this._tallyTimerId);
        this._tallyTimerId = null;
        this._finishTallyNow = null;
        return;
      }
      if (phase === 0) {
        curK = Math.min(data.killPct, curK + 7);
        if (elKills) elKills.textContent = `${curK}% (${data.kills}/${data.totalEnemies})`;
        this.audio.playTallyTick();
        if (curK >= data.killPct) { this.audio.playTallyStamp(); phase = 1; }
      } else if (phase === 1) {
        curI = Math.min(data.itemPct, curI + 8);
        if (elItems) elItems.textContent = `${curI}%`;
        this.audio.playTallyTick();
        if (curI >= data.itemPct) { this.audio.playTallyStamp(); phase = 2; }
      } else if (phase === 2) {
        curT = Math.min(data.treasPct, curT + 9);
        if (elTreas) elTreas.textContent = data.totalTreasures > 0 ? `${curT}% (${data.treasuresFound}/${data.totalTreasures})` : '100%';
        this.audio.playTallyTick();
        if (curT >= data.treasPct) { this.audio.playTallyStamp(); phase = 3; }
      } else if (phase === 3) {
        curS = Math.min(data.secPct, curS + 9);
        if (elSec) elSec.textContent = `${curS}% (${data.secretsFound}/${data.totalSecrets})`;
        this.audio.playTallyTick();
        if (curS >= data.secPct) {
          this.audio.playTallyStamp();
          if (elRank) elRank.textContent = `RANK ${data.rank}`;
          clearInterval(this._tallyTimerId);
          this._tallyTimerId = null;
          this._finishTallyNow = null;
        }
      }
    }, 36);
  }

  _updatePushwalls(dt) {
    const pws = this.level.pushwalls;
    if (!pws || pws.size === 0) return;
    for (const [key, pw] of pws.entries()) {
      pw.progress += dt * 0.85;
      const sz = getFloorHeight(this.level, pw.x + 0.5, pw.y + 0.5);
      if (Math.random() < dt * 22) {
        this.particles.push({
          x: pw.x + 0.5 + (Math.random() - 0.5) * 0.6,
          y: pw.y + 0.5 + (Math.random() - 0.5) * 0.6,
          z: sz + 0.15 + Math.random() * 0.7,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          vz: 0.4 + Math.random() * 0.6,
          life: 0.35, size: 2.8, abgr: packABGR(172, 160, 138),
        });
      }
      if (!pw.revealedHalf && pw.progress >= 0.55) {
        pw.revealedHalf = true;
        this._markExplored();
      }
      if (pw.progress >= 1.0) {
        this.level.grid[pw.y][pw.x] = 0;
        pws.delete(key);
        this.lightShafts = this._buildLightShafts();
        this._markExplored();
      }
    }
  }

  _formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _updateDoors(dt) {
    let anyJustRevealed = false;
    for (const door of this.level.doors.values()) {
      if (door.state === 'opening') {
        door.open += dt * 1.95;
        if (!door.everOpened && door.open >= 0.3) {
          door.everOpened = true;
          anyJustRevealed = true;
        }
        if (door.open >= 1) {
          door.open = 1;
          door.state = 'open';
          door.timer = 6.5;
        }
      } else if (door.state === 'open') {
        door.timer -= dt;
        const mate = door.partner ? this.level.doors.get(door.partner) : null;
        const pair = mate ? [door, mate] : [door];
        const blocked = pair.some((d) =>
          Math.hypot(this.player.x - (d.x + 0.5), this.player.y - (d.y + 0.5)) < 0.98 ||
          this.enemies.some((e) => e.alive && Math.hypot(e.x - (d.x + 0.5), e.y - (d.y + 0.5)) < 0.98)
        );
        if (door.timer <= 0 && !blocked) {
          for (const d of pair) d.state = 'closing';
          this.audio.playDoor(false);
        }
      } else if (door.state === 'closing') {
        const mate = door.partner ? this.level.doors.get(door.partner) : null;
        const pair = mate ? [door, mate] : [door];
        const blocked = pair.some((d) =>
          Math.hypot(this.player.x - (d.x + 0.5), this.player.y - (d.y + 0.5)) < 0.95 ||
          this.enemies.some((e) => e.alive && Math.hypot(e.x - (d.x + 0.5), e.y - (d.y + 0.5)) < 0.95)
        );
        if (blocked) {
          for (const d of pair) d.state = 'opening';
          this.audio.playDoor(true);
          continue;
        }
        door.open -= dt * 1.45;
        if (door.open <= 0) {
          door.open = 0;
          door.state = 'closed';
        }
      }
    }
    if (anyJustRevealed) {
      this.lightShafts = this._buildLightShafts();
      this._markExplored();
      // Surprise blind-room ambush dark quip when enemies lurk right behind a newly opened door!
      const ambushed = this.enemies.some((e) =>
        e.alive && !e.alerted && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 7.5 &&
        this.level.explored[Math.floor(e.y)]?.[Math.floor(e.x)]
      );
      if (ambushed) this.voices.say('door_ambush', { chance: 0.35, catCooldown: 24 });
    }
  }

  /**
   * Real-time DOOM/Build-Engine Moving Stone Lifts & Rising Platforms!
   * Smoothly animates level.floorHGrid live every frame while carrying Red & enemies!
   */
  _updateLifts(dt) {
    const lifts = this.level.lifts;
    if (!lifts || lifts.length === 0) return;
    const p = this.player;
    const pmx = Math.floor(p.x);
    const pmy = Math.floor(p.y);

    for (const lf of lifts) {
      const cx = (lf.x0 + lf.x1 + 1) * 0.5;
      const cy = (lf.y0 + lf.y1 + 1) * 0.5;
      const playerOn = pmx >= lf.x0 && pmx <= lf.x1 && pmy >= lf.y0 && pmy <= lf.y1;

      if (!lf.autoCycle && lf.state === 'low' && playerOn) {
        lf.state = 'rising';
        this.audio.withSpatial(cx, cy, p, () => this.audio.playLift(true));
      }

      if (lf.state === 'rising') {
        lf.curH += lf.speed * dt;
        if (lf.curH >= lf.highH) {
          lf.curH = lf.highH;
          lf.state = 'high';
          lf.waitTimer = lf.dwell;
        }
      } else if (lf.state === 'high') {
        lf.waitTimer -= dt;
        if (lf.waitTimer <= 0) {
          lf.state = 'lowering';
          this.audio.withSpatial(cx, cy, p, () => this.audio.playLift(false));
        }
      } else if (lf.state === 'lowering') {
        lf.curH -= lf.speed * dt;
        if (lf.curH <= lf.lowH) {
          lf.curH = lf.lowH;
          lf.state = 'low';
          lf.waitTimer = lf.autoCycle ? lf.dwell : 0;
        }
      } else if (lf.state === 'low' && lf.autoCycle) {
        lf.waitTimer -= dt;
        if (lf.waitTimer <= 0) {
          lf.state = 'rising';
          this.audio.withSpatial(cx, cy, p, () => this.audio.playLift(true));
        }
      }

      for (let y = lf.y0; y <= lf.y1; y++) {
        for (let x = lf.x0; x <= lf.x1; x++) {
          this.level.floorHGrid[y][x] = lf.curH;
        }
      }
      // Lock grounded player smoothly to rising lift floor so elevator rides feel rock-solid!
      if (playerOn && p.onGround) {
        p.z = lf.curH;
      }
    }
  }

  /**
   * Real-time 1993 DOOM Spiked Iron Crusher Ceilings!
   * Animates ceilHGrid dynamically & crushes monsters or careless players underneath!
   */
  _updateCrushers(dt) {
    const crushers = this.level.crushers;
    if (!crushers || crushers.length === 0) return;
    const p = this.player;
    const pmx = Math.floor(p.x);
    const pmy = Math.floor(p.y);

    for (const cr of crushers) {
      const cx = (cr.x0 + cr.x1 + 1) * 0.5;
      const cy = (cr.y0 + cr.y1 + 1) * 0.5;
      if (cr.waitTimer > 0) {
        cr.waitTimer -= dt;
      } else if (cr.state === 'lowering') {
        cr.curH -= cr.speed * dt;
        if (cr.curH <= cr.lowH) {
          cr.curH = cr.lowH;
          cr.state = 'rising';
          cr.waitTimer = cr.dwell * 0.55;
          this.audio.withSpatial(cx, cy, p, () => this.audio.playCrusherThud());
          if (Math.hypot(cx - p.x, cy - p.y) < 7.0) this.addShake(3.2);
        }
      } else {
        cr.curH += cr.speed * 0.72 * dt;
        if (cr.curH >= cr.highH) {
          cr.curH = cr.highH;
          cr.state = 'lowering';
          cr.waitTimer = cr.dwell;
        }
      }

      for (let y = cr.y0; y <= cr.y1; y++) {
        for (let x = cr.x0; x <= cr.x1; x++) {
          this.level.ceilHGrid[y][x] = cr.curH;
        }
      }

      // Crush enemies caught underneath!
      for (const e of this.enemies) {
        if (!e.alive || e.isBoss) continue;
        const ex = Math.floor(e.x), ey = Math.floor(e.y);
        if (ex >= cr.x0 && ex <= cr.x1 && ey >= cr.y0 && ey <= cr.y1) {
          if (cr.curH <= (e.z || 0) + 0.65) {
            this.damageEnemy(e, 999, 0, 0, { armorPierce: true });
            this.showCallout('CRUSHED!', '#ff6e42', 1.0);
          }
        }
      }

      // Crush player if standing beneath a descending iron crusher!
      if (pmx >= cr.x0 && pmx <= cr.x1 && pmy >= cr.y0 && pmy <= cr.y1) {
        const headroom = 0.68 - (p.crouch || 0) * 0.22;
        if (cr.curH <= (p.z || 0) + headroom) {
          if (this.hazardTimer <= 0) {
            this.damagePlayer(22, cx, cy, 'Iron Crusher');
            this.hazardTimer = 0.45;
          }
          cr.state = 'rising';
        }
      }
    }
  }

  /**
   * Glowing Teleport Rune Pads (with classic DOOM Telefrag!) & Acid/Lava Hazard Floors!
   */
  _updateTeleportersAndHazards(dt) {
    const p = this.player;
    const pmx = Math.floor(p.x);
    const pmy = Math.floor(p.y);
    if (this.teleCooldown > 0) this.teleCooldown = Math.max(0, this.teleCooldown - dt);
    if (this.hazardTimer > 0) this.hazardTimer = Math.max(0, this.hazardTimer - dt);

    // 1. Teleport Rune Pads!
    if (this.teleCooldown <= 0 && this.level.teleporters && this.level.teleporters.length > 0) {
      for (const tp of this.level.teleporters) {
        if (pmx === tp.x && pmy === tp.y && p.onGround) {
          this.spawnParticles(p.x, p.y, (p.z || 0) + 0.5, 16, packABGR(195, 72, 245));
          p.x = tp.destX;
          p.y = tp.destY;
          p.z = getFloorHeight(this.level, p.x, p.y);
          p.vz = 0;
          if (tp.destAngle !== undefined) p.angle = tp.destAngle;
          this.teleCooldown = 1.35;
          this.teleFlash = 0.85;
          this.addShake(4.0);
          this.audio.playTeleport();
          this.spawnParticles(p.x, p.y, p.z + 0.5, 18, packABGR(82, 245, 165));
          this._markExplored();
          // Classic DOOM Telefrag!
          for (const e of this.enemies) {
            if (!e.alive || e.isBoss) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) < 0.92) {
              this.damageEnemy(e, 999, 0, 0, { armorPierce: true });
              this.showCallout('TELEFRAGGED!', '#d882ff', 1.35);
            }
          }
          break;
        }
      }
    }

    // 2. Acid Bog (floor === 4) & Molten Lava (floor === 5) Hazard Floors!
    // Ironbark Warding Boots grant full immunity to Acid & Lava!
    if (p.onGround && (this.wardTimer || 0) <= 0 && pmy >= 0 && pmx >= 0 && pmy < this.level.h && pmx < this.level.w) {
      const fc = this.level.floorGrid[pmy][pmx];
      if ((fc === 4 || fc === 5) && this.hazardTimer <= 0) {
        const isLava = fc === 5;
        this.damagePlayer(isLava ? 12 : 7, p.x, p.y, isLava ? 'Molten Lava' : 'Cauldron Acid');
        this.audio.playHazardBurn();
        this.hazardTimer = isLava ? 0.72 : 0.85;
      }
    }
  }

  /**
   * Endless Blood Moon Horde Arena Wave Director!
   */
  _updateArena(dt) {
    if (!this.level.isArena) return;
    const aliveCnt = this.enemies.reduce((acc, e) => acc + (e.alive ? 1 : 0), 0);
    if (aliveCnt > 0) return;

    if (this.arenaInterTimer <= 0) {
      if (this.arenaWave > 0) {
        this._saveArenaWave(this.arenaWave);
        this.audio.playPickup('secret');
        this.showCallout(`WAVE ${this.arenaWave} CLEARED!`, '#ffe275', 1.5);
        this.addMessage(`WAVE ${this.arenaWave} CLEARED! RESTOCKING ARENA...`, 3.2, '#ffe078');
        this._restockArena();
      }
      this.arenaInterTimer = 3.8;
      return;
    }

    this.arenaInterTimer -= dt;
    if (this.arenaInterTimer <= 0) {
      this.arenaWave++;
      this._spawnArenaWave(this.arenaWave);
    }
  }

  _restockArena() {
    for (const bc of this.level.arenaBarrels) {
      const exists = this.barrels.some((b) => b.alive && Math.hypot(b.x - bc.x, b.y - bc.y) < 0.8);
      if (!exists) this.barrels.push({ id: Date.now() + Math.random(), x: bc.x, y: bc.y, hp: 45, alive: true });
    }
    for (const pr of this.level.props) {
      if ((pr.type === 'pumpkin' || pr.type === 'urn') && pr.broken) {
        pr.broken = false;
        if (pr.type === 'urn') pr.solid = true;
      }
    }
    const artTypes = ['art_repulsion', 'art_flechette', 'art_flask', 'art_tome'];
    const waveArt = artTypes[(this.arenaWave - 1) % artTypes.length];
    const drops = [
      { type: 'medkit_basket', x: 2.5, y: 2.5 },
      { type: 'ammo_shells', x: 16.5, y: 2.5 },
      { type: 'ammo_bolts', x: 2.5, y: 16.5 },
      { type: 'ammo_embers', x: 16.5, y: 16.5 },
      { type: waveArt, x: 9.5, y: 5.5 },
    ];
    for (const d of drops) {
      const has = this.pickups.some((p) => !p.collected && Math.hypot(p.x - d.x, p.y - d.y) < 0.9);
      if (!has) this.pickups.push({ id: Date.now() + Math.random(), ...d, collected: false });
    }
  }

  _spawnArenaWave(wave) {
    const diff = DIFFICULTIES[this.difficulty];
    this.audio.playWaveHorn();
    this.showCallout(`WAVE ${wave} — BLOOD MOON RISES!`, '#ff5266', 1.65);
    this.addMessage(`WAVE ${wave} BEGINS!`, 2.6, '#ff8a96');
    if (wave >= 2 && wave % 2 === 0) this.voices.say('arena_wave', { chance: 0.75 });

    if (wave === 2 && !this.player.weapons.has('crossbow')) {
      this.pickups.push({ id: Date.now() + 1, type: 'weapon_crossbow', x: 9.5, y: 9.5, collected: false });
      this.addMessage('CRIMSON CROSSBOW SPAWNED ON THE CENTRAL ALTAR!', 3.2, '#ffe078');
    } else if (wave === 3 && !this.player.weapons.has('lantern')) {
      this.pickups.push({ id: Date.now() + 2, type: 'weapon_lantern', x: 9.5, y: 9.5, collected: false });
      this.addMessage('SUNFIRE LANTERN SPAWNED ON THE CENTRAL ALTAR!', 3.2, '#ffe078');
    } else if (wave === 4 && !this.player.weapons.has('crankgun')) {
      this.pickups.push({ id: Date.now() + 3, type: 'weapon_crankgun', x: 9.5, y: 9.5, collected: false });
      this.addMessage('SILVER CRANK-GUN SPAWNED ON THE CENTRAL ALTAR!', 3.2, '#ffe078');
    } else if (wave === 5 && !this.player.weapons.has('mortar')) {
      this.pickups.push({ id: Date.now() + 4, type: 'weapon_mortar', x: 9.5, y: 9.5, collected: false });
      this.addMessage('BRIMSTONE MORTAR SPAWNED ON THE CENTRAL ALTAR!', 3.2, '#ffe078');
    } else if (wave === 6 && !this.player.weapons.has('grimoire')) {
      this.pickups.push({ id: Date.now() + 5, type: 'weapon_grimoire', x: 9.5, y: 9.5, collected: false });
      this.addMessage('BLOOD MOON GRIMOIRE SPAWNED ON THE CENTRAL ALTAR!', 3.4, '#ff6a80');
    }

    const roster = [];
    const total = Math.min(16, 4 + wave * 2);
    for (let i = 0; i < total; i++) {
      const r = Math.random();
      if (wave === 1) roster.push(r < 0.55 ? 'wolf' : r < 0.85 ? 'huntsman' : 'stalker');
      else if (wave === 2) roster.push(r < 0.3 ? 'wolf' : r < 0.55 ? 'huntsman' : r < 0.8 ? 'imp' : 'stalker');
      else if (wave === 3) roster.push(r < 0.22 ? 'stalker' : r < 0.44 ? 'huntsman' : r < 0.65 ? 'witch' : r < 0.85 ? 'reaper' : 'wraith');
      else roster.push(r < 0.14 ? 'stalker' : r < 0.28 ? 'witch' : r < 0.44 ? 'wraith' : r < 0.6 ? 'reaper' : r < 0.76 ? 'knight' : r < 0.9 ? 'golem' : 'werewolf');
    }
    if (wave % 4 === 0) roster.push(wave % 8 === 0 ? 'golem' : 'werewolf');

    if (this.enemies.length > 26) {
      this.enemies = this.enemies.filter((e) => e.alive);
    }

    const spawns = this.level.arenaSpawns
      .slice()
      .sort((a, b) => Math.hypot(b.x - this.player.x, b.y - this.player.y) - Math.hypot(a.x - this.player.x, a.y - this.player.y));

    const waveScale = {
      enemyHp: diff.enemyHp * (1 + (wave - 1) * 0.08),
      enemyDamage: diff.enemyDamage * (1 + (wave - 1) * 0.05),
      enemySpeed: diff.enemySpeed * Math.min(1.32, 1 + (wave - 1) * 0.04),
      projSpeed: diff.projSpeed || 1.0,
      fireRate: diff.fireRate || 1.0,
      leadMult: diff.leadMult || 1.0,
      painMult: diff.painMult || 1.0,
      alertRadius: diff.alertRadius || 6.5,
      respawnTime: 0,
    };

    for (let i = 0; i < roster.length; i++) {
      const sp = spawns[i % Math.min(6, spawns.length)];
      const jx = sp.x + (Math.random() - 0.5) * 0.8;
      const jy = sp.y + (Math.random() - 0.5) * 0.8;
      const inst = createEnemyInstance({ id: Date.now() + i * 17 + Math.random(), type: roster[i], x: jx, y: jy }, waveScale, this.level);
      inst.alerted = true;
      inst.state = 'chase';
      this.enemies.push(inst);
      this.spawnParticles(jx, jy, getFloorHeight(this.level, jx, jy) + 0.5, 10, packABGR(255, 52, 72));
    }
  }

  _updatePickups() {
    const { player } = this;
    const diffCfg = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    const ammoMult = diffCfg.ammoMult;
    const healMult = diffCfg.healMult || 1.0;
    const maxAmmo = this._getMaxAmmo();

    for (const pk of this.pickups) {
      if (pk.collected) continue;
      if (Math.hypot(pk.x - player.x, pk.y - player.y) > 0.68) continue;
      const pkZ = getFloorHeight(this.level, pk.x, pk.y);
      if (Math.abs((player.z || 0) - pkZ) > 0.95) continue;

      let used = false;
      let msg = '';
      let snd = 'item';

      switch (pk.type) {
        case 'medkit_basket':
          if (player.hp < player.maxHp) {
            const wasLow = player.hp <= 70;
            const healAmt = Math.max(12, Math.round(25 * healMult));
            player.hp = Math.min(player.maxHp, player.hp + healAmt);
            msg = `PICKED UP PICNIC BASKET (+${healAmt} HEALTH)`;
            if (wasLow) this.voices.say('medkit_heal', { chance: 0.22 });
            used = true;
          }
          break;
        case 'apple_potion':
          if (player.hp < player.maxHp) {
            const wasLow = player.hp <= 65;
            const healAmt = Math.max(6, Math.round(12 * healMult));
            player.hp = Math.min(player.maxHp, player.hp + healAmt);
            msg = `ATE HEART APPLE (+${healAmt} HEALTH)`;
            if (wasLow) this.voices.say('medkit_heal', { chance: 0.16 });
            used = true;
          }
          break;
        case 'armor_cloak':
          if (player.armor < player.maxArmor) {
            player.armor = Math.min(player.maxArmor, player.armor + 50);
            msg = 'DONNED SILVER-LINED CRIMSON CLOAK (+50 ARMOR)';
            used = true;
          }
          break;
        case 'ammo_shells':
          if (player.ammo.shells < maxAmmo.shells) {
            const amt = Math.round(8 * ammoMult);
            player.ammo.shells = Math.min(maxAmmo.shells, player.ammo.shells + amt);
            msg = `SILVER BUCKSHOT (+${amt} SHOT)`;
            used = true;
          }
          break;
        case 'ammo_bolts':
          if (player.ammo.bolts < maxAmmo.bolts) {
            const amt = Math.round(14 * ammoMult);
            player.ammo.bolts = Math.min(maxAmmo.bolts, player.ammo.bolts + amt);
            msg = `SILVER CROSSBOW QUIVER (+${amt} BOLTS)`;
            used = true;
          }
          break;
        case 'ammo_embers':
          if (player.ammo.embers < maxAmmo.embers) {
            const amt = Math.round(4 * ammoMult);
            player.ammo.embers = Math.min(maxAmmo.embers, player.ammo.embers + amt);
            msg = `SUNFIRE EMBER FLASK (+${amt} EMBERS)`;
            used = true;
          }
          break;
        case 'weapon_shotgun': {
          const hadShotgun = player.weapons.has('shotgun');
          player.weapons.add('shotgun');
          player.ammo.shells = Math.min(maxAmmo.shells, player.ammo.shells + 10);
          if (!hadShotgun) this._switchWeapon('shotgun');
          msg = 'GOT HUNTSMAN\'S DOUBLE-BARREL SHOTGUN! [3]';
          snd = 'weapon';
          player.faceExpr = 'grin';
          player.faceTimer = 1.0;
          if (!hadShotgun) this.voices.say('weapon_shotgun', { force: true });
          used = true;
          break;
        }
        case 'weapon_crossbow': {
          const hadCrossbow = player.weapons.has('crossbow');
          player.weapons.add('crossbow');
          player.ammo.bolts = Math.min(maxAmmo.bolts, player.ammo.bolts + 24);
          if (!hadCrossbow) this._switchWeapon('crossbow');
          msg = 'GOT CRIMSON REPEATER CROSSBOW! [4]';
          snd = 'weapon';
          player.faceExpr = 'grin';
          player.faceTimer = 1.0;
          if (!hadCrossbow) this.voices.say('weapon_crossbow', { force: true });
          used = true;
          break;
        }
        case 'weapon_lantern': {
          const hadLantern = player.weapons.has('lantern');
          player.weapons.add('lantern');
          player.ammo.embers = Math.min(maxAmmo.embers, player.ammo.embers + 8);
          if (!hadLantern) this._switchWeapon('lantern');
          msg = 'GOT WOLFBANE SUNFIRE LANTERN! [5]';
          snd = 'weapon';
          player.faceExpr = 'grin';
          player.faceTimer = 1.0;
          if (!hadLantern) this.voices.say('weapon_lantern', { force: true });
          used = true;
          break;
        }
        case 'weapon_crankgun': {
          const had = player.weapons.has('crankgun');
          player.weapons.add('crankgun');
          player.ammo.bolts = Math.min(maxAmmo.bolts, player.ammo.bolts + 40);
          if (!had) this._switchWeapon('crankgun');
          msg = 'GOT SILVER ROTARY CRANK-GUN! [6]';
          snd = 'weapon';
          player.faceExpr = 'grin';
          player.faceTimer = 1.0;
          if (!had) { this.showCallout('SILVER CRANK-GUN!', '#ffe275', 1.4); this.voices.say('weapon_crossbow', { force: true }); }
          used = true;
          break;
        }
        case 'weapon_mortar': {
          const had = player.weapons.has('mortar');
          player.weapons.add('mortar');
          player.ammo.embers = Math.min(maxAmmo.embers, player.ammo.embers + 8);
          if (!had) this._switchWeapon('mortar');
          msg = 'GOT ALCHEMICAL BRIMSTONE MORTAR! [7]';
          snd = 'weapon';
          player.faceExpr = 'grin';
          player.faceTimer = 1.0;
          if (!had) { this.showCallout('BRIMSTONE MORTAR!', '#ff9838', 1.4); this.voices.say('weapon_shotgun', { force: true }); }
          used = true;
          break;
        }
        case 'weapon_grimoire': {
          const had = player.weapons.has('grimoire');
          player.weapons.add('grimoire');
          player.ammo.embers = Math.min(maxAmmo.embers, player.ammo.embers + 12);
          if (!had) this._switchWeapon('grimoire');
          msg = 'GOT BLOOD MOON GRIMOIRE (BFG)! [8]';
          snd = 'weapon';
          player.faceExpr = 'grin';
          player.faceTimer = 1.2;
          if (!had) { this.showCallout('BLOOD MOON GRIMOIRE!', '#ff4764', 1.6); this.voices.say('weapon_lantern', { force: true }); }
          used = true;
          break;
        }
        case 'key_brass':
          player.keys.add('brass');
          msg = 'PICKED UP THE BRASS BRIDGE KEY!';
          snd = 'key';
          used = true;
          this._triggerAmbush('brass');
          break;
        case 'key_silver':
          player.keys.add('silver');
          msg = 'PICKED UP THE SILVER CRYPT KEY!';
          snd = 'key';
          used = true;
          this._triggerAmbush('silver');
          break;
        case 'key_ruby':
          player.keys.add('ruby');
          msg = 'PICKED UP THE RUBY MANOR KEY!';
          snd = 'key';
          used = true;
          this._triggerAmbush('ruby');
          break;
        case 'soulsphere': {
          const cap = player.maxHp + 100;
          if (player.hp < cap) {
            player.hp = Math.min(cap, player.hp + 100);
            msg = `GRANDMA'S GOLDEN RELIC! (+100 SUPERCHARGE HP)`;
            snd = 'secret';
            this.score += 500;
            this.showCallout(`SOUL OVERCHARGE! ${cap}%`, '#ffe275', 1.45);
            player.faceExpr = 'grin';
            player.faceTimer = 1.2;
            used = true;
          }
          break;
        }
        case 'upgrade_bandolier': {
          if (!player.upgrades) player.upgrades = { bandolier: false, vitality: false, fury: false };
          player.upgrades.bandolier = true;
          const newMax = this._getMaxAmmo();
          player.ammo.shells = Math.min(newMax.shells, player.ammo.shells + 24);
          player.ammo.bolts = Math.min(newMax.bolts, player.ammo.bolts + 45);
          player.ammo.embers = Math.min(newMax.embers, player.ammo.embers + 10);
          msg = 'PERMANENT RELIC: SILVER BANDOLIER (+50% MAX AMMO CAPACITY!)';
          snd = 'secret';
          this.score += 1000;
          this.addShake(5.5);
          this.showCallout('RELIC: +50% MAX AMMO!', '#ffe275', 1.9);
          player.faceExpr = 'grin';
          player.faceTimer = 1.5;
          used = true;
          break;
        }
        case 'upgrade_vitality': {
          if (!player.upgrades) player.upgrades = { bandolier: false, vitality: false, fury: false };
          player.upgrades.vitality = true;
          player.maxHp = 125;
          player.maxArmor = 125;
          player.hp = Math.max(player.hp, 125);
          player.armor = Math.min(125, player.armor + 50);
          msg = 'PERMANENT RELIC: CRIMSON VELVET LINING (+25 MAX HP & ARMOR!)';
          snd = 'secret';
          this.score += 1000;
          this.addShake(5.5);
          this.showCallout('RELIC: +25 MAX HP & ARMOR!', '#ff6e82', 1.9);
          player.faceExpr = 'grin';
          player.faceTimer = 1.5;
          used = true;
          break;
        }
        case 'upgrade_fury': {
          if (!player.upgrades) player.upgrades = { bandolier: false, vitality: false, fury: false };
          player.upgrades.fury = true;
          this.fury = 100;
          msg = 'PERMANENT RELIC: BLOOD-MOON IDOL (+50% FURY GAIN & FAST DASH!)';
          snd = 'secret';
          this.score += 1000;
          this.addShake(5.5);
          this.showCallout('RELIC: +50% FURY & FAST DASH!', '#ff4764', 1.9);
          player.faceExpr = 'grin';
          player.faceTimer = 1.5;
          used = true;
          break;
        }
        case 'berserk':
          player.hp = Math.max(player.hp, 100);
          this.berserkTimer = 30.0;
          this._switchWeapon('hatchet');
          msg = 'DRANK BERSERK BLOOD ELIXIR! (100 HP + 4x HATCHET FURY!)';
          snd = 'secret';
          this.score += 300;
          this.showCallout('BERSERK! 4x AXE FURY', '#ff475a', 1.55);
          player.faceExpr = 'angry';
          player.faceTimer = 1.4;
          used = true;
          break;
        case 'treasure':
          this.treasuresFound++;
          this.score += 500;
          msg = 'CLAIMED ROYAL FAIRY-TALE TREASURE! (+500 SCORE)';
          snd = 'treasure';
          used = true;
          break;
        case 'art_flask':
        case 'art_repulsion':
        case 'art_flechette':
        case 'art_ward':
        case 'art_tome': {
          const artId = pk.type.replace('art_', '');
          if (giveArtifact(this, artId, 1)) {
            const adef = ARTIFACT_DEFS[artId];
            msg = `STASHED ${adef.name.toUpperCase()} ([Z] USE, [ / ] CYCLE)`;
            snd = 'key';
            this.score += 150;
            used = true;
          }
          break;
        }
      }

      if (used) {
        pk.collected = true;
        this.itemsCollected++;
        this.pickupFlash = 0.65;
        if (snd === 'treasure') this.audio.playTreasure();
        else this.audio.playPickup(snd);
        this.addMessage(msg, 2.8, snd === 'weapon' || snd === 'key' || snd === 'treasure' || snd === 'secret' ? '#ffe078' : '#e8dec8');
        if (pk.type.startsWith('upgrade_') && !this.level.isArena) {
          saveCampaignCheckpoint(this);
        }
      }
    }
  }

  _updateInteractPrompt() {
    const { player, level } = this;
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    this.interactPrompt = '';

    for (const dist of [0.65, 1.05, 1.45, 1.85]) {
      const tx = Math.floor(player.x + dirX * dist);
      const ty = Math.floor(player.y + dirY * dist);
      if (ty < 0 || tx < 0 || ty >= level.h || tx >= level.w) continue;
      const cell = level.grid[ty][tx];

      if (isDoorTile(cell)) {
        const door = level.doors.get(`${tx},${ty}`);
        if (door && door.open < 0.35) {
          if (this.level.bossRequired && this.level.bossDoor && `${tx},${ty}` === this.level.bossDoor && !this.bossDefeated) {
            this.interactPrompt = `SLAY ${this._bossNameForEpisode(this.level.episode)} TO OPEN`;
          } else if (door.lock === 'switch') {
            this.interactPrompt = 'SEALED — FLIP OR SHOOT THE LEVER SWITCH';
          } else if (door.lock && !player.keys.has(door.lock)) {
            this.interactPrompt = `LOCKED — REQUIRES ${door.lock.toUpperCase()} KEY`;
          } else {
            this.interactPrompt = '[E] OPEN DOOR';
          }
          return;
        }
      } else if (cell === SWITCH_OFF_TILE) {
        this.interactPrompt = '[E] OR SHOOT TO FLIP LEVER SWITCH';
        return;
      } else if (cell === 14) {
        if (this.level.bossRequired && !this.bossDefeated) {
          this.interactPrompt = `${this._bossNameForEpisode(this.level.episode)} BLOCKS THE PORTAL`;
        } else if (this.level.id === 'E1M9') {
          this.interactPrompt = '[E] RESCUE GRANDMA & ENTER EPISODE 2';
        } else if (this.level.id === 'E2M9') {
          this.interactPrompt = '[E] ASCEND TO EPISODE 3: FROZEN SPIRE';
        } else if (this.level.id === 'E3M9') {
          this.interactPrompt = '[E] ASCEND TO EPISODE 4: CLOUD KEEP';
        } else if (this.level.id === 'E4M9') {
          this.interactPrompt = '[E] DESCEND TO EPISODE 5: ASHEN HELL';
        } else if (this.levelIndex >= CAMPAIGN_COUNT - 1) {
          this.interactPrompt = '[E] COMPLETE THE 5-EPISODE SAGA';
        } else {
          this.interactPrompt = '[E] ENTER NEXT STAGE';
        }
        return;
      } else if (cell === 15) {
        this.interactPrompt = '[E] PUSH CRACKED RUNE WALL';
        return;
      }
    }
  }

  /**
   * True Line-of-Sight Automap & Radar exploration:
   * Reveals ONLY tiles visible without passing through solid walls or CLOSED doors!
   * You never know what lies behind a closed door until you open it.
   */
  _markExplored() {
    const { player, level } = this;
    const ox = player.x;
    const oy = player.y;
    const sx = Math.floor(ox);
    const sy = Math.floor(oy);
    if (sy >= 0 && sy < level.h && sx >= 0 && sx < level.w) {
      level.explored[sy][sx] = 1;
    }

    const rays = 64;
    const maxDist = 7.5;
    const step = 0.22;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      for (let d = step; d <= maxDist; d += step) {
        const mx = Math.floor(ox + dx * d);
        const my = Math.floor(oy + dy * d);
        if (my < 0 || mx < 0 || my >= level.h || mx >= level.w) break;
        level.explored[my][mx] = 1;
        const cell = level.grid[my][mx];
        if (cell === 0 || isSeeThroughWall(cell)) continue;
        if (isDoorTile(cell)) {
          const door = level.doors.get(`${mx},${my}`);
          if (door && door.open > 0.35) continue;
        }
        // Solid wall or closed door blocks vision — never reveal tiles behind it!
        break;
      }
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    const turnSpeed = 2.45;
    if (this.keysDown.has('ArrowLeft')) p.angle -= turnSpeed * dt;
    if (this.keysDown.has('ArrowRight')) p.angle += turnSpeed * dt;

    // Keyboard vertical pitch look (PageUp/U look up, PageDown/J look down)
    const pitchSpeed = 1.45;
    if (this.keysDown.has('PageUp') || this.keysDown.has('KeyU')) {
      p.pitch = Math.min(0.52, p.pitch + pitchSpeed * dt);
    }
    if (this.keysDown.has('PageDown') || this.keysDown.has('KeyJ')) {
      p.pitch = Math.max(-0.52, p.pitch - pitchSpeed * dt);
    }

    // Crouch (hold C or Left Ctrl — ducks Red behind low parapets & crawls through tight subterranean root-tunnels!)
    const curGndZ = getFloorHeight(this.level, p.x, p.y);
    const curCeilZ = getCeilHeight(this.level, p.x, p.y);
    const forcedCrouch = curCeilZ !== null && (curCeilZ - curGndZ) < 0.78;
    const wantCrouch = forcedCrouch || this.keysDown.has('KeyC') || this.keysDown.has('ControlLeft');
    const targetCrouch = wantCrouch ? 1 : 0;
    p.crouch += (targetCrouch - p.crouch) * Math.min(1, dt * 14);
    const playerHeadroom = p.crouch > 0.35 ? 0.48 : 0.72;

    const cos = Math.cos(p.angle);
    const sin = Math.sin(p.angle);
    let forward = 0, strafe = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) forward += 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) forward -= 1;
    if (this.keysDown.has('KeyD')) strafe += 1;
    if (this.keysDown.has('KeyA')) strafe -= 1;

    // Authentic 1993 DOOM Always-Run Momentum, Friction, SR40 Strafe-Run Boost & Smooth Corner-Bevel Wall Sliding!
    // Shift / X is cleanly dedicated to Cloak Dash (never steals sprint!); hold Alt to precision-walk ledges!
    let wishX = cos * forward - sin * strafe;
    let wishY = sin * forward + cos * strafe;
    const wishMag = Math.hypot(wishX, wishY);
    const slowWalk = !wantCrouch && (this.keysDown.has('AltLeft') || this.keysDown.has('AltRight'));
    const odSpeed = this.overdriveTimer > 0 ? 1.3 : 1.0;
    const chillMult = (this.chillTimer || 0) > 0 ? 0.65 : 1.0;
    // Classic DOOM strafe-running bonus (+12%) when combining forward + strafe!
    const srBonus = (forward !== 0 && strafe !== 0) ? 1.12 : 1.0;
    const maxSpeed = (wantCrouch ? 2.35 : (slowWalk ? 2.65 : 4.55)) * odSpeed * chillMult * srBonus;

    const curFloorCode = this.level.floorGrid?.[Math.floor(p.y)]?.[Math.floor(p.x)] || 0;
    const onIce = p.onGround && curFloorCode === 6 && (this.wardTimer || 0) <= 0;
    this.onSlickIce = onIce;
    const accel = onIce ? 9.5 : (p.onGround ? 30.0 : 11.0);
    const fric = onIce ? 2.4 : (p.onGround ? 11.5 : 2.2);
    if (wishMag > 0.01) {
      const wx = (wishX / wishMag) * maxSpeed;
      const wy = (wishY / wishMag) * maxSpeed;
      const blend = Math.min(1, accel * dt);
      p.vx = (p.vx || 0) + (wx - (p.vx || 0)) * blend;
      p.vy = (p.vy || 0) + (wy - (p.vy || 0)) * blend;
    } else {
      const damp = Math.max(0, 1 - fric * dt);
      p.vx = (p.vx || 0) * damp;
      p.vy = (p.vy || 0) * damp;
      if (Math.hypot(p.vx, p.vy) < 0.04) { p.vx = 0; p.vy = 0; }
    }

    // Crimson Cloak Dash burst!
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    const rad = 0.26;
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dmx = p.dashVx * dt;
      const dmy = p.dashVy * dt;
      if (isPointWalkable(this, p.x + dmx, p.y, rad, -1, p.z, 0.38, playerHeadroom)) p.x += dmx;
      if (isPointWalkable(this, p.x, p.y + dmy, rad, -1, p.z, 0.38, playerHeadroom)) p.y += dmy;
      this._markExplored();
    } else {
      const speedNow = Math.hypot(p.vx, p.vy);
      if (speedNow > 0.02) {
        const mx = p.vx * dt;
        const my = p.vy * dt;
        if (isPointWalkable(this, p.x + mx, p.y, rad, -1, p.z, 0.34, playerHeadroom)) {
          p.x += mx;
        } else {
          // Smooth DOOM doorframe corner-bevel nudge so Red never snags on corners!
          let nudged = false;
          for (const off of [0.14, -0.14]) {
            if (isPointWalkable(this, p.x + mx, p.y + off, rad, -1, p.z, 0.34, playerHeadroom)) {
              p.y += Math.sign(off) * Math.min(Math.abs(mx) * 0.9, 0.06);
              nudged = true;
              break;
            }
          }
          if (!nudged) p.vx = 0;
        }
        if (isPointWalkable(this, p.x, p.y + my, rad, -1, p.z, 0.34, playerHeadroom)) {
          p.y += my;
        } else {
          let nudged = false;
          for (const off of [0.14, -0.14]) {
            if (isPointWalkable(this, p.x + off, p.y + my, rad, -1, p.z, 0.34, playerHeadroom)) {
              p.x += Math.sign(off) * Math.min(Math.abs(my) * 0.9, 0.06);
              nudged = true;
              break;
            }
          }
          if (!nudged) p.vy = 0;
        }

        if (p.onGround) {
          p.bobPhase += dt * (slowWalk ? 8.2 : wantCrouch ? 6.8 : 11.2) * Math.min(1.18, speedNow / 3.8);
          p.bobMag = Math.min(1, p.bobMag + dt * 7);
          p.bobY = Math.sin(p.bobPhase * 2) * (wantCrouch ? 0.32 : 0.58);

          // Surface-matched footsteps!
          this.stepAccum += speedNow * dt;
          if (this.stepAccum >= 1.45) {
            this.stepAccum = 0;
            const tx = Math.floor(p.x), ty = Math.floor(p.y);
            const fCode = this.level.floorGrid?.[ty]?.[tx] || 0;
            const surf = fCode === 6 ? 'ice' : fCode === 10 ? 'sewer' : fCode === 2 ? 'wood' : fCode === 1 || fCode === 3 || fCode === 7 ? 'stone' : this.level.floorTex;
            this.audio.playFootstep(surf);
          }
        } else {
          p.bobMag = Math.max(0, p.bobMag - dt * 5);
          p.bobY *= Math.max(0, 1 - dt * 8);
        }

        this._markExplored();
      } else {
        p.bobMag = Math.max(0, p.bobMag - dt * 6);
        p.bobY *= Math.max(0, 1 - dt * 10);
      }
    }

    // True 3D Vertical Physics: Gravity, Jumping, Falling off Ledges & Smooth Stair Climbing!
    const groundZ = getFloorHeight(this.level, p.x, p.y);
    const ceilZ = getCeilHeight(this.level, p.x, p.y);

    if (!p.onGround || p.z > groundZ + 0.03) {
      p.onGround = false;
      p.vz -= 13.8 * dt;
      p.z += p.vz * dt;
      // Headroom check under cabin roofs / arches / deep subterranean vaults!
      if (ceilZ !== null) {
        const headroom = 0.72 - p.crouch * 0.24;
        if (p.z + headroom > ceilZ) {
          p.z = ceilZ - headroom;
          if (p.vz > 0) p.vz = 0;
        }
      }
      if (p.z <= groundZ) {
        const impact = Math.abs(p.vz);
        p.z = groundZ;
        p.vz = 0;
        p.onGround = true;
        if (impact > 1.7) {
          p.landDip = Math.min(0.16, impact * 0.026);
          this.audio.playLand(Math.min(1, impact / 6));
        }
      }
    } else {
      // Smooth stair step-up / step-down easing
      p.z += (groundZ - p.z) * Math.min(1, dt * 15);
      if (Math.abs(groundZ - p.z) < 0.004) p.z = groundZ;
      p.vz = 0;
      p.onGround = true;
    }

    if (p.landDip > 0) p.landDip = Math.max(0, p.landDip - dt * 0.92);
    p.eyeZ = p.z + (0.56 - p.crouch * 0.25) - p.landDip;

    if ((this.mouseDown || this.keysDown.has('KeyF')) && p.weaponCooldown <= 0) {
      fireCurrentWeapon(this);
    } else if (!(this.mouseDown || this.keysDown.has('KeyF'))) {
      p.crankHeat = Math.max(0, (p.crankHeat || 0) - dt * 1.6);
    }

    // Smooth strafe banking & mouse turn sway on weapon viewmodel
    p.strafeSway += (strafe - p.strafeSway) * Math.min(1, dt * 10);
    p.turnSway = (p.turnSway || 0) * Math.max(0, 1 - dt * 9.5);

    if (p.weaponCooldown > 0) p.weaponCooldown = Math.max(0, p.weaponCooldown - dt);
    if (p.weaponAnimTimer > 0) p.weaponAnimTimer = Math.max(0, p.weaponAnimTimer - dt);
    if (p.quickMeleeTimer > 0) p.quickMeleeTimer = Math.max(0, p.quickMeleeTimer - dt);
    if (p.weaponSwitchOffset > 0) p.weaponSwitchOffset = Math.max(0, p.weaponSwitchOffset - dt * 6.5);
    if (p.pitchKick > 0) p.pitchKick = Math.max(0, p.pitchKick - dt * 1.9);
    if (p.faceTimer > 0) {
      p.faceTimer = Math.max(0, p.faceTimer - dt);
      if (p.faceTimer === 0) p.faceExpr = 'center';
    }
  }

  _updateEffects(dt) {
    if (this.muzzleLight > 0) this.muzzleLight = Math.max(0, this.muzzleLight - dt * 6.4);
    if (this.painFlash > 0) this.painFlash = Math.max(0, this.painFlash - dt * 2.4);
    if (this.pickupFlash > 0) this.pickupFlash = Math.max(0, this.pickupFlash - dt * 2.8);
    if (this.dashFlash > 0) this.dashFlash = Math.max(0, this.dashFlash - dt * 3.8);
    if (this.teleFlash > 0) this.teleFlash = Math.max(0, this.teleFlash - dt * 2.6);
    if (this.hitmarkerTimer > 0) this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
    if (this.headshotHitmarker > 0) this.headshotHitmarker = Math.max(0, this.headshotHitmarker - dt);
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    if (this.chillTimer > 0) this.chillTimer = Math.max(0, this.chillTimer - dt);
    if (this.siphonCooldown > 0) this.siphonCooldown = Math.max(0, this.siphonCooldown - dt);
    if (this.ambushAlarm > 0) this.ambushAlarm = Math.max(0, this.ambushAlarm - dt);
    // Hexen Living Gothic Ambient Soundscape + Deep Subterranean Tunnel Audio!
    if (this.mode === 'playing') {
      const inDeepTunnel = (this.player.z || 0) < -0.58;
      if (inDeepTunnel && !this._enteredBasement) {
        this._enteredBasement = true;
        this.addMessage('DESCENDING INTO DEEP SUBTERRANEAN TUNNELS...', 3.2, '#7ef2e2');
        this.audio.playAmbientAccent('cavern_drip');
      }
      this.nextAmbientTimer -= dt;
      if (this.nextAmbientTimer <= 0) {
        this.nextAmbientTimer = inDeepTunnel ? (6 + Math.random() * 6) : (11 + Math.random() * 11);
        const accent = inDeepTunnel
          ? (Math.random() < 0.65 ? 'cavern_drip' : 'tunnel_whisper')
          : this.level.episode === 5
            ? (Math.random() < 0.65 ? 'hell_rumble' : 'bell')
            : this.level.episode === 4
              ? (Math.random() < 0.6 ? 'wind' : 'bell')
              : this.level.episode === 3
                ? (Math.random() < 0.65 ? 'blizzard' : 'wind')
                : this.level.episode === 2
                  ? (Math.random() < 0.6 ? 'swamp' : 'wind')
                  : this.level.outdoor
                    ? (Math.random() < 0.45 ? 'howl' : 'wind')
                    : (Math.random() < 0.55 ? 'bell' : 'wind');
        this.audio.playAmbientAccent(accent);
      }
    }
    if (this.crosshairBloom > 0) this.crosshairBloom = Math.max(0, this.crosshairBloom - dt * 32);
    if (this.killStreakTimer > 0) {
      this.killStreakTimer = Math.max(0, this.killStreakTimer - dt);
      if (this.killStreakTimer === 0) this.killStreak = 0;
    }
    if (this.callout && this.callout.timer > 0) this.callout.timer = Math.max(0, this.callout.timer - dt);
    if (this.weaponToast && this.weaponToast.timer > 0) this.weaponToast.timer = Math.max(0, this.weaponToast.timer - dt);
    if (this.shakeAmt > 0) this.shakeAmt = Math.max(0, this.shakeAmt - dt * 28);

    // Update 3D hitscan bullet tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) this.tracers.splice(i, 1);
    }

    // Update outdoor 3D rain streaks & swirling autumn crimson leaves!
    for (let i = 0; i < this.weatherDrops.length; i++) {
      const wd = this.weatherDrops[i];
      wd.z += wd.vz * dt;
      if (!wd.streak) {
        wd.x += Math.sin(this.time * 2.1 + wd.phase) * 0.45 * dt;
        wd.y += Math.cos(this.time * 1.7 + wd.phase) * 0.45 * dt;
      } else {
        wd.x -= 0.4 * dt;
      }
      const gnd = getFloorHeight(this.level, wd.x, wd.y);
      const distSq = (wd.x - this.player.x) ** 2 + (wd.y - this.player.y) ** 2;
      if (wd.rising) {
        if (wd.z >= gnd + 2.9 || distSq > 64) {
          const a = Math.random() * Math.PI * 2;
          const r = 1.0 + Math.random() * 6.5;
          wd.x = this.player.x + Math.cos(a) * r;
          wd.y = this.player.y + Math.sin(a) * r;
          wd.z = getFloorHeight(this.level, wd.x, wd.y) + 0.08 + Math.random() * 0.45;
        }
      } else if (wd.z <= gnd + 0.02 || distSq > 64) {
        const a = Math.random() * Math.PI * 2;
        const r = 1.0 + Math.random() * 6.5;
        wd.x = this.player.x + Math.cos(a) * r;
        wd.y = this.player.y + Math.sin(a) * r;
        wd.z = getFloorHeight(this.level, wd.x, wd.y) + 1.9 + Math.random() * 1.4;
      }
    }

    // Damaged explosive barrel warning hiss sparks!
    for (const b of this.barrels) {
      if (b.alive && b.hp < 25 && Math.random() < dt * 16) {
        const bz = getFloorHeight(this.level, b.x, b.y);
        this.particles.push({
          x: b.x + (Math.random() - 0.5) * 0.22,
          y: b.y + (Math.random() - 0.5) * 0.22,
          z: bz + 0.72,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          vz: 0.9 + Math.random() * 0.8,
          life: 0.22,
          size: 2.2,
          abgr: packABGR(255, 110, 35),
        });
      }
    }

    // Lingering Sunfire / Barrel Fire Pools — scorches enemies & illuminates dark rooms!
    for (let i = this.firePools.length - 1; i >= 0; i--) {
      const fp = this.firePools[i];
      fp.timer -= dt;
      fp.tick -= dt;
      if (fp.timer <= 0) { this.firePools.splice(i, 1); continue; }
      if (Math.random() < dt * 24) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * fp.radius * 0.7;
        this.particles.push({
          x: fp.x + Math.cos(a) * r,
          y: fp.y + Math.sin(a) * r,
          z: fp.z + 0.08,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          vz: 1.0 + Math.random() * 1.1,
          life: 0.25 + Math.random() * 0.2,
          size: 2.8,
          abgr: Math.random() > 0.4 ? packABGR(255, 138, 32) : packABGR(255, 228, 108),
          float: true,
        });
      }
      if (fp.tick <= 0) {
        fp.tick = 0.28;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - fp.x, e.y - fp.y) < fp.radius + e.radius * 0.5 && Math.abs((e.z || 0) - fp.z) < 0.75) {
            this.damageEnemy(e, 9, e.x - fp.x, e.y - fp.y, { fire: true, armorPierce: true });
          }
        }
      }
    }

    // Vaulted Crypt / Deep Basement Ceiling Water Drips + Drifting Bioluminescent Cave Spores!
    const deepUnderground = (this.player.z || 0) < -0.5;
    if ((deepUnderground || this.level.index >= 1) && Math.random() < dt * (deepUnderground ? 14.0 : 5.5)) {
      const rx = this.player.x + (Math.random() - 0.5) * 9;
      const ry = this.player.y + (Math.random() - 0.5) * 9;
      const mx = Math.floor(rx), my = Math.floor(ry);
      if (my > 0 && mx > 0 && my < this.level.h && mx < this.level.w &&
          this.level.grid[my][mx] === 0 && this.level.ceilGrid[my][mx] === 2) {
        const cz = this.level.ceilHGrid[my][mx];
        const fz = this.level.floorHGrid[my][mx];
        if (cz - fz > 0.65) {
          this.particles.push({
            x: rx, y: ry, z: cz - 0.05,
            vx: 0, vy: 0, vz: -0.7,
            life: 0.65, size: 1.8,
            abgr: deepUnderground ? packABGR(120, 232, 238) : packABGR(155, 210, 245),
          });
        }
      }
    }
    if (deepUnderground && Math.random() < dt * 9.0) {
      const rx = this.player.x + (Math.random() - 0.5) * 7.5;
      const ry = this.player.y + (Math.random() - 0.5) * 7.5;
      const mx = Math.floor(rx), my = Math.floor(ry);
      if (my > 0 && mx > 0 && my < this.level.h && mx < this.level.w && this.level.grid[my][mx] === 0) {
        const fz = this.level.floorHGrid[my][mx];
        this.particles.push({
          x: rx, y: ry, z: fz + 0.2 + Math.random() * 0.75,
          vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18, vz: 0.14 + Math.random() * 0.16,
          life: 1.4, size: 1.9, float: true,
          abgr: Math.random() > 0.45 ? packABGR(96, 240, 212) : packABGR(192, 118, 255),
        });
      }
    }

    // Distant storm lightning in outdoor woodland/ruins stages!
    if (this.level.hasLightning) {
      if (this.lightning > 0) {
        this.lightning = Math.max(0, this.lightning - dt * 3.8);
      } else {
        this.nextLightningTimer -= dt;
        if (this.nextLightningTimer <= 0) {
          this.lightning = 0.92;
          this.lightningSeed = 3 + Math.floor(Math.random() * 90);
          this.nextLightningTimer = 10 + Math.random() * 12;
          if (this.mode === 'playing') this.audio.playThunder();
        }
      }
    }

    for (let i = this.messages.length - 1; i >= 0; i--) {
      this.messages[i].timer -= dt;
      if (this.messages[i].timer <= 0) this.messages.splice(i, 1);
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].timer -= dt;
      if (this.explosions[i].timer <= 0) this.explosions.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.float) {
        pt.z += pt.vz * dt;
      } else {
        const gnd = getFloorHeight(this.level, pt.x, pt.y) + 0.04;
        const nextZ = pt.z + pt.vz * dt;
        if (pt.bounce && nextZ <= gnd && pt.bouncesLeft > 0) {
          pt.z = gnd;
          pt.vz = Math.abs(pt.vz) * 0.45;
          pt.vx *= 0.65;
          pt.vy *= 0.65;
          pt.bouncesLeft--;
          this.addDecal(pt.x, pt.y, 0.11, packABGR(110, 10, 20));
        } else {
          pt.z = Math.max(gnd, nextZ);
          pt.vz -= 5.8 * dt;
        }
      }
    }
  }

  _buildDynamicLights() {
    const lights = [];
    const collectedIds = new Set();
    for (const pk of this.pickups) if (pk.collected) collectedIds.add(pk.id);

    // Static flickering torches, candlelit cottage windows, stained glass, keys, exit portal
    for (let i = 0; i < this.level.staticLights.length; i++) {
      const sl = this.level.staticLights[i];
      if (sl.pickupId && collectedIds.has(sl.pickupId)) continue;
      const flick = sl.flicker
        ? 1 + Math.sin(this.time * 13.5 + sl.x * 3.7 + sl.y * 5.1) * sl.flicker * 0.65
            + Math.sin(this.time * 27.0 + sl.y * 2.3) * sl.flicker * 0.35
        : 1;
      lights.push({
        x: sl.x, y: sl.y, r: sl.r, g: sl.g, b: sl.b,
        radius: sl.radius, intensity: sl.intensity * flick,
      });
    }

    // Red's held Sunfire Lantern casts a live warm walking torchlight around her!
    if (this.player.weapon === 'lantern') {
      lights.push({
        x: this.player.x + Math.cos(this.player.angle) * 0.3,
        y: this.player.y + Math.sin(this.player.angle) * 0.3,
        r: 1.35, g: 0.78, b: 0.25,
        radius: 5.5, intensity: 0.95 + Math.sin(this.time * 11) * 0.1,
      });
    }

    // Dynamic Muzzle Flash Point Light!
    if (this.muzzleLight > 0.02) {
      lights.push({
        x: this.player.x + Math.cos(this.player.angle) * 0.45,
        y: this.player.y + Math.sin(this.player.angle) * 0.45,
        r: 1.5, g: 0.95, b: 0.42,
        radius: 6.5, intensity: this.muzzleLight * 1.4,
      });
    }

    // Dynamic Flying Projectile Point Lights!
    for (const p of this.projectiles) {
      const col = p.type === 'bolt' || p.type === 'frost' ? [0.65, 0.95, 1.3]
        : p.type === 'bone' || p.type === 'moon_orb' ? [1.45, 0.28, 0.45]
        : p.type === 'wisp' || p.type === 'hex' ? [0.45, 1.35, 0.58]
        : p.type === 'tracer' ? [1.35, 1.05, 0.45]
        : [1.4, 0.72, 0.22];
      lights.push({ x: p.x, y: p.y, r: col[0], g: col[1], b: col[2], radius: p.type === 'moon_orb' ? 6.2 : 3.8, intensity: p.type === 'moon_orb' ? 1.55 : 0.95 });
    }

    // Dynamic Explosion & Lingering Fire Pool Point Lights!
    for (const ex of this.explosions) {
      lights.push({
        x: ex.x, y: ex.y, r: 1.6, g: 0.85, b: 0.28,
        radius: 6.8, intensity: (ex.timer / ex.total) * 1.8,
      });
    }
    for (const fp of this.firePools) {
      const f = Math.min(1, fp.timer / 0.8) * (0.85 + Math.sin(this.time * 18 + fp.x) * 0.15);
      lights.push({
        x: fp.x, y: fp.y, r: 1.45, g: 0.72, b: 0.22,
        radius: 4.5, intensity: f * 1.15,
      });
    }
    for (const gc of (this.gasClouds || [])) {
      const f = Math.min(1, gc.timer / 1.0) * (0.88 + Math.sin(this.time * 10 + gc.x) * 0.12);
      lights.push({
        x: gc.x, y: gc.y, r: 0.42, g: 1.38, b: 0.52,
        radius: 4.2, intensity: f * 0.95,
      });
    }

    return lights;
  }

  _gatherSprites() {
    const out = [];
    const level = this.level;
    const torchFrame = Math.floor(this.time * 8) % 2;
    const projFrame = Math.floor(this.time * 11) % 2;

    for (const pr of level.props) {
      if (pr.broken) continue;
      const surf = pr.type === 'torch'
        ? (torchFrame === 0 ? this.sprites.props.torch0 : this.sprites.props.torch1)
        : this.sprites.props[pr.type];
      if (!surf) continue;
      const gz = getFloorHeight(level, pr.x, pr.y);
      const isGrandma = pr.type === 'grandma_npc';
      const propScale = pr.type === 'pine_tree' ? 1.48
        : isGrandma ? 1.04
        : pr.type === 'urn' ? 0.82
        : pr.type === 'pumpkin' ? 0.56
        : pr.type === 'mushroom' ? 0.44
        : 0.96;
      out.push({
        x: pr.x,
        y: pr.y,
        z: gz + (isGrandma ? Math.sin(this.time * 3.2) * 0.012 : 0),
        groundZ: gz,
        surface: surf,
        scale: propScale,
        shadow: true,
        fullbright: pr.type === 'torch' || pr.type === 'pumpkin',
        bloom: pr.type === 'torch' ? 'rgba(255, 145, 36, 0.36)'
          : pr.type === 'pumpkin' ? 'rgba(255, 155, 42, 0.26)'
          : isGrandma ? 'rgba(255, 224, 148, 0.14)' : null,
        bloomY: pr.type === 'torch' ? 0.24 : 0.55,
        bloomR: pr.type === 'torch' ? 0.55 : 0.45,
      });
    }

    for (const b of this.barrels) {
      if (!b.alive) continue;
      const gz = getFloorHeight(level, b.x, b.y);
      out.push({
        x: b.x, y: b.y, z: gz, groundZ: gz,
        surface: this.sprites.props.barrel, scale: 0.78, shadow: true, fullbright: false,
      });
    }

    for (const pk of this.pickups) {
      if (pk.collected) continue;
      const surf = this.sprites.pickups[pk.type];
      if (!surf) continue;
      const gz = getFloorHeight(level, pk.x, pk.y);
      const isKey = pk.type.startsWith('key_');
      const isWeapon = pk.type.startsWith('weapon_');
      const isRelic = pk.type === 'soulsphere' || pk.type === 'berserk' || pk.type === 'treasure' || pk.type.startsWith('art_') || pk.type.startsWith('upgrade_');
      const bob = (isKey || isWeapon || isRelic) ? 0.04 + Math.sin(this.time * 4.2 + pk.x) * 0.04 : 0;
      const pkScale = pk.type === 'apple_potion' ? 0.36
        : pk.type === 'armor_cloak' ? 0.74
        : pk.type === 'medkit_basket' ? 0.52
        : pk.type === 'weapon_lantern' ? 0.58
        : pk.type === 'soulsphere' ? 0.56
        : pk.type === 'berserk' ? 0.52
        : pk.type === 'treasure' ? 0.48
        : pk.type.startsWith('upgrade_') ? 0.62
        : pk.type.startsWith('art_') ? 0.48
        : isWeapon ? 0.66
        : isKey ? 0.50
        : 0.46;
      out.push({
        x: pk.x,
        y: pk.y,
        z: gz + bob,
        groundZ: gz,
        surface: surf,
        scale: pkScale,
        shadow: true,
        fullbright: isKey || pk.type === 'ammo_embers' || pk.type === 'weapon_lantern' || pk.type === 'weapon_grimoire' || pk.type === 'soulsphere' || pk.type === 'art_tome' || pk.type === 'treasure' || pk.type.startsWith('upgrade_'),
        bloom: pk.type === 'key_brass' || pk.type === 'treasure' || pk.type === 'soulsphere' || pk.type === 'upgrade_bandolier' ? 'rgba(255, 208, 72, 0.34)'
          : pk.type === 'key_silver' || pk.type === 'art_repulsion' ? 'rgba(145, 232, 255, 0.26)'
          : pk.type === 'key_ruby' || pk.type === 'weapon_grimoire' || pk.type === 'berserk' || pk.type === 'art_tome' || pk.type === 'upgrade_vitality' || pk.type === 'upgrade_fury' ? 'rgba(255, 48, 72, 0.38)'
          : pk.type === 'art_flechette' || pk.type === 'art_ward' ? 'rgba(82, 245, 128, 0.26)'
          : pk.type === 'ammo_embers' || pk.type === 'weapon_lantern' ? 'rgba(255, 165, 58, 0.22)'
          : isWeapon ? 'rgba(255, 215, 120, 0.16)' : null,
      });
    }

    for (const e of this.enemies) {
      const surf = getEnemySprite(e, this.sprites);
      const gz = getFloorHeight(level, e.x, e.y);
      const hoverLift = e.alive && e.hover ? (e.hoverZ ?? (0.20 + Math.sin(this.time * 4.4 + e.id * 1.3) * 0.14)) : 0;
      const isSpectre = e.alive && e.type === 'stalker' && e.state !== 'pounce' && e.state !== 'attack' && e.state !== 'hurt' &&
        Math.hypot(e.x - this.player.x, e.y - this.player.y) > 2.3;
      const isBurning = e.alive && (e.burnTimer || 0) > 0;
      const isProvoked = e.alive && (e.provokedTimer || 0) > 0;

      out.push({
        x: e.x,
        y: e.y,
        z: (e.z ?? gz) + hoverLift,
        groundZ: gz,
        surface: surf,
        scale: e.scale,
        shadow: e.alive && !isSpectre,
        spectre: isSpectre,
        hurtFlash: e.state === 'hurt',
        fullbright: e.state === 'attack' || e.state === 'pounce',
        bloom: e.alive && (isBurning || isProvoked || e.state === 'windup' || e.state === 'attack' || e.frenzied || (e.isBoss && e.bossPhase === 2))
          ? (isBurning ? 'rgba(255, 142, 36, 0.34)' : e.type === 'reaper' ? 'rgba(90, 255, 110, 0.26)' : 'rgba(255, 58, 52, 0.28)') : null,
        hpBar: e.alive && e.elite && e.hp < e.maxHp ? { ratio: e.hp / e.maxHp, name: e.name } : null,
      });
    }

    for (const p of this.projectiles) {
      const key = (p.type === 'bolt' || p.type === 'tracer') ? `${p.type}0` : `${p.type}${projFrame}`;
      const surf = this.sprites.projectiles[key] || this.sprites.projectiles.fireball0;
      const sc = p.type === 'moon_orb' ? 1.15 : p.type === 'sunfire' || p.type === 'mortar_bomb' ? 0.68 : p.type === 'tracer' ? 0.38 : 0.56;
      const centerZ = p.z ?? (getFloorHeight(level, p.x, p.y) + 0.52);
      out.push({
        x: p.x, y: p.y,
        z: centerZ - sc * 0.5,
        surface: surf,
        scale: sc,
        fullbright: true,
        bloom: p.type === 'wisp' || p.type === 'hex' || p.type === 'flechette_vial' ? 'rgba(90, 255, 115, 0.42)'
          : p.type === 'bolt' || p.type === 'frost' ? 'rgba(145, 228, 255, 0.38)'
          : p.type === 'moon_orb' || p.type === 'axe_wave' ? 'rgba(255, 42, 74, 0.58)'
          : 'rgba(255, 130, 36, 0.42)',
        bloomY: 0.5, bloomR: p.type === 'moon_orb' ? 0.95 : 0.7,
      });
    }

    for (const ex of this.explosions) {
      const prog = 1 - ex.timer / ex.total;
      const idx = prog < 0.35 ? 0 : prog < 0.7 ? 1 : 2;
      const ez = ex.z ?? getFloorHeight(level, ex.x, ex.y);
      out.push({
        x: ex.x, y: ex.y, z: ez,
        surface: this.sprites.projectiles[`explosion${idx}`],
        scale: 1.52, fullbright: true,
        bloom: 'rgba(255, 145, 36, 0.55)', bloomY: 0.5, bloomR: 0.8,
      });
    }

    return out;
  }

  _gatherParticles() {
    // Combine combat particles + gently drifting fireflies / hearth embers + outdoor sky-only rain & leaves!
    const all = this.particles.slice();
    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      all.push({
        x: m.x + Math.sin(this.time * 0.9 + m.phase) * 0.25,
        y: m.y + Math.cos(this.time * 0.7 + m.phase) * 0.25,
        z: m.z + Math.sin(this.time * 1.4 + m.phase) * 0.14,
        size: 1.4,
        abgr: m.abgr,
      });
    }
    const ceilGrid = this.level.ceilGrid;
    const grid = this.level.grid;
    for (let i = 0; i < this.weatherDrops.length; i++) {
      const wd = this.weatherDrops[i];
      const mx = Math.floor(wd.x);
      const my = Math.floor(wd.y);
      if (my < 0 || mx < 0 || my >= this.level.h || mx >= this.level.w) continue;
      // Never rain indoors under cabins, watchtowers, shrines, or deep basements!
      if (grid[my][mx] !== 0 || ceilGrid[my][mx] > 0) continue;
      all.push(wd);
    }
    return all;
  }

  _loop(ts) {
    const dt = Math.max(0, Math.min(0.05, (ts - this._lastTs) / 1000));
    this._lastTs = ts;
    this.time += dt;

    if (this.mode === 'title') {
      this.player.angle = this.level.startAngle + Math.sin(this.time * 0.25) * 0.35;
      this.player.pitch = -0.04 + Math.sin(this.time * 0.4) * 0.04;
    } else if (this.mode === 'playing') {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      } else {
        this.levelTime += dt;
        if (this.tauntFuryCooldown > 0) this.tauntFuryCooldown = Math.max(0, this.tauntFuryCooldown - dt);
        this.voices.update(dt);
        this._updateLifts(dt);
        this._updateCrushers(dt);
        this._updatePushwalls(dt);
        this._updateBarrels(dt);
        this._updatePlayer(dt);
        this._updateTeleportersAndHazards(dt);
        this._updateDoors(dt);
        this._updatePickups();
        this._updateInteractPrompt();
        this._updateArena(dt);
        updateEnemies(this, dt);
        updateProjectiles(this, dt);
        updateArtifactSystems(this, dt);
        this._updateEffects(dt);
        this.crosshairTarget = getCrosshairTargetKind(this);
      }
    }

    const shakeX = this.shakeAmt > 0.1 ? (Math.random() - 0.5) * this.shakeAmt : 0;
    const shakeY = this.shakeAmt > 0.1 ? (Math.random() - 0.5) * this.shakeAmt * 0.7 : 0;

    this.raycaster.render(this.ctx, {
      player: this.player,
      level: this.level,
      doors: this.level.doors,
      spritesToDraw: this._gatherSprites(),
      particles: this._gatherParticles(),
      tracers: this.tracers,
      lightShafts: this.lightShafts,
      decals: this.decals,
      wallDecals: this.wallDecals,
      lights: this._buildDynamicLights(),
      time: this.time,
      lightning: this.lightning,
      lightningSeed: this.lightningSeed,
      ambushAlarm: this.ambushAlarm,
      pushwalls: this.level.pushwalls,
      vgaDither: this.vgaDither,
      shakeX,
      shakeY,
    });

    if (this.mode !== 'title') {
      renderWeaponViewmodel(this.ctx, this);
    }
    renderHudAndOverlays(this.ctx, this);
    if (this.meltWipe) {
      this._renderMeltWipe(dt);
    }

    requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  const [textures, sprites] = await Promise.all([loadTextures(), loadSprites()]);
  window.__redRidingDoom = new RedRidingDoom(textures, sprites);
});
