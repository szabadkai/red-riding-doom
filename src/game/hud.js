// Sculpted Gothic Stone & Tarnished Brass DOOM Status Bar HUD (560 x 64)
// Features Red Riding Hood's painted 56x56 animated portrait, directional hit arcs,
// boss bar, classic floating messages, and toggleable Automap!

import { VIEW_W, VIEW_H, HUD_H, isDoorTile, isSeeThroughWall } from '../engine/raycaster.js?v=saga5';
import { getWeaponDef } from './weapons.js?v=saga5';
import { ARTIFACT_DEFS, getOwnedArtifacts } from './artifacts.js?v=saga5';

function getPortraitTier(hp) {
  if (hp <= 0) return 'dead';
  if (hp > 75) return 'healthy';
  if (hp > 48) return 'scratched';
  if (hp > 22) return 'hurt';
  return 'critical';
}

// Pre-baked stone & brass HUD slab texture so the status bar has tactile carved stonework!
let hudBackdrop = null;
function getHudBackdrop() {
  if (hudBackdrop) return hudBackdrop;
  const c = document.createElement('canvas');
  c.width = VIEW_W;
  c.height = HUD_H;
  const g = c.getContext('2d');

  // Dark carved slate-stone gradient slab
  const grad = g.createLinearGradient(0, 0, 0, HUD_H);
  grad.addColorStop(0, '#3a2f3a');
  grad.addColorStop(0.08, '#261e28');
  grad.addColorStop(0.9, '#19131c');
  grad.addColorStop(1, '#0d0910');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, HUD_H);

  // Stone speckle & mortar bevel seams
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % VIEW_W;
    const y = (i * 29) % HUD_H;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,235,215,0.04)' : 'rgba(0,0,0,0.18)';
    g.fillRect(x, y, 2, 2);
  }
  // Tarnished gold/brass upper lip & rivets
  g.fillStyle = '#9c7432';
  g.fillRect(0, 0, VIEW_W, 2);
  g.fillStyle = '#e6bd64';
  g.fillRect(0, 0, VIEW_W, 1);
  g.fillStyle = '#402818';
  g.fillRect(0, 2, VIEW_W, 1);

  const panels = [
    { x: 6, w: 98 },   // AMMO
    { x: 110, w: 104 }, // HEALTH
    { x: 220, w: 66 }, // ARMS
    { x: 292, w: 56 }, // RED PORTRAIT FRAME!
    { x: 354, w: 102 }, // CLOAK ARMOR
    { x: 462, w: 64 }, // KEYS
    { x: 532, w: 102 }, // STAGE / RESERVES
  ];

  for (const p of panels) {
    // Deep recessed obsidian display cavity
    g.fillStyle = '#0e0a12';
    g.fillRect(p.x, 6, p.w, HUD_H - 12);
    // Top-left recessed inner shadow, bottom-right highlight
    g.strokeStyle = '#5a3f46';
    g.lineWidth = 1;
    g.strokeRect(p.x + 0.5, 6.5, p.w - 1, HUD_H - 13);
    g.fillStyle = '#07040a';
    g.fillRect(p.x + 1, 7, p.w - 2, 2);
    // Brass corner rivets
    g.fillStyle = '#c49642';
    g.fillRect(p.x - 1, 5, 2, 2);
    g.fillRect(p.x + p.w - 1, 5, 2, 2);
    g.fillRect(p.x - 1, HUD_H - 7, 2, 2);
    g.fillRect(p.x + p.w - 1, HUD_H - 7, 2, 2);
  }

  hudBackdrop = c;
  return c;
}

