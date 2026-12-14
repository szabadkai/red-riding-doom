// Upgraded Web Audio Retro SFX (Surface Footsteps, Thunder, Crunchier Shotgun, Boss Roars)
// + Heavier Gothic-Metal / Haunted Harpsichord DOOM Soundtrack!

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicEnabled = true;
    this.musicTimer = null;
    this.musicMode = 'e1m1';
    this.step = 0;
    this.noiseBuffer = null;
    this._spatialPan = 0;
    this._spatialGain = 1.0;
  }

  /**
   * Play any SFX positioned in 3D stereo space relative to Red's position & facing angle!
   */
  withSpatial(srcX, srcY, player, fn) {
    if (!player) { fn(); return; }
    const dx = srcX - player.x;
    const dy = srcY - player.y;
    const dist = Math.hypot(dx, dy);
    const rightX = -Math.sin(player.angle);
    const rightY = Math.cos(player.angle);
    this._spatialPan = Math.max(-0.92, Math.min(0.92, (dx * rightX + dy * rightY) / Math.max(1.1, dist)));
    this._spatialGain = Math.max(0.18, Math.min(1.0, 1.08 - dist / 15.5));
    try {
      fn();
    } finally {
      this._spatialPan = 0;
      this._spatialGain = 1.0;
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.48;
      this.master.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.25 : 0;
      this.musicGain.connect(this.master);

      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 1.5;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.25 : 0, this.ctx.currentTime, 0.04);
    }
  }

  setMusicMode(mode = 'e1m1') {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.musicTimer) {
      this.stopMusic();
      this.startMusic();
    }
  }

  startMusic() {
    this.unlock();
    if (this.musicTimer) return;

    // 4 Stage-Adaptive Retro Metal / Gothic Harpsichord Soundtracks!
    const TRACKS = {
      e1m1: {
        tempo: 138,
        riff: [
          73.42, 73.42, 146.83, 73.42, 73.42, 130.81, 73.42, 73.42,
          116.54, 73.42, 73.42, 110.00, 73.42, 116.54, 130.81, 110.00,
          73.42, 73.42, 146.83, 73.42, 73.42, 155.56, 73.42, 73.42,
          146.83, 130.81, 116.54, 110.00, 98.00, 110.00, 116.54, 82.41,
        ],
        lead: [
          587.33, 0, 698.46, 0, 659.25, 0, 587.33, 523.25,
          466.16, 0, 440.0, 0, 466.16, 523.25, 587.33, 0,
          587.33, 0, 880.0, 0, 783.99, 0, 698.46, 659.25,
          587.33, 0, 523.25, 466.16, 440.0, 0, 392.0, 440.0,
        ],
      },
      e1m2: {
        tempo: 150,
        riff: [
          82.41, 0, 82.41, 98.0, 82.41, 0, 110.0, 82.41,
          82.41, 0, 82.41, 123.47, 116.54, 110.0, 98.0, 82.41,
          65.41, 0, 65.41, 82.41, 73.42, 0, 98.0, 73.42,
          82.41, 82.41, 98.0, 82.41, 116.54, 110.0, 98.0, 73.42,
        ],
        lead: [
          329.63, 0, 493.88, 0, 466.16, 0, 440.0, 392.0,
          329.63, 0, 293.66, 0, 329.63, 392.0, 440.0, 0,
          329.63, 0, 659.25, 0, 587.33, 0, 493.88, 466.16,
          440.0, 392.0, 329.63, 0, 293.66, 329.63, 246.94, 0,
        ],
      },
      e1m3: {
        tempo: 144,
        riff: [
          65.41, 0, 130.81, 0, 77.78, 0, 155.56, 0,
          73.42, 0, 146.83, 0, 98.0, 0, 92.5, 0,
          65.41, 65.41, 130.81, 0, 77.78, 77.78, 155.56, 0,
          87.31, 0, 77.78, 0, 73.42, 0, 61.74, 0,
        ],
        lead: [
          523.25, 622.25, 783.99, 622.25, 523.25, 622.25, 830.61, 783.99,
          587.33, 698.46, 880.0, 698.46, 493.88, 587.33, 783.99, 698.46,
          523.25, 622.25, 1046.5, 932.33, 830.61, 783.99, 698.46, 622.25,
          587.33, 0, 493.88, 0, 523.25, 0, 392.0, 0,
        ],
      },
      boss: {
        tempo: 112,
        riff: [
          65.41, 65.41, 65.41, 130.81, 65.41, 65.41, 123.47, 65.41,
          65.41, 65.41, 116.54, 65.41, 110.0, 116.54, 123.47, 98.0,
          65.41, 65.41, 65.41, 155.56, 65.41, 65.41, 146.83, 65.41,
          130.81, 123.47, 116.54, 110.0, 98.0, 87.31, 82.41, 73.42,
        ],
        lead: [
          523.25, 523.25, 783.99, 0, 739.99, 0, 698.46, 622.25,
          587.33, 0, 622.25, 698.46, 783.99, 830.61, 783.99, 0,
          1046.5, 0, 932.33, 0, 830.61, 783.99, 698.46, 622.25,
          587.33, 622.25, 698.46, 783.99, 622.25, 587.33, 493.88, 0,
        ],
      },
    };
    const track = TRACKS[this.musicMode] || TRACKS.e1m1;
    const riff = track.riff;
    const lead = track.lead;

    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.step % riff.length;
      const bar = Math.floor(this.step / 16) % 4;
      const isBoss = this.musicMode === 'boss';

      // Palm-muted dual-oscillator power-chord DOOM guitar bass!
      const f = riff[idx];
      if (f > 0) {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(f, now);
        osc2.frequency.setValueAtTime(f * 1.498, now); // Power fifth!
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(isBoss ? 920 : 720, now);
        filt.frequency.exponentialRampToValueAtTime(175, now + 0.13);
        g.gain.setValueAtTime(isBoss ? 0.27 : 0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc1.connect(filt);
        osc2.connect(filt);
        filt.connect(g).connect(this.musicGain);
        osc1.start(now); osc2.start(now);
        osc1.stop(now + 0.15); osc2.stop(now + 0.15);
      }

      // Haunted Gothic Harpsichord / Crypt Organ melody
      const lf = lead[idx];
      if (lf > 0 && (bar >= 2 || this.musicMode === 'e1m3' || isBoss)) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = this.musicMode === 'e1m2' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(lf, now);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = lf * 2;
        g.gain.setValueAtTime(this.musicMode === 'e1m3' ? 0.13 : 0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(bp).connect(g).connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Driving metal kick + snappy snare + hi-hat (double-kick in Boss & Crypt!)
      if (idx % 4 === 0 || idx === 14 || (isBoss && idx % 2 === 0)) this._drumKick(now);
      if (idx % 8 === 4 || (isBoss && idx % 4 === 2)) this._drumSnare(now);
      if (idx % 2 === 1) this._drumHat(now);

      this.step++;
    }, track.tempo);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _drumKick(now) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.09);
    g.gain.setValueAtTime(0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  _drumSnare(now) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(bp).connect(g).connect(this.musicGain);
    src.start(now);
    src.stop(now + 0.12);
  }

  _drumHat(now) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    src.connect(hp).connect(g).connect(this.musicGain);
    src.start(now);
    src.stop(now + 0.035);
  }

  _destNode() {
    if (this._spatialPan !== 0 && this.ctx && typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = this._spatialPan;
      p.connect(this.sfxGain);
      return p;
    }
    return this.sfxGain;
  }

  _noise(dur, freq, type, vol, startDelay = 0) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + startDelay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.002, vol * this._spatialGain), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt).connect(g).connect(this._destNode());
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  _tone(f0, f1, dur, type, vol, startDelay = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startDelay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    g.gain.setValueAtTime(Math.max(0.002, vol * this._spatialGain), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(this._destNode());
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playFootstep(surface = 'forest') {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (surface === 'wood') {
      this._tone(125, 62, 0.055, 'triangle', 0.14);
      this._noise(0.04, 900, 'bandpass', 0.09);
    } else if (surface === 'stone' || surface === 'cobble') {
      this._noise(0.045, 2100, 'bandpass', 0.11);
      this._tone(160, 85, 0.04, 'sine', 0.09);
    } else {
      // Crunchy forest leaves & moss
      this._noise(0.075, 1350, 'bandpass', 0.12);
    }
  }

  playJump() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(130, 290, 0.09, 'triangle', 0.18);
    this._noise(0.07, 1600, 'bandpass', 0.1);
  }

  playLand(intensity = 0.5) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const vol = Math.min(0.42, 0.14 + intensity * 0.28);
    this._tone(115, 38, 0.11, 'sine', vol);
    this._noise(0.08, 720, 'lowpass', vol * 0.85);
  }

  playDash() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Crisp crimson cloak wind-whip burst!
    this._noise(0.16, 2200, 'bandpass', 0.36);
    this._tone(360, 120, 0.14, 'triangle', 0.22);
  }

  playHeadshot() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Metallic silver-bullet critical ping + crunch!
    this._tone(1180, 1760, 0.08, 'triangle', 0.34);
    this._tone(1760, 2340, 0.11, 'sine', 0.22, 0.03);
    this._noise(0.07, 1900, 'bandpass', 0.26);
  }

  playKillstreak(count = 2) {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const base = Math.min(880, 392 + count * 65);
    this._tone(base, base * 1.25, 0.11, 'triangle', 0.24);
    this._tone(base * 1.5, base * 1.5, 0.16, 'sine', 0.2, 0.07);
  }

  playParry() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Metallic steel axe deflection ring + arcane bounce!
    this._tone(940, 1880, 0.12, 'triangle', 0.42);
    this._tone(1410, 2820, 0.16, 'sine', 0.28, 0.03);
    this._noise(0.08, 3200, 'highpass', 0.28);
  }

  playOverdrive() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Rising Blood Moon power-chord ignition!
    this._tone(110, 220, 0.35, 'sawtooth', 0.36);
    this._tone(165, 330, 0.35, 'square', 0.26, 0.04);
    this._tone(220, 440, 0.42, 'sawtooth', 0.3, 0.1);
    this._noise(0.32, 1200, 'bandpass', 0.32);
  }

  playPumpkinSmash() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._noise(0.14, 980, 'bandpass', 0.44);
    this._tone(185, 58, 0.13, 'triangle', 0.32);
  }

  playLift(rising = true) {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Heavy stone-and-chain mechanical platform grind!
    this._noise(0.48, 280, 'lowpass', 0.32);
    this._tone(rising ? 64 : 92, rising ? 98 : 54, 0.46, 'sawtooth', 0.14);
    this._tone(rising ? 180 : 210, rising ? 240 : 140, 0.22, 'square', 0.07, 0.12);
  }

  playWaveHorn() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Deep ominous gothic hunting horn heralding a new Blood Moon Wave!
    this._tone(146.83, 146.83, 0.36, 'sawtooth', 0.26, 0);
    this._tone(220.0, 220.0, 0.52, 'sawtooth', 0.28, 0.28);
    this._tone(174.61, 146.83, 0.65, 'triangle', 0.32, 0.56);
  }

  playThunder() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._noise(1.15, 220, 'lowpass', 0.35);
    this._tone(68, 26, 0.9, 'sawtooth', 0.16);
  }

  playWeapon(kind) {
    this.unlock();
    if (!this.ctx) return;
    if (kind === 'hatchet') {
      this._noise(0.11, 1450, 'bandpass', 0.38);
      this._tone(270, 88, 0.1, 'triangle', 0.3);
    } else if (kind === 'flintlock') {
      this._noise(0.22, 1300, 'lowpass', 0.72);
      this._noise(0.08, 3400, 'highpass', 0.3);
      this._tone(230, 44, 0.16, 'sawtooth', 0.48);
    } else if (kind === 'shotgun') {
      // Earth-shattering DOOM II Super Shotgun double-blast + brass breech-load clack!
      this._noise(0.42, 850, 'lowpass', 1.0);
      this._noise(0.2, 2400, 'bandpass', 0.62);
      this._tone(145, 26, 0.34, 'sawtooth', 0.78);
      this._tone(92, 22, 0.38, 'sine', 0.65);
      // Break-open + shells-in + snap-shut mechanical clicks!
      this._tone(580, 410, 0.045, 'square', 0.16, 0.32);
      this._tone(780, 620, 0.04, 'square', 0.17, 0.48);
      this._tone(420, 290, 0.06, 'sawtooth', 0.22, 0.66);
    } else if (kind === 'crossbow') {
      this._tone(620, 210, 0.075, 'triangle', 0.38);
      this._noise(0.06, 3600, 'highpass', 0.28);
    } else if (kind === 'lantern') {
      this._noise(0.32, 680, 'bandpass', 0.6);
      this._tone(310, 740, 0.19, 'sawtooth', 0.34);
      this._tone(160, 68, 0.28, 'sine', 0.44);
    }
  }

  playMeleeHit() {
    this.unlock();
    this._noise(0.11, 560, 'lowpass', 0.56);
    this._tone(135, 48, 0.12, 'square', 0.4);
  }

  playExplosion() {
    this.unlock();
    this._noise(0.68, 460, 'lowpass', 1.0);
    this._tone(105, 20, 0.58, 'sawtooth', 0.78);
  }

  playEnemyAlert(type) {
    this.unlock();
    if (type === 'wolf' || type === 'werewolf' || type === 'boss') {
      this._tone(195, 490, 0.24, 'sawtooth', 0.24);
      this._tone(490, 240, 0.28, 'sawtooth', 0.2, 0.22);
    } else if (type === 'imp') {
      this._tone(780, 310, 0.2, 'square', 0.22);
    } else {
      this._tone(185, 115, 0.22, 'sawtooth', 0.24);
    }
  }

  playEnemyHurt() {
    this.unlock();
    this._tone(275, 125, 0.09, 'sawtooth', 0.26);
  }

  playEnemyDeath(isBoss = false) {
    this.unlock();
    if (isBoss) {
      this._tone(290, 36, 0.85, 'sawtooth', 0.6);
      this._noise(0.75, 380, 'lowpass', 0.72);
    } else {
      this._tone(245, 58, 0.28, 'sawtooth', 0.36);
      this._noise(0.2, 700, 'lowpass', 0.36);
    }
  }

  playPlayerHurt() {
    this.unlock();
    this._tone(220, 84, 0.19, 'sawtooth', 0.46);
    this._noise(0.15, 500, 'lowpass', 0.48);
  }

  playPickup(kind = 'item') {
    this.unlock();
    if (kind === 'weapon' || kind === 'key') {
      this._tone(440, 440, 0.08, 'square', 0.22, 0);
      this._tone(554, 554, 0.08, 'square', 0.22, 0.07);
      this._tone(659, 880, 0.16, 'square', 0.26, 0.14);
    } else if (kind === 'secret') {
      this._tone(523, 523, 0.1, 'triangle', 0.28, 0);
      this._tone(659, 659, 0.1, 'triangle', 0.28, 0.09);
      this._tone(784, 1046, 0.24, 'triangle', 0.34, 0.18);
    } else {
      this._tone(520, 780, 0.09, 'triangle', 0.25);
    }
  }

  playDoor(opening = true) {
    this.unlock();
    if (opening) {
      // Heavy iron latch clunk + eerie creaking oak slide!
      this._tone(160, 75, 0.07, 'square', 0.28);
      this._noise(0.36, 360, 'lowpass', 0.42, 0.04);
      this._tone(195, 138, 0.28, 'sawtooth', 0.14, 0.06);
      this._tone(138, 112, 0.2, 'triangle', 0.16, 0.22);
    } else {
      // Heavy sliding shut thud
      this._noise(0.3, 300, 'lowpass', 0.34);
      this._tone(120, 62, 0.26, 'triangle', 0.24);
      this._tone(85, 42, 0.09, 'square', 0.28, 0.24);
    }
  }

  playLocked() {
    this.unlock();
    this._tone(180, 138, 0.1, 'square', 0.25);
    this._tone(138, 108, 0.12, 'square', 0.25, 0.1);
  }
}