export function renderHudAndOverlays(ctx, game) {
  const { player, level, sprites, time } = game;

  // ------------------------------------------------------------------
  // 1. SCREEN FLASHES & DIRECTIONAL DAMAGE VIGNETTE
  // ------------------------------------------------------------------
  if (game.painFlash > 0.01) {
    const a = Math.min(0.58, game.painFlash * 0.58);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.25, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.6);
    rg.addColorStop(0, `rgba(180, 12, 28, ${a * 0.35})`);
    rg.addColorStop(1, `rgba(215, 16, 36, ${a})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.pickupFlash > 0.01) {
    ctx.fillStyle = `rgba(255, 212, 102, ${Math.min(0.24, game.pickupFlash * 0.24)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Teleport Mirror/Pad Violet Flash!
  if ((game.teleFlash || 0) > 0.02) {
    const a = Math.min(0.45, game.teleFlash * 0.45);
    ctx.fillStyle = `rgba(175, 58, 245, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Crimson Cloak Dash edge wind-flash!
  if (game.dashFlash > 0.02) {
    const a = Math.min(0.32, game.dashFlash * 0.32);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    rg.addColorStop(0, 'rgba(220, 28, 56, 0)');
    rg.addColorStop(1, `rgba(235, 36, 62, ${a})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Blood Moon Overdrive / Tome of Power / Berserk / Ironbark Ward screen-edge auras!
  if (game.mode === 'playing' && ((game.overdriveTimer || 0) > 0 || (game.tomeTimer || 0) > 0)) {
    const pulse = 0.18 + 0.09 * Math.sin(time * 12);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    rg.addColorStop(0, 'rgba(255, 130, 45, 0)');
    rg.addColorStop(0.75, (game.tomeTimer > 0) ? `rgba(255, 180, 48, ${(pulse * 0.65).toFixed(3)})` : `rgba(235, 36, 58, ${(pulse * 0.65).toFixed(3)})`);
    rg.addColorStop(1, `rgba(255, 165, 42, ${pulse.toFixed(3)})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.mode === 'playing' && (game.wardTimer || 0) > 0) {
    const pulse = 0.14 + 0.05 * Math.sin(time * 5.5);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    rg.addColorStop(0, 'rgba(40, 220, 120, 0)');
    rg.addColorStop(1, `rgba(56, 225, 132, ${pulse.toFixed(3)})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.mode === 'playing' && (game.berserkTimer || 0) > 0) {
    const pulse = 0.15 + 0.06 * Math.sin(time * 9.0);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    rg.addColorStop(0, 'rgba(180, 10, 26, 0)');
    rg.addColorStop(1, `rgba(215, 22, 42, ${pulse.toFixed(3)})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.mode === 'playing' && (game.chillTimer || 0) > 0) {
    const pulse = 0.18 + 0.06 * Math.sin(time * 8.0);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    rg.addColorStop(0, 'rgba(90, 195, 255, 0)');
    rg.addColorStop(1, `rgba(115, 220, 255, ${pulse.toFixed(3)})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  // Subtle Low-HP heartbeat pulse below 25% health!
  if (game.mode === 'playing' && player.hp > 0 && player.hp <= 25) {
    const pulse = (0.5 + 0.5 * Math.sin(time * 7.5)) * 0.26 * (1 - player.hp / 26);
    const rg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.28, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
    rg.addColorStop(0, 'rgba(160, 8, 22, 0)');
    rg.addColorStop(1, `rgba(195, 14, 34, ${pulse.toFixed(3)})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  // ------------------------------------------------------------------
  // 2. DYNAMIC CROSSHAIR (Recoil Bloom + Weakpoint Target Highlight!), HITMARKER & DAMAGE ARC
  // ------------------------------------------------------------------
  const cx = Math.floor(VIEW_W / 2);
  const cy = Math.floor(VIEW_H / 2);

  if (game.mode === 'playing') {
    const gap = Math.round(3 + (game.crosshairBloom || 0) * 0.55);
    const tgt = game.crosshairTarget;
    ctx.fillStyle = tgt === 'head'
      ? 'rgba(255, 224, 96, 0.95)'
      : tgt
        ? 'rgba(255, 118, 102, 0.9)'
        : 'rgba(255, 244, 224, 0.8)';
    ctx.fillRect(cx - gap - 4, cy, 4, 1);
    ctx.fillRect(cx + gap + 1, cy, 4, 1);
    ctx.fillRect(cx, cy - gap - 4, 1, 4);
    ctx.fillRect(cx, cy + gap + 1, 1, 4);
    ctx.fillStyle = tgt === 'head' ? '#ffe566' : 'rgba(224, 41, 61, 0.9)';
    ctx.fillRect(cx, cy, 1, 1);

    if (game.hitmarkerTimer > 0) {
      const isCrit = game.headshotHitmarker > 0;
      ctx.strokeStyle = isCrit ? '#ffe166' : '#ff384b';
      ctx.lineWidth = isCrit ? 2.0 : 1.5;
      const r0 = isCrit ? 9 : 7;
      ctx.beginPath();
      ctx.moveTo(cx - r0, cy - r0); ctx.lineTo(cx - 3, cy - 3);
      ctx.moveTo(cx + r0, cy - r0); ctx.lineTo(cx + 3, cy - 3);
      ctx.moveTo(cx - r0, cy + r0); ctx.lineTo(cx - 3, cy + 3);
      ctx.moveTo(cx + r0, cy + r0); ctx.lineTo(cx + 3, cy + 3);
      ctx.stroke();
    }

    // Directional hit arc around crosshair when damaged!
    if (game.painFlash > 0.05 && game.lastDamageAngle !== null) {
      let rel = game.lastDamageAngle - player.angle - Math.PI / 2;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 42, 60, ${Math.min(0.9, game.painFlash)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, rel - 0.45, rel + 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------
  // 3. CONTEXTUAL INTERACTION PROMPT
  // ------------------------------------------------------------------
  if (game.mode === 'playing' && game.interactPrompt) {
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(game.interactPrompt).width + 18;
    ctx.fillStyle = 'rgba(12, 6, 14, 0.84)';
    ctx.fillRect(cx - w / 2, VIEW_H - 56, w, 18);
    ctx.strokeStyle = '#e0ac48';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - w / 2 + 0.5, VIEW_H - 55.5, w - 1, 17);
    ctx.fillStyle = '#ffeaad';
    ctx.fillText(game.interactPrompt, cx, VIEW_H - 43);
  }

  // ------------------------------------------------------------------
  // 4. BOSS HEALTH BAR (Big Bad Wolf)
  // ------------------------------------------------------------------
  const activeBoss = game.enemies.find((e) => e.isBoss && e.alive && e.alerted);
  if (game.mode === 'playing' && activeBoss) {
    const bw = 280;
    const bx = Math.floor((VIEW_W - bw) / 2);
    const by = 10;
    ctx.fillStyle = 'rgba(14, 6, 12, 0.88)';
    ctx.fillRect(bx - 6, by - 4, bw + 12, 26);
    ctx.strokeStyle = '#d63244';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 5.5, by - 3.5, bw + 11, 25);

    ctx.font = 'bold 9px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffda7a';
    const label = activeBoss.mode === 'boss_witch'
      ? (activeBoss.bossPhase === 1 ? 'THE CANDY WITCH (BABA YAGA)' : 'THE CANDY WITCH — GRAND MATRON OF THE OVEN')
      : (activeBoss.bossPhase === 1 ? 'THE BIG BAD WOLF ("GRANDMA")' : 'THE BIG BAD WOLF — LYCAN SOVEREIGN');
    ctx.fillText(label, VIEW_W / 2, by + 6);

    ctx.fillStyle = '#290c14';
    ctx.fillRect(bx, by + 11, bw, 8);
    const ratio = Math.max(0, activeBoss.hp / activeBoss.maxHp);
    ctx.fillStyle = activeBoss.bossPhase === 2 ? '#ff243d' : '#d61d34';
    ctx.fillRect(bx, by + 11, Math.round(bw * ratio), 8);
    ctx.fillStyle = '#ff949e';
    ctx.fillRect(bx, by + 11, Math.round(bw * ratio), 2);
  } else if (game.mode === 'playing' && level.isArena) {
    // Blood Moon Horde Arena Wave Counter Plaque!
    const aliveCnt = game.enemies.reduce((acc, e) => acc + (e.alive ? 1 : 0), 0);
    const label = game.arenaWave === 0
      ? `HORDE PREPARING...`
      : aliveCnt > 0
        ? `WAVE ${game.arenaWave}  •  FOES LEFT: ${aliveCnt}`
        : `WAVE ${game.arenaWave} CLEARED! NEXT IN ${Math.ceil(game.arenaInterTimer)}s`;
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    const w = Math.max(195, ctx.measureText(label).width + 22);
    const bx = Math.floor((VIEW_W - w) / 2);
    ctx.fillStyle = 'rgba(16, 5, 14, 0.86)';
    ctx.fillRect(bx, 8, w, 19);
    ctx.strokeStyle = aliveCnt === 0 ? '#f2be52' : '#d6283e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx + 0.5, 8.5, w - 1, 18);
    ctx.fillStyle = aliveCnt === 0 ? '#ffe588' : '#ff9ca8';
    ctx.fillText(label, VIEW_W / 2, 21);
  }

  // ------------------------------------------------------------------
  // 5. CLASSIC DOOM MESSAGE TICKER
  // ------------------------------------------------------------------
  if (game.mode === 'playing' && !game.showAutomap && game.messages.length > 0) {
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'left';
    let my = (activeBoss || level.isArena) ? 42 : 18;
    for (const m of game.messages.slice(-2)) {
      const tw = ctx.measureText(m.text).width + 12;
      ctx.fillStyle = 'rgba(10, 5, 12, 0.72)';
      ctx.fillRect(8, my - 11, tw, 15);
      ctx.fillStyle = m.color || '#f5d98a';
      ctx.fillText(m.text, 14, my);
      my += 18;
    }
  }

  // ------------------------------------------------------------------
  // 5b. CENTER COMBAT CALLOUTS (COUNTER-SHOT!, OVERKILL!) + WEAPON TOAST
  // ------------------------------------------------------------------
  if (game.mode === 'playing' && game.callout && game.callout.timer > 0) {
    const a = Math.min(1, game.callout.timer * 2.2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    const cyCall = Math.floor(VIEW_H * 0.34 - (1 - a) * 10);
    ctx.fillStyle = '#0e050b';
    ctx.fillText(game.callout.text, cx + 1, cyCall + 1);
    ctx.fillStyle = game.callout.color || '#ffe170';
    ctx.fillText(game.callout.text, cx, cyCall);
    ctx.restore();
  }

  if (game.mode === 'playing' && game.weaponToast && game.weaponToast.timer > 0) {
    const a = Math.min(1, game.weaponToast.timer * 2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    const label = game.weaponToast.text;
    const w = ctx.measureText(label).width + 14;
    const hasQuip = !!(game.voices && game.voices.activeLine && !game.showAutomap);
    const ty = hasQuip ? VIEW_H - 57 : VIEW_H - 38;
    ctx.fillStyle = 'rgba(12, 6, 14, 0.78)';
    ctx.fillRect(cx - w / 2, ty, w, 15);
    ctx.strokeStyle = 'rgba(245, 202, 100, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - w / 2 + 0.5, ty + 0.5, w - 1, 14);
    ctx.fillStyle = '#f5ca64';
    ctx.fillText(label, cx, ty + 11);
    ctx.restore();
  }

  // 5c. DUKE-STYLE RED RIDING HOOD QUIP CAPTION BANNER!
  if (game.mode === 'playing' && game.voices && game.voices.activeLine && !game.showAutomap) {
    const ln = game.voices.activeLine;
    const fade = Math.min(1, ln.timer * 2.5, (ln.total - ln.timer) * 6 + 0.25);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.font = 'bold 10.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    const text = `RED: "${ln.text}"`;
    const w = Math.min(VIEW_W - 216, ctx.measureText(text).width + 20);
    const qy = VIEW_H - 39;
    ctx.fillStyle = 'rgba(16, 5, 14, 0.86)';
    ctx.fillRect(cx - w / 2, qy, w, 17);
    ctx.strokeStyle = '#d92b40';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - w / 2 + 0.5, qy + 0.5, w - 1, 16);
    ctx.fillStyle = '#ffe599';
    ctx.fillText(text, cx, qy + 12, w - 14);
    ctx.restore();
  }

  // Compact Bottom-Left Movement & Fury Status: Cloak Dash + Blood Moon Fury Bar + CROUCH Badge!
  if (game.mode === 'playing' && !game.showAutomap) {
    const dashReady = Math.max(0, 1 - (player.dashCooldown || 0) / 1.35);
    const bx = 8;
    const by = VIEW_H - 18;
    ctx.fillStyle = 'rgba(12, 6, 14, 0.72)';
    ctx.fillRect(bx, by, 68, 12);
    ctx.fillStyle = '#2a1622';
    ctx.fillRect(bx + 32, by + 4, 32, 4);
    ctx.fillStyle = dashReady >= 0.99 ? '#f2c14e' : '#c92a40';
    ctx.fillRect(bx + 32, by + 4, Math.round(32 * dashReady), 4);
    ctx.font = 'bold 8.5px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = dashReady >= 0.99 ? '#ffe394' : '#9c8a96';
    ctx.fillText('DASH', bx + 4, by + 9);

    // Blood Moon Overdrive / Fury Bar
    const fx = bx + 72;
    const inOD = (game.overdriveTimer || 0) > 0;
    const furyRatio = inOD ? Math.max(0, game.overdriveTimer / 6.2) : Math.min(1, (game.fury || 0) / 100);
    const furyFull = !inOD && (game.fury || 0) >= 100;
    const fw = furyFull ? 96 : 74;
    ctx.fillStyle = inOD ? 'rgba(65, 12, 22, 0.85)' : 'rgba(12, 6, 14, 0.72)';
    ctx.fillRect(fx, by, fw, 12);
    if (furyFull) {
      const blink = Math.floor(time * 6) % 2 === 0;
      ctx.strokeStyle = blink ? '#ffe275' : '#ff384e';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx + 0.5, by + 0.5, fw - 1, 11);
      ctx.fillStyle = blink ? '#ffe88a' : '#ff6b7c';
      ctx.fillText('[Q] OVERDRIVE!', fx + 5, by + 9);
    } else {
      ctx.fillStyle = '#2a121b';
      ctx.fillRect(fx + 32, by + 4, 38, 4);
      ctx.fillStyle = inOD ? '#ffbe42' : '#d62642';
      ctx.fillRect(fx + 32, by + 4, Math.round(38 * furyRatio), 4);
      ctx.fillStyle = inOD ? '#ffe484' : '#b89ea8';
      ctx.fillText(inOD ? 'FURY!' : 'FURY', fx + 4, by + 9);
    }

    let nextBadgeX = fx + fw + 4;
    let badgeRowY = by;
    const maxBadgeRight = VIEW_W - 106;
    const placeBadge = (bw) => {
      if (nextBadgeX + bw > maxBadgeRight) {
        nextBadgeX = bx;
        badgeRowY = by - 14;
      }
      const out = { x: nextBadgeX, y: badgeRowY };
      nextBadgeX += bw + 4;
      return out;
    };
    if (player.crouch > 0.35) {
      const pos = placeBadge(46);
      ctx.fillStyle = 'rgba(12, 6, 14, 0.76)';
      ctx.fillRect(pos.x, pos.y, 46, 12);
      ctx.fillStyle = '#d4e6fa';
      ctx.fillText('CROUCH', pos.x + 5, pos.y + 9);
    }
    if ((game.tomeTimer || 0) > 0) {
      const pos = placeBadge(58);
      ctx.fillStyle = 'rgba(58, 22, 8, 0.86)';
      ctx.fillRect(pos.x, pos.y, 58, 12);
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, 57, 11);
      ctx.fillStyle = '#ffe580';
      ctx.fillText(`TOME ${Math.ceil(game.tomeTimer)}s`, pos.x + 4, pos.y + 9);
    }
    if ((game.wardTimer || 0) > 0) {
      const pos = placeBadge(56);
      ctx.fillStyle = 'rgba(10, 42, 22, 0.86)';
      ctx.fillRect(pos.x, pos.y, 56, 12);
      ctx.strokeStyle = '#62f298';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, 55, 11);
      ctx.fillStyle = '#92ffba';
      ctx.fillText(`WARD ${Math.ceil(game.wardTimer)}s`, pos.x + 4, pos.y + 9);
    }
    if ((game.berserkTimer || 0) > 0) {
      const pos = placeBadge(56);
      ctx.fillStyle = 'rgba(58, 8, 18, 0.86)';
      ctx.fillRect(pos.x, pos.y, 56, 12);
      ctx.strokeStyle = '#ff475a';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, 55, 11);
      ctx.fillStyle = '#ff8a96';
      ctx.fillText(`RAGE ${Math.ceil(game.berserkTimer)}s`, pos.x + 4, pos.y + 9);
    }
    if ((game.chillTimer || 0) > 0) {
      const pos = placeBadge(56);
      ctx.fillStyle = 'rgba(10, 34, 52, 0.88)';
      ctx.fillRect(pos.x, pos.y, 56, 12);
      ctx.strokeStyle = '#7ce2ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, 55, 11);
      ctx.fillStyle = '#b4f0ff';
      ctx.fillText(`CHILL ${Math.ceil(game.chillTimer)}s`, pos.x + 4, pos.y + 9);
    }
    if ((player.z || 0) < -0.58) {
      const depthStr = `DEPTH ${player.z.toFixed(1)}m`;
      const pos = placeBadge(64);
      ctx.fillStyle = 'rgba(8, 26, 32, 0.86)';
      ctx.fillRect(pos.x, pos.y, 64, 12);
      ctx.strokeStyle = '#4ad4c4';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, 63, 11);
      ctx.fillStyle = '#8ef5ea';
      ctx.fillText(depthStr, pos.x + 4, pos.y + 9);
    }
    if (game.onSlickIce) {
      const pos = placeBadge(46);
      ctx.fillStyle = 'rgba(10, 32, 48, 0.86)';
      ctx.fillRect(pos.x, pos.y, 46, 12);
      ctx.strokeStyle = '#86e8ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, 45, 11);
      ctx.fillStyle = '#c8f6ff';
      ctx.fillText('ICE!', pos.x + 10, pos.y + 9);
    }
    if (game.difficulty === 'nightmare' || game.difficulty === 'hard') {
      const isNm = game.difficulty === 'nightmare';
      const lbl = isNm ? 'NIGHTMARE' : 'BLOOD MOON';
      const w = isNm ? 64 : 68;
      const pos = placeBadge(w);
      ctx.fillStyle = isNm ? 'rgba(64, 6, 16, 0.9)' : 'rgba(38, 10, 18, 0.84)';
      ctx.fillRect(pos.x, pos.y, w, 12);
      ctx.strokeStyle = isNm ? '#ff3852' : '#d86472';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x + 0.5, pos.y + 0.5, w - 1, 11);
      ctx.fillStyle = isNm ? '#ff7082' : '#f2b8be';
      ctx.fillText(lbl, pos.x + 4, pos.y + 9);
    }

    // HEXEN TACTICAL ARTIFACT BELT WIDGET (Bottom-Right corner above status bar!)
    const inv = player.inventory;
    if (inv) {
      const owned = getOwnedArtifacts(player);
      const selId = owned.includes(inv.selected) ? inv.selected : (owned[0] || null);
      const abW = 92;
      const abH = 32;
      const abX = VIEW_W - abW - 8;
      const abY = VIEW_H - abH - 6;
      ctx.fillStyle = 'rgba(14, 7, 18, 0.84)';
      ctx.fillRect(abX, abY, abW, abH);
      ctx.strokeStyle = selId ? (ARTIFACT_DEFS[selId].color || '#e0ac48') : '#4a3548';
      ctx.lineWidth = 1;
      ctx.strokeRect(abX + 0.5, abY + 0.5, abW - 1, abH - 1);

      if (selId) {
        const def = ARTIFACT_DEFS[selId];
        const cnt = inv.counts[selId] || 0;
        const icon = sprites.pickups[def.spriteKey];
        if (icon) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(icon.canvas, abX + 3, abY + 3, 26, 26);
        }
        ctx.textAlign = 'left';
        ctx.font = 'bold 8.5px "Courier New", monospace';
        ctx.fillStyle = def.color;
        ctx.fillText(def.short, abX + 32, abY + 11);
        ctx.fillStyle = '#ffe8a3';
        ctx.font = 'bold 10px "Courier New", monospace';
        ctx.fillText(`x${cnt}`, abX + 32, abY + 23);
        ctx.fillStyle = '#a896a8';
        ctx.font = 'bold 7.5px "Courier New", monospace';
        ctx.fillText(owned.length > 1 ? '[Z] [/]' : '[Z] USE', abX + 52, abY + 23);
      } else {
        ctx.textAlign = 'center';
        ctx.font = 'bold 8px "Courier New", monospace';
        ctx.fillStyle = '#6c5a6c';
        ctx.fillText('NO ARTIFACT', abX + abW / 2, abY + 19);
      }
    }

    // Active Killstreak Combo Meter (top-right, cleanly below radar if open!)
    if (game.killStreak >= 2 && game.killStreakTimer > 0) {
      const ky = game.showRadar ? 96 : 30;
      const kLabel = `${game.killStreak}x STREAK`;
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.textAlign = 'right';
      const kw = ctx.measureText(kLabel).width + 14;
      ctx.fillStyle = 'rgba(20, 6, 14, 0.82)';
      ctx.fillRect(VIEW_W - kw - 10, ky, kw, 18);
      ctx.strokeStyle = game.killStreak >= 4 ? '#ff384e' : '#f2be52';
      ctx.lineWidth = 1;
      ctx.strokeRect(VIEW_W - kw - 9.5, ky + 0.5, kw - 1, 17);
      ctx.fillStyle = game.killStreak >= 4 ? '#ff7080' : '#ffe278';
      ctx.fillText(kLabel, VIEW_W - 16, ky + 11);
      // Decay timer bar underneath
      const kRatio = Math.max(0, game.killStreakTimer / 4.6);
      ctx.fillStyle = game.killStreak >= 4 ? '#ff384e' : '#f2be52';
      ctx.fillRect(VIEW_W - kw - 8, ky + 15, Math.round((kw - 4) * kRatio), 2);
    }
  }

  // ------------------------------------------------------------------
  // 6. CLASSIC DOOM AUTOMAP (Tab) OR SLEEK CORNER RADAR (R)
  // ------------------------------------------------------------------
  if (game.mode === 'playing' && game.showAutomap) {
    renderAutomap(ctx, game);
  } else if (game.mode === 'playing' && game.showRadar) {
    renderCornerRadar(ctx, game);
  }

  // ------------------------------------------------------------------
  // 7. SCULPTED GOTHIC STONE & BRASS DOOM STATUS BAR (560 x 64)
  // ------------------------------------------------------------------
  const y0 = VIEW_H;
  ctx.drawImage(getHudBackdrop(), 0, y0);

  const wDef = getWeaponDef(player.weapon);
  const curAmmo = wDef.ammoType ? (player.ammo[wDef.ammoType] || 0) : '∞';

  const drawGlowNum = (text, x, y, color) => {
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillText(text, x + 1, y + 2);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };

  // AMMO (pulses urgently when low!)
  const lowAmmo = wDef.ammoType && curAmmo <= 4 && curAmmo > 0;
  const ammoPulse = lowAmmo && Math.floor(time * 7) % 2 === 0 ? '#ffe066' : (curAmmo === 0 ? '#6e333c' : '#f03046');
  drawGlowNum(String(curAmmo), 55, y0 + 36, ammoPulse);
  ctx.font = 'bold 9.5px "Courier New", monospace';
  ctx.fillStyle = '#ccb6a4';
  ctx.fillText(wDef.ammoType ? wDef.ammoType.toUpperCase() : 'MELEE', 55, y0 + 53);

  // HEALTH (glows gold when Soul-Sphere Overcharged above 100%!)
  const hpCol = game.godMode ? '#ffe878' : player.hp > 100 ? '#ffd858' : player.hp <= 25 ? '#ff384e' : '#f03046';
  drawGlowNum(`${Math.max(0, Math.ceil(player.hp))}%`, 162, y0 + 36, hpCol);
  ctx.font = 'bold 9.5px "Courier New", monospace';
  ctx.fillStyle = '#ccb6a4';
  ctx.fillText(game.godMode ? 'IMMORTAL' : 'HEALTH', 162, y0 + 53);

  // ARMS (1-8)
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.fillStyle = '#ccb6a4';
  ctx.fillText('ARMS', 253, y0 + 18);
  const slots = [
    { num: '1', id: 'hatchet', x: 230, y: y0 + 35 },
    { num: '2', id: 'flintlock', x: 245, y: y0 + 35 },
    { num: '3', id: 'shotgun', x: 261, y: y0 + 35 },
    { num: '4', id: 'crossbow', x: 276, y: y0 + 35 },
    { num: '5', id: 'lantern', x: 230, y: y0 + 53 },
    { num: '6', id: 'crankgun', x: 245, y: y0 + 53 },
    { num: '7', id: 'mortar', x: 261, y: y0 + 53 },
    { num: '8', id: 'grimoire', x: 276, y: y0 + 53 },
  ];
  ctx.font = 'bold 12px "Courier New", monospace';
  for (const s of slots) {
    const owned = player.weapons.has(s.id);
    const active = player.weapon === s.id;
    ctx.fillStyle = active ? '#ffe275' : owned ? '#e04658' : '#3d3340';
    ctx.fillText(s.num, s.x, s.y);
  }

  // ANIMATED BESPOKE RED RIDING HOOD PORTRAIT (52x52 crisp — animates while delivering Duke quips!)
  const tier = getPortraitTier(player.hp);
  let expr = player.faceExpr || 'center';
  if (game.voices && game.voices.isTalking() && tier !== 'dead') {
    expr = Math.floor(time * 8) % 2 === 0 ? 'grin' : 'angry';
  } else if (player.faceTimer <= 0 && tier !== 'dead') {
    const cycle = Math.floor(time * 0.72) % 4;
    expr = cycle === 1 ? 'left' : cycle === 3 ? 'right' : 'center';
  }
  const portrait = sprites.portraits[tier][expr] || sprites.portraits[tier].center;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(portrait.canvas, 294, y0 + 8, 52, 52);

  // CLOAK ARMOR
  drawGlowNum(`${Math.ceil(player.armor)}%`, 405, y0 + 36, player.armor > 0 ? '#87ccff' : '#6c6473');
  ctx.font = 'bold 9.5px "Courier New", monospace';
  ctx.fillStyle = '#ccb6a4';
  ctx.fillText('CLOAK', 405, y0 + 53);

  // KEYS
  ctx.font = 'bold 8.5px "Courier New", monospace';
  ctx.fillStyle = '#ccb6a4';
  ctx.fillText('KEYS', 494, y0 + 18);
  const keyDefs = [
    { key: 'brass', y: y0 + 24, col: '#f2c249', label: 'BR' },
    { key: 'silver', y: y0 + 36, col: '#d4e6fa', label: 'SL' },
    { key: 'ruby', y: y0 + 48, col: '#ff3850', label: 'RB' },
  ];
  for (const kd of keyDefs) {
    const has = player.keys.has(kd.key);
    ctx.fillStyle = has ? kd.col : '#2a222d';
    ctx.fillRect(472, kd.y, 17, 7);
    if (has) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(474, kd.y + 1, 5, 2);
    }
    ctx.fillStyle = has ? kd.col : '#4d4152';
    ctx.textAlign = 'left';
    ctx.fillText(kd.label, 495, kd.y + 7);
  }

  // STAGE, SCORE & RESERVES
  ctx.textAlign = 'left';
  ctx.font = 'bold 10.5px "Courier New", monospace';
  ctx.fillStyle = '#f2be52';
  ctx.fillText(level.id, 538, y0 + 19);
  ctx.textAlign = 'right';
  ctx.font = 'bold 8.5px "Courier New", monospace';
  ctx.fillStyle = '#ffe588';
  ctx.fillText(`${game.score || 0}`, 628, y0 + 19);
  ctx.textAlign = 'left';
  ctx.font = 'bold 9.5px "Courier New", monospace';
  ctx.fillStyle = player.upgrades?.bandolier ? '#ffe278' : '#b5a3b0';
  ctx.fillText(`SHL ${String(player.ammo.shells).padStart(2, '0')}`, 538, y0 + 34);
  ctx.fillText(`BLT ${String(player.ammo.bolts).padStart(2, '0')}`, 538, y0 + 46);
  ctx.fillText(`EMB ${String(player.ammo.embers).padStart(2, '0')}`, 538, y0 + 57);

  // 3 Permanent Secret Relic Slots (Bandolier / Velvet Lining / Fury Idol)
  const upg = player.upgrades || {};
  const relicSlots = [
    { key: 'bandolier', sp: 'upgrade_bandolier', y: y0 + 24, col: '#f2be52' },
    { key: 'vitality', sp: 'upgrade_vitality', y: y0 + 36, col: '#ff5c72' },
    { key: 'fury', sp: 'upgrade_fury', y: y0 + 48, col: '#ff3850' },
  ];
  for (const rs of relicSlots) {
    const owned = !!upg[rs.key];
    ctx.fillStyle = owned ? 'rgba(38, 18, 28, 0.95)' : '#140e18';
    ctx.fillRect(615, rs.y, 13, 11);
    ctx.strokeStyle = owned ? rs.col : '#35283a';
    ctx.lineWidth = 1;
    ctx.strokeRect(615.5, rs.y + 0.5, 12, 10);
    if (owned && sprites.pickups[rs.sp]) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprites.pickups[rs.sp].canvas, 616, rs.y + 1, 11, 9);
    }
  }
}

function renderAutomap(ctx, game) {
  const { level, player } = game;
  const tile = Math.max(6, Math.min(11, Math.floor(264 / Math.max(level.h, 1)), Math.floor(560 / Math.max(level.w, 1))));
  const mapW = level.w * tile;
  const mapH = level.h * tile;
  const ox = Math.floor((VIEW_W - mapW) / 2);
  const oy = Math.floor((VIEW_H - mapH) / 2) + 4;

  const objText = game.getCurrentObjective ? game.getCurrentObjective() : '';
  const parStr = level.parTime ? ` • PAR ${Math.floor(level.parTime / 60)}:${String(level.parTime % 60).padStart(2, '0')}` : '';
  const footerText = `KILLS ${game.kills}/${game.enemies.length} • SECRETS ${game.secretsFound}/${level.totalSecrets} • SCORE ${game.score || 0}${parStr}`;
  const depthTag = (player.z || 0) < -0.58 ? ` • DEPTH ${player.z.toFixed(1)}m` : '';
  const titleText = `${level.name}${depthTag} — AUTOMAP (TAB)`;
  ctx.save();
  ctx.font = 'bold 9px "Courier New", monospace';
  const footerW = Math.ceil(ctx.measureText(footerText).width);
  ctx.font = 'bold 10px "Courier New", monospace';
  const titleW = Math.ceil(ctx.measureText(titleText).width);
  const boxW = Math.min(VIEW_W - 16, Math.max(mapW + 28, footerW + 26, titleW + 24));
  const boxX = Math.floor((VIEW_W - boxW) / 2);
  ctx.fillStyle = 'rgba(10, 7, 14, 0.9)';
  ctx.fillRect(boxX, oy - 24, boxW, mapH + 46);
  ctx.strokeStyle = '#c42e40';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX + 0.5, oy - 23.5, boxW - 1, mapH + 45);

  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2be52';
  ctx.fillText(titleText, VIEW_W / 2, oy - 10);

  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      if (!level.explored[y][x]) continue;
      const cell = level.grid[y][x];
      const rx = ox + x * tile;
      const ry = oy + y * tile;
      if (cell === 0) {
        const fc = level.floorGrid?.[y]?.[x] || 0;
        const fh = level.floorHGrid?.[y]?.[x] || 0;
        ctx.fillStyle = fc === 4 ? '#1e5c2c'
          : fc === 5 ? '#7c2414'
          : fc === 6 ? '#244862'
          : fc === 7 ? '#3d3748'
          : fc === 8 ? '#23171b'
          : fc === 9 ? '#8c32c8'
          : fc === 10 ? '#0e3642'
          : fh < -0.55 ? '#0d1e28'
          : fh > 0.3 ? '#342840' : fh > 0.05 ? '#271e33' : fh < -0.1 ? '#110d18' : '#1b1524';
        ctx.fillRect(rx, ry, tile, tile);
        // Classic DOOM vector-style elevation step contour edges!
        ctx.fillStyle = 'rgba(220, 178, 96, 0.45)';
        if (x + 1 < level.w && level.grid[y][x + 1] === 0 && Math.abs((level.floorHGrid[y][x + 1] || 0) - fh) > 0.12) {
          ctx.fillRect(rx + tile - 1, ry, 1, tile);
        }
        if (y + 1 < level.h && level.grid[y + 1][x] === 0 && Math.abs((level.floorHGrid[y + 1][x] || 0) - fh) > 0.12) {
          ctx.fillRect(rx, ry + tile - 1, tile, 1);
        }
      } else if (isDoorTile(cell)) {
        ctx.fillStyle =
          cell === 11 ? '#f0be46' :
          cell === 12 ? '#d4e6fa' :
          cell === 13 ? '#ff384e' :
          cell === 25 ? '#46e888' : '#a67648';
        ctx.fillRect(rx + 1, ry + 1, tile - 2, tile - 2);
      } else if (cell === 23 || cell === 24) {
        ctx.fillStyle = cell === 24 ? '#46e888' : '#ff4d66';
        ctx.fillRect(rx, ry, tile, tile);
      } else if (isSeeThroughWall(cell)) {
        ctx.fillStyle = cell === 17 ? '#80887e' : '#68768c';
        ctx.fillRect(rx + 2, ry + 2, tile - 4, tile - 4);
      } else if (cell === 14) {
        ctx.fillStyle = '#3be082';
        ctx.fillRect(rx, ry, tile, tile);
      } else if (cell === 27) {
        ctx.fillStyle = '#2d5c5a';
        ctx.fillRect(rx, ry, tile, tile);
      } else if (cell === 21) {
        ctx.fillStyle = '#5298b8';
        ctx.fillRect(rx, ry, tile, tile);
      } else if (cell === 22) {
        ctx.fillStyle = '#b4a282';
        ctx.fillRect(rx, ry, tile, tile);
      } else if (cell === 20) {
        ctx.fillStyle = '#9e3824';
        ctx.fillRect(rx, ry, tile, tile);
      } else {
        ctx.fillStyle = '#732e3d';
        ctx.fillRect(rx, ry, tile, tile);
      }
    }
  }

  // Draw pulsing Hexen/DOOM mechanical link lines between explored Switches and Switch Gates!
  if (level.switches && level.switches.length > 0) {
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    for (const sw of level.switches) {
      if (!level.explored[sw.y]?.[sw.x]) continue;
      for (const door of level.doors.values()) {
        if (door.tile !== 25) continue;
        ctx.strokeStyle = sw.activated ? 'rgba(82, 245, 148, 0.65)' : 'rgba(255, 88, 112, 0.48)';
        ctx.beginPath();
        ctx.moveTo(ox + (sw.x + 0.5) * tile, oy + (sw.y + 0.5) * tile);
        ctx.lineTo(ox + (door.x + 0.5) * tile, oy + (door.y + 0.5) * tile);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  for (const pk of game.pickups) {
    if (pk.collected) continue;
    const mx = Math.floor(pk.x);
    const my = Math.floor(pk.y);
    if (!level.explored[my] || !level.explored[my][mx]) continue;
    if (pk.type.startsWith('key_')) {
      ctx.fillStyle = pk.type === 'key_brass' ? '#f0be46' : pk.type === 'key_silver' ? '#ffffff' : '#ff384e';
      ctx.fillRect(ox + pk.x * tile - 2.5, oy + pk.y * tile - 2.5, 5, 5);
    } else if (pk.type === 'treasure' || pk.type === 'soulsphere') {
      ctx.fillStyle = '#ffe275';
      ctx.fillRect(ox + pk.x * tile - 1.5, oy + pk.y * tile - 1.5, 3, 3);
    } else if (pk.type.startsWith('art_')) {
      ctx.fillStyle = '#7ce8ff';
      ctx.fillRect(ox + pk.x * tile - 1.5, oy + pk.y * tile - 1.5, 3, 3);
    }
  }

  const px = ox + player.x * tile;
  const py = oy + player.y * tile;
  const dx = Math.cos(player.angle);
  const dy = Math.sin(player.angle);
  ctx.strokeStyle = '#ff384b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px - dx * 5, py - dy * 5);
  ctx.lineTo(px + dx * 7, py + dy * 7);
  ctx.stroke();
  ctx.fillStyle = '#ffe88a';
  ctx.fillRect(px - 2, py - 2, 4, 4);

  // Automap Footer: Objective + Live Kills / Secrets!
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8d7c5';
  ctx.fillText(footerText, VIEW_W / 2, oy + mapH + 14);
  ctx.restore();
}

function renderCornerRadar(ctx, game) {
  const { level, player } = game;
  const size = 76;
  const ox = VIEW_W - size - 10;
  const oy = 10;
  const radiusTiles = 6.5;
  const scale = (size / 2) / radiusTiles;
  const cx = ox + size / 2;
  const cy = oy + size / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, size, size);
  ctx.fillStyle = 'rgba(10, 6, 14, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(218, 162, 68, 0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.clip();

  // Draw explored tiles around player rotated so player always faces UP!
  const cos = Math.cos(-player.angle - Math.PI / 2);
  const sin = Math.sin(-player.angle - Math.PI / 2);
  const toScreen = (wx, wy) => {
    const dx = wx - player.x;
    const dy = wy - player.y;
    return [cx + (dx * cos - dy * sin) * scale, cy + (dx * sin + dy * cos) * scale];
  };

  for (let y = Math.max(0, Math.floor(player.y - radiusTiles)); y <= Math.min(level.h - 1, Math.ceil(player.y + radiusTiles)); y++) {
    for (let x = Math.max(0, Math.floor(player.x - radiusTiles)); x <= Math.min(level.w - 1, Math.ceil(player.x + radiusTiles)); x++) {
      if (!level.explored[y][x]) continue;
      const cell = level.grid[y][x];
      if (cell === 0) continue;
      const [sx, sy] = toScreen(x + 0.5, y + 0.5);
      ctx.fillStyle = isDoorTile(cell) ? '#e8b53a' : cell === 14 ? '#3be082' : isSeeThroughWall(cell) ? '#728096' : '#7a3140';
      ctx.fillRect(sx - scale * 0.45, sy - scale * 0.45, scale * 0.9, scale * 0.9);
    }
  }

  // Alerted enemy blips (only shown if inside explored line-of-sight areas — never behind closed doors!)
  for (const e of game.enemies) {
    if (!e.alive || !e.alerted) continue;
    const ex = Math.floor(e.x), ey = Math.floor(e.y);
    if (!level.explored[ey] || !level.explored[ey][ex]) continue;
    if (Math.hypot(e.x - player.x, e.y - player.y) > radiusTiles) continue;
    const [sx, sy] = toScreen(e.x, e.y);
    ctx.fillStyle = e.isBoss ? '#ffda47' : '#ff3347';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  }

  // Player center arrow pointing UP
  ctx.fillStyle = '#ffe88a';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 4);
  ctx.lineTo(cx - 3, cy + 3);
  ctx.lineTo(cx + 3, cy + 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
