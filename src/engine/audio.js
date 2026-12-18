// Punchy Studio-Sculpted Web Audio Engine for RED RIDING DOOM!
// Features:
// - Master Dynamics Compressor + Stereo Gothic Cathedral Convolution Reverb + Tube Overdrive Bus
// - Multi-layered punchy weapon blasts (sub-bass chest thump + crack transient + mechanical clacks + reverb!)
// - Formant-filtered snarling beast growls & boss roars + 3D stereo spatial panning
// - Heavy chugging Drop-D distorted metal guitars, clicky metal kick, cracking snare & cathedral organ/harpsichord
// - Automatic subtle music ducking during explosions & ElevenLabs voice quips!

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.musicGain = null;
    this.musicDuckGain = null;
    this.sfxGain = null;
    this.reverbSend = null;
    this.convolver = null;
    this.driveCurve = null;
    this.heavyDriveCurve = null;
    this.musicEnabled = true;
    this.musicTimer = null;
    this.musicMode = 'e1m1';
    this.step = 0;
    this.noiseBuffer = null;
    this._spatialPan = 0;
    this._spatialGain = 1.0;
  }

  _makeDistortionCurve(amount = 35) {
    const samples = 2048;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      // Asymmetric warm tube saturation for thick guitar & transient punch
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  _makeReverbImpulse(ctx, seconds = 1.35, decay = 2.8) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Dark gothic stone lowpass damping inside the reverb tail
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Master Glue Dynamics Compressor (gives every kick, shotgun & explosion real punch!)
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 5.5;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.82;
      this.compressor.connect(this.master);
      this.master.connect(this.ctx.destination);

      // Stereo Gothic Stone Cathedral Reverb Bus
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this._makeReverbImpulse(this.ctx, 1.3, 3.1);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.24;
      const revHp = this.ctx.createBiquadFilter();
      revHp.type = 'highpass';
      revHp.frequency.value = 190;
      this.reverbSend.connect(revHp);
      revHp.connect(this.convolver);
      this.convolver.connect(this.compressor);

      // SFX Bus
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.96;
      this.sfxGain.connect(this.compressor);

      // Music Bus with Auto-Ducking Stage
      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1.0;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.42 : 0;
      this.musicGain.connect(this.musicDuckGain);
      this.musicDuckGain.connect(this.compressor);

      // Pre-build distortion curves & noise buffer
      this.driveCurve = this._makeDistortionCurve(28);
      this.heavyDriveCurve = this._makeDistortionCurve(72);

      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 2.0;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Briefly ducks background music so explosions, shotgun blasts & ElevenLabs quips hit crystal clear!
   */
  duckMusic(duration = 0.45, depth = 0.52) {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.musicDuckGain.gain.setTargetAtTime(depth, now, 0.025);
    this.musicDuckGain.gain.setTargetAtTime(1.0, now + duration, 0.18);
  }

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

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.42 : 0, this.ctx.currentTime, 0.04);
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

  // ============================================================================
  // HEAVY GOTHIC INDUSTRIAL-METAL SOUNDTRACK (NO CHIPTUNE BLEEPS!)
  // ============================================================================
  startMusic() {
    this.unlock();
    if (this.musicTimer) return;

    const TRACKS = {
      e1m1: {
        tempo: 132,
        riff: [
          73.42, 73.42, 146.83, 73.42, 73.42, 130.81, 73.42, 73.42,
          116.54, 73.42, 73.42, 110.00, 73.42, 116.54, 130.81, 110.00,
          73.42, 73.42, 146.83, 73.42, 73.42, 155.56, 73.42, 73.42,
          146.83, 130.81, 116.54, 110.00, 98.00, 110.00, 116.54, 82.41,
        ],
        lead: [
          293.66, 0, 349.23, 0, 329.63, 0, 293.66, 261.63,
          233.08, 0, 220.0, 0, 233.08, 261.63, 293.66, 0,
          293.66, 0, 440.0, 0, 392.0, 0, 349.23, 329.63,
          293.66, 0, 261.63, 233.08, 220.0, 0, 196.0, 220.0,
        ],
      },
      e1m2: {
        tempo: 146,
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
        tempo: 140,
        riff: [
          65.41, 0, 130.81, 0, 77.78, 0, 155.56, 0,
          73.42, 0, 146.83, 0, 98.0, 0, 92.5, 0,
          65.41, 65.41, 130.81, 0, 77.78, 77.78, 155.56, 0,
          87.31, 0, 77.78, 0, 73.42, 0, 61.74, 0,
        ],
        lead: [
          261.63, 311.13, 392.0, 311.13, 261.63, 311.13, 415.3, 392.0,
          293.66, 349.23, 440.0, 349.23, 246.94, 293.66, 392.0, 349.23,
          261.63, 311.13, 523.25, 466.16, 415.3, 392.0, 349.23, 311.13,
          293.66, 0, 246.94, 0, 261.63, 0, 196.0, 0,
        ],
      },
      e2m1: {
        tempo: 136,
        riff: [
          69.3, 0, 73.42, 69.3, 0, 92.5, 87.31, 0,
          69.3, 0, 103.83, 98.0, 0, 92.5, 73.42, 69.3,
          61.74, 0, 69.3, 0, 73.42, 0, 92.5, 87.31,
          69.3, 69.3, 87.31, 0, 103.83, 92.5, 73.42, 69.3,
        ],
        lead: [
          277.18, 0, 293.66, 0, 369.99, 349.23, 293.66, 277.18,
          277.18, 0, 415.3, 392.0, 349.23, 0, 293.66, 0,
          246.94, 0, 277.18, 293.66, 369.99, 0, 415.3, 392.0,
          349.23, 293.66, 277.18, 0, 246.94, 277.18, 220.0, 0,
        ],
      },
      e2m2: {
        tempo: 126,
        riff: [
          65.41, 65.41, 0, 69.3, 65.41, 0, 98.0, 92.5,
          65.41, 65.41, 0, 103.83, 98.0, 92.5, 73.42, 65.41,
          58.27, 58.27, 0, 65.41, 73.42, 0, 98.0, 92.5,
          65.41, 0, 77.78, 73.42, 69.3, 65.41, 58.27, 61.74,
        ],
        lead: [
          261.63, 0, 277.18, 0, 392.0, 0, 369.99, 311.13,
          261.63, 0, 415.3, 0, 392.0, 349.23, 311.13, 0,
          523.25, 0, 466.16, 415.3, 392.0, 0, 369.99, 311.13,
          293.66, 277.18, 261.63, 0, 233.08, 246.94, 261.63, 0,
        ],
      },
      e1_fortress: {
        tempo: 118,
        riff: [
          82.41, 82.41, 82.41, 123.47, 82.41, 82.41, 110.0, 98.0,
          82.41, 82.41, 82.41, 130.81, 123.47, 110.0, 98.0, 73.42,
          73.42, 73.42, 110.0, 73.42, 65.41, 65.41, 98.0, 65.41,
          82.41, 98.0, 110.0, 123.47, 110.0, 98.0, 82.41, 73.42,
        ],
        lead: [
          329.63, 0, 392.0, 440.0, 493.88, 0, 440.0, 392.0,
          329.63, 0, 293.66, 329.63, 392.0, 0, 329.63, 0,
          587.33, 0, 523.25, 493.88, 440.0, 0, 392.0, 329.63,
          293.66, 329.63, 392.0, 440.0, 329.63, 0, 246.94, 0,
        ],
      },
      e2_oven: {
        tempo: 112,
        riff: [
          61.74, 61.74, 65.41, 61.74, 61.74, 92.5, 87.31, 61.74,
          61.74, 61.74, 98.0, 92.5, 87.31, 65.41, 61.74, 58.27,
          61.74, 61.74, 123.47, 61.74, 65.41, 65.41, 130.81, 65.41,
          92.5, 87.31, 73.42, 65.41, 61.74, 65.41, 73.42, 55.0,
        ],
        lead: [
          246.94, 0, 261.63, 0, 369.99, 349.23, 293.66, 261.63,
          246.94, 0, 392.0, 369.99, 349.23, 293.66, 246.94, 0,
          493.88, 0, 466.16, 440.0, 369.99, 0, 349.23, 293.66,
          261.63, 246.94, 220.0, 0, 246.94, 261.63, 185.0, 0,
        ],
      },
      e3_ice: {
        tempo: 138,
        riff: [
          73.42, 0, 87.31, 73.42, 0, 110.0, 98.0, 0,
          73.42, 0, 116.54, 110.0, 98.0, 87.31, 82.41, 73.42,
          65.41, 0, 73.42, 0, 87.31, 0, 110.0, 98.0,
          73.42, 73.42, 98.0, 0, 116.54, 110.0, 87.31, 65.41,
        ],
        lead: [
          440.0, 0, 523.25, 0, 587.33, 523.25, 440.0, 392.0,
          349.23, 0, 440.0, 392.0, 349.23, 329.63, 293.66, 0,
          587.33, 0, 698.46, 0, 659.25, 587.33, 523.25, 440.0,
          392.0, 349.23, 329.63, 0, 293.66, 349.23, 261.63, 0,
        ],
      },
      e3_spire: {
        tempo: 124,
        riff: [
          65.41, 65.41, 98.0, 65.41, 65.41, 103.83, 98.0, 77.78,
          65.41, 65.41, 116.54, 103.83, 98.0, 77.78, 73.42, 65.41,
          58.27, 58.27, 87.31, 58.27, 65.41, 65.41, 98.0, 77.78,
          103.83, 98.0, 87.31, 77.78, 73.42, 65.41, 61.74, 58.27,
        ],
        lead: [
          392.0, 0, 466.16, 0, 523.25, 0, 466.16, 415.3,
          392.0, 349.23, 311.13, 0, 349.23, 392.0, 261.63, 0,
          523.25, 0, 622.25, 587.33, 523.25, 466.16, 415.3, 392.0,
          349.23, 0, 311.13, 293.66, 261.63, 0, 246.94, 0,
        ],
      },
      e4_cloud: {
        tempo: 148,
        riff: [
          82.41, 82.41, 123.47, 82.41, 98.0, 98.0, 146.83, 98.0,
          110.0, 110.0, 164.81, 110.0, 98.0, 110.0, 123.47, 98.0,
          82.41, 82.41, 164.81, 146.83, 123.47, 110.0, 98.0, 82.41,
          73.42, 73.42, 110.0, 123.47, 146.83, 123.47, 110.0, 98.0,
        ],
        lead: [
          329.63, 0, 493.88, 523.25, 587.33, 0, 523.25, 493.88,
          440.0, 0, 493.88, 587.33, 659.25, 0, 587.33, 493.88,
          659.25, 0, 783.99, 739.99, 659.25, 587.33, 493.88, 440.0,
          392.0, 440.0, 493.88, 587.33, 493.88, 0, 329.63, 0,
        ],
      },
      e4_citadel: {
        tempo: 130,
        riff: [
          98.0, 98.0, 98.0, 146.83, 98.0, 98.0, 130.81, 116.54,
          98.0, 98.0, 164.81, 146.83, 130.81, 116.54, 110.0, 98.0,
          87.31, 87.31, 130.81, 87.31, 77.78, 77.78, 116.54, 77.78,
          98.0, 110.0, 116.54, 130.81, 146.83, 130.81, 116.54, 87.31,
        ],
        lead: [
          392.0, 0, 466.16, 523.25, 587.33, 0, 523.25, 466.16,
          392.0, 0, 349.23, 392.0, 466.16, 0, 392.0, 0,
          698.46, 0, 622.25, 587.33, 523.25, 0, 466.16, 392.0,
          349.23, 392.0, 466.16, 523.25, 392.0, 0, 293.66, 0,
        ],
      },
      e5_hell: {
        tempo: 116,
        riff: [
          55.0, 55.0, 58.27, 55.0, 55.0, 82.41, 77.78, 55.0,
          55.0, 55.0, 87.31, 82.41, 77.78, 58.27, 55.0, 51.91,
          55.0, 55.0, 110.0, 55.0, 58.27, 58.27, 116.54, 58.27,
          82.41, 77.78, 65.41, 58.27, 55.0, 58.27, 65.41, 49.0,
        ],
        lead: [
          220.0, 0, 233.08, 0, 329.63, 311.13, 261.63, 233.08,
          220.0, 0, 349.23, 329.63, 311.13, 261.63, 220.0, 0,
          440.0, 0, 415.3, 392.0, 329.63, 0, 311.13, 261.63,
          233.08, 220.0, 196.0, 0, 220.0, 233.08, 164.81, 0,
        ],
      },
      e5_throne: {
        tempo: 106,
        riff: [
          55.0, 55.0, 55.0, 110.0, 55.0, 55.0, 103.83, 55.0,
          55.0, 55.0, 98.0, 55.0, 92.5, 98.0, 103.83, 82.41,
          55.0, 55.0, 55.0, 130.81, 55.0, 55.0, 123.47, 55.0,
          110.0, 103.83, 98.0, 92.5, 82.41, 73.42, 65.41, 58.27,
        ],
        lead: [
          220.0, 220.0, 329.63, 0, 311.13, 0, 293.66, 261.63,
          246.94, 0, 261.63, 293.66, 329.63, 349.23, 329.63, 0,
          440.0, 0, 392.0, 0, 349.23, 329.63, 293.66, 261.63,
          246.94, 261.63, 293.66, 329.63, 261.63, 246.94, 207.65, 0,
        ],
      },
      boss: {
        tempo: 108,
        riff: [
          65.41, 65.41, 65.41, 130.81, 65.41, 65.41, 123.47, 65.41,
          65.41, 65.41, 116.54, 65.41, 110.0, 116.54, 123.47, 98.0,
          65.41, 65.41, 65.41, 155.56, 65.41, 65.41, 146.83, 65.41,
          130.81, 123.47, 116.54, 110.0, 98.0, 87.31, 82.41, 73.42,
        ],
        lead: [
          261.63, 261.63, 392.0, 0, 369.99, 0, 349.23, 311.13,
          293.66, 0, 311.13, 349.23, 392.0, 415.3, 392.0, 0,
          523.25, 0, 466.16, 0, 415.3, 392.0, 349.23, 311.13,
          293.66, 311.13, 349.23, 392.0, 311.13, 293.66, 246.94, 0,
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
      const isBoss = this.musicMode === 'boss' || this.musicMode === 'e2_oven' || this.musicMode === 'e5_hell' || this.musicMode === 'e5_throne';

      // 1. Heavy Overdriven Drop-D Rhythm Guitar Chug + Warm Sub-Bass!
      const f = riff[idx];
      if (f > 0) {
        this._guitarChug(now, f, isBoss ? 0.13 : 0.16, isBoss);
        this._subBass(now, f, 0.16);
      }

      // 2. Gothic Cathedral Organ / Baroque Strings Lead (with Hall Reverb!)
      const lf = lead[idx];
      if (lf > 0 && (bar >= 2 || this.musicMode === 'e1m3' || isBoss)) {
        this._gothicLead(now, lf, this.musicMode === 'e1m2' ? 0.34 : 0.24, this.musicMode === 'e1m2');
      }

      // 3. Punchy Modern Metal Drum Kit (Clicky Kick + Cracking Snare + Hats + Crash!)
      if (idx === 0 && (bar === 0 || bar === 2)) this._drumCrash(now);
      if (idx % 4 === 0 || idx === 14 || (isBoss && idx % 2 === 0)) this._drumKick(now, isBoss);
      if (idx % 8 === 4 || (isBoss && idx % 4 === 2)) this._drumSnare(now);
      if (idx % 2 === 1) this._drumHat(now, idx % 8 === 7);

      this.step++;
    }, track.tempo);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _guitarChug(now, freq, dur, aggressive = false) {
    // Dual detuned power-chord oscillators -> Tube Overdrive -> Guitar Cab Speaker Sim!
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc3.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.498, now); // Power fifth
    osc3.frequency.setValueAtTime(freq * 2.006, now); // Slightly detuned octave for thick chorus!

    const pre = this.ctx.createGain();
    pre.gain.setValueAtTime(aggressive ? 0.42 : 0.34, now);

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.heavyDriveCurve;
    shaper.oversample = '2x';

    // Guitar 4x12 Cabinet Speaker Filter (tight palm-mute chug sweep!)
    const cab = this.ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.Q.value = 1.9;
    cab.frequency.setValueAtTime(aggressive ? 2250 : 1850, now);
    cab.frequency.exponentialRampToValueAtTime(340, now + dur);

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 85;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(aggressive ? 0.24 : 0.2, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);

    osc1.connect(pre); osc2.connect(pre); osc3.connect(pre);
    pre.connect(shaper).connect(cab).connect(hp).connect(env).connect(this.musicGain);
    osc1.start(now); osc2.start(now); osc3.start(now);
    osc1.stop(now + dur + 0.03); osc2.stop(now + dur + 0.03); osc3.stop(now + dur + 0.03);
  }

  _subBass(now, freq, dur) {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 210;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(lp).connect(g).connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _gothicLead(now, freq, dur, organ = false) {
    // Rich warm dual-detuned gothic pipe organ / dark string voice sent into cathedral reverb!
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = organ ? 'triangle' : 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * (organ ? 2.003 : 1.005), now);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(organ ? 1900 : 2400, now);
    lp.frequency.exponentialRampToValueAtTime(750, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(organ ? 0.14 : 0.11, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc1.connect(lp); osc2.connect(lp);
    lp.connect(g);
    g.connect(this.musicGain);
    g.connect(this.reverbSend);
    osc1.start(now); osc2.start(now);
    osc1.stop(now + dur + 0.03); osc2.stop(now + dur + 0.03);
  }

  _drumKick(now, heavy = false) {
    // Layer 1: Chest-punching sub-bass body drop
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 175 : 155, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.085);
    g.gain.setValueAtTime(heavy ? 0.72 : 0.62, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.14);

    // Layer 2: Crisp metal beater click transient so kick cuts cleanly!
    if (this.noiseBuffer) {
      const click = this.ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3400;
      bp.Q.value = 1.6;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.22, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
      click.connect(bp).connect(cg).connect(this.musicGain);
      click.start(now);
      click.stop(now + 0.02);
    }
  }

  _drumSnare(now) {
    // Layer 1: Punchy snare drum shell thump
    const body = this.ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220, now);
    body.frequency.exponentialRampToValueAtTime(115, now + 0.06);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.32, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    body.connect(bg).connect(this.musicGain);
    body.start(now);
    body.stop(now + 0.09);

    // Layer 2: Snappy crisp wire crack + cathedral room tail
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1250;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(hp).connect(g);
    g.connect(this.musicGain);
    g.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 0.14);
  }

  _drumHat(now, open = false) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = this.ctx.createGain();
    const dur = open ? 0.12 : 0.032;
    g.gain.setValueAtTime(open ? 0.1 : 0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(hp).connect(g).connect(this.musicGain);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  _drumCrash(now) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    src.connect(hp).connect(g);
    g.connect(this.musicGain);
    g.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 0.58);
  }

  // ============================================================================
  // SCULPTED MULTI-LAYER PUNCHY SFX PRIMITIVES
  // ============================================================================
  _destNode(sendReverb = 0) {
    const out = this.sfxGain;
    let node = out;
    if (this._spatialPan !== 0 && this.ctx && typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = this._spatialPan;
      p.connect(out);
      if (sendReverb > 0 && this.reverbSend) {
        const rg = this.ctx.createGain();
        rg.gain.value = sendReverb;
        p.connect(rg).connect(this.reverbSend);
      }
      node = p;
    } else if (sendReverb > 0 && this.reverbSend) {
      const bus = this.ctx.createGain();
      bus.gain.value = 1;
      bus.connect(out);
      const rg = this.ctx.createGain();
      rg.gain.value = sendReverb;
      bus.connect(rg).connect(this.reverbSend);
      node = bus;
    }
    return node;
  }

  _noise(dur, freq0, freq1, type, vol, startDelay = 0, q = 1.0, reverb = 0, driven = false) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + startDelay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(freq0, now);
    if (freq1 !== freq0) filt.frequency.exponentialRampToValueAtTime(Math.max(30, freq1), now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.002, vol * this._spatialGain), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const dest = this._destNode(reverb);
    if (driven && this.driveCurve) {
      const sh = this.ctx.createWaveShaper();
      sh.curve = this.driveCurve;
      src.connect(filt).connect(sh).connect(g).connect(dest);
    } else {
      src.connect(filt).connect(g).connect(dest);
    }
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  _tone(f0, f1, dur, type, vol, startDelay = 0, reverb = 0, driven = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime + startDelay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(18, f1), now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.002, vol * this._spatialGain), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const dest = this._destNode(reverb);
    if (driven && this.driveCurve) {
      const sh = this.ctx.createWaveShaper();
      sh.curve = this.driveCurve;
      osc.connect(sh).connect(g).connect(dest);
    } else {
      osc.connect(g).connect(dest);
    }
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Formant-filtered snarling beast throat vocalization (NOT an 8-bit beep!)
  _beastGrowl(f0, f1, dur, vol, startDelay = 0, formantFreq = 620) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + startDelay;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), now + dur);

    // Snarl throat-flutter LFO!
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    lfo.frequency.value = 34;
    lfoG.gain.value = f0 * 0.16;
    lfo.connect(lfoG).connect(osc.frequency);

    const breath = this.ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const breathG = this.ctx.createGain();
    breathG.gain.value = 0.45;

    const sh = this.ctx.createWaveShaper();
    sh.curve = this.driveCurve;

    const formant = this.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = 2.6;
    formant.frequency.setValueAtTime(formantFreq * 1.25, now);
    formant.frequency.exponentialRampToValueAtTime(formantFreq * 0.72, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.002, now);
    g.gain.linearRampToValueAtTime(Math.max(0.004, vol * this._spatialGain), now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const dest = this._destNode(0.42);
    osc.connect(sh);
    breath.connect(breathG).connect(sh);
    sh.connect(formant).connect(g).connect(dest);

    osc.start(now); lfo.start(now); breath.start(now);
    osc.stop(now + dur + 0.03); lfo.stop(now + dur + 0.03); breath.stop(now + dur + 0.03);
  }

  // ============================================================================
  // GAMEPLAY SOUND EFFECTS (CHEST-THUMPING MODERN-RETRO IMPACT!)
  // ============================================================================
  playFootstep(surface = 'forest') {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (surface === 'wood') {
      this._tone(110, 48, 0.06, 'sine', 0.22);
      this._noise(0.045, 780, 320, 'bandpass', 0.14, 0, 1.4, 0.15);
    } else if (surface === 'sewer') {
      // Wet subterranean cellar water splash!
      this._noise(0.11, 2200, 950, 'bandpass', 0.2, 0, 1.5, 0.35);
      this._tone(180, 340, 0.06, 'sine', 0.1, 0, 0.3);
    } else if (surface === 'ice') {
      // Crisp crystalline glacier crunch & skate hiss!
      this._noise(0.06, 4600, 1900, 'highpass', 0.14, 0, 1.8, 0.25);
      this._tone(520, 320, 0.04, 'triangle', 0.08);
    } else if (surface === 'stone' || surface === 'cobble' || surface === 'marble' || surface === 'basalt') {
      this._tone(135, 55, 0.045, 'sine', 0.16);
      this._noise(0.042, 2400, 1100, 'bandpass', 0.15, 0, 1.8, 0.2);
    } else {
      this._noise(0.085, 1650, 720, 'bandpass', 0.15, 0, 1.1);
      this._tone(85, 42, 0.05, 'sine', 0.12);
    }
  }

  playJump() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(95, 195, 0.11, 'sine', 0.22);
    this._noise(0.1, 900, 2200, 'bandpass', 0.16, 0, 1.3);
  }

  playLand(intensity = 0.5) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const vol = Math.min(0.62, 0.22 + intensity * 0.4);
    this._tone(105, 28, 0.14, 'sine', vol, 0, 0.18, true);
    this._noise(0.11, 680, 180, 'lowpass', vol * 0.72, 0, 1.0, 0.2);
  }

  playDash() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Tight cinematic cloak-whip sub-whoosh!
    this._tone(140, 44, 0.16, 'sine', 0.32);
    this._noise(0.18, 2800, 480, 'bandpass', 0.42, 0, 1.4, 0.25);
    this._noise(0.06, 4200, 1800, 'highpass', 0.22);
  }

  playWeapon(kind) {
    this.unlock();
    if (!this.ctx) return;
    if (kind === 'hatchet') {
      // Heavy steel axe air-slice whoosh!
      this._noise(0.14, 420, 1550, 'bandpass', 0.36, 0, 1.8, 0.15);
      this._noise(0.1, 1600, 320, 'bandpass', 0.32, 0.04, 1.4);
      this._tone(165, 58, 0.11, 'sine', 0.26);
    } else if (kind === 'flintlock') {
      // Explosive black-powder pistol whip-crack + chest punch + gothic stone echo!
      this.duckMusic(0.16, 0.72);
      this._tone(210, 34, 0.18, 'sine', 0.78, 0, 0.35, true);
      this._noise(0.045, 4200, 1400, 'highpass', 0.65, 0, 1.0, 0.45, true);
      this._noise(0.24, 1750, 260, 'lowpass', 0.78, 0.004, 1.2, 0.55, true);
    } else if (kind === 'shotgun') {
      // EARTH-SHATTERING DOUBLE-BARREL BOOM! (Chest cannon sub + dual-bore crack + cathedral echo + mechanical reload!)
      this.duckMusic(0.32, 0.48);
      this._tone(155, 22, 0.34, 'sine', 1.0, 0, 0.45, true);
      this._tone(110, 24, 0.36, 'triangle', 0.78, 0.018, 0.45, true); // Twin-barrel second bore offset!
      this._noise(0.055, 3800, 1100, 'highpass', 0.85, 0, 1.0, 0.55, true);
      this._noise(0.42, 1350, 180, 'lowpass', 1.0, 0.005, 1.1, 0.72, true);
      this._noise(0.28, 2200, 420, 'bandpass', 0.65, 0.02, 1.4, 0.6);
      // Heavy metallic break-action clack + shell slide + steel breech lock!
      this._noise(0.04, 3200, 1600, 'bandpass', 0.28, 0.30, 3.2);
      this._tone(420, 240, 0.05, 'triangle', 0.2, 0.30);
      this._noise(0.05, 2800, 1900, 'bandpass', 0.26, 0.48, 3.8);
      this._tone(680, 520, 0.04, 'sine', 0.18, 0.48);
      this._tone(185, 68, 0.09, 'sine', 0.36, 0.66);
      this._noise(0.06, 1900, 750, 'bandpass', 0.34, 0.66, 2.2, 0.2);
    } else if (kind === 'crossbow') {
      // Tight steel bowstring snap + razor air-whistle!
      this._tone(240, 62, 0.08, 'sine', 0.45);
      this._tone(520, 190, 0.09, 'triangle', 0.32, 0, 0.2);
      this._noise(0.085, 4800, 1600, 'bandpass', 0.42, 0, 2.2, 0.22);
    } else if (kind === 'lantern') {
      // Roaring fiery pyre launch!
      this.duckMusic(0.24, 0.65);
      this._tone(135, 36, 0.28, 'sine', 0.65, 0, 0.4, true);
      this._noise(0.36, 480, 1850, 'bandpass', 0.72, 0, 1.5, 0.5, true);
      this._noise(0.28, 2600, 620, 'lowpass', 0.48, 0.06, 1.0, 0.45);
    } else if (kind === 'crankgun') {
      // Tight rotary silver-gatling snap + mechanical brass gear click!
      this._tone(235, 58, 0.075, 'sine', 0.56, 0, 0.22, true);
      this._noise(0.042, 3400, 1100, 'bandpass', 0.54, 0, 1.4, 0.28, true);
      this._noise(0.025, 5200, 2400, 'highpass', 0.26, 0.025, 2.2);
    } else if (kind === 'mortar') {
      // Hollow iron mortar tube THOOMP + burning fuse pop!
      this.duckMusic(0.28, 0.58);
      this._tone(185, 38, 0.24, 'sine', 0.92, 0, 0.45, true);
      this._tone(96, 30, 0.28, 'triangle', 0.64, 0.01, 0.35, true);
      this._noise(0.22, 920, 220, 'bandpass', 0.72, 0, 2.2, 0.45, true);
      this._noise(0.14, 2800, 1100, 'highpass', 0.32, 0.04, 1.4, 0.3);
    } else if (kind === 'grimoire') {
      // Cataclysmic Blood Moon BFG arcane bass roar + dark cathedral chord!
      this.duckMusic(0.7, 0.35);
      this._tone(95, 24, 0.72, 'sine', 1.0, 0, 0.75, true);
      this._tone(146.83, 73.42, 0.62, 'sawtooth', 0.42, 0, 0.75, true);
      this._tone(220.0, 440.0, 0.48, 'triangle', 0.34, 0.03, 0.8);
      this._tone(311.13, 622.25, 0.52, 'sine', 0.24, 0.06, 0.85);
      this._noise(0.65, 2400, 320, 'bandpass', 0.75, 0.02, 1.2, 0.7, true);
    }
  }

  playMeleeHit() {
    this.unlock();
    if (!this.ctx) return;
    // Visceral meaty axe-cleave thud + bone crack + steel bite!
    this._tone(145, 34, 0.14, 'sine', 0.74, 0, 0.2, true);
    this._noise(0.12, 1150, 260, 'lowpass', 0.68, 0, 1.3, 0.25, true);
    this._noise(0.04, 3400, 1400, 'bandpass', 0.45, 0, 2.5);
  }

  playHeadshot() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Visceral crunch + crystalline silver-bell critical ping!
    this._tone(180, 46, 0.11, 'sine', 0.55, 0, 0.15, true);
    this._noise(0.075, 2200, 650, 'bandpass', 0.42, 0, 1.8);
    this._tone(1318.5, 1318.5, 0.16, 'sine', 0.28, 0, 0.55);
    this._tone(1975.5, 1975.5, 0.22, 'sine', 0.2, 0.02, 0.65);
  }

  playParry() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Thunderous Damascus steel sword-clang + shockwave bass!
    this.duckMusic(0.28, 0.55);
    this._tone(160, 32, 0.22, 'sine', 0.72, 0, 0.35, true);
    this._noise(0.09, 4400, 1800, 'highpass', 0.52, 0, 1.4, 0.5);
    // Inharmonic steel ring cluster
    this._tone(880, 860, 0.28, 'triangle', 0.26, 0, 0.7);
    this._tone(1396, 1380, 0.34, 'sine', 0.24, 0.01, 0.75);
    this._tone(2217, 2190, 0.26, 'sine', 0.16, 0.02, 0.7);
  }

  playExplosion() {
    this.unlock();
    if (!this.ctx) return;
    // Massive 3-layer shockwave detonation + rattling debris + cathedral rumble!
    this.duckMusic(0.55, 0.38);
    this._tone(115, 18, 0.68, 'sine', 1.0, 0, 0.65, true);
    this._tone(78, 22, 0.55, 'triangle', 0.85, 0.01, 0.55, true);
    this._noise(0.06, 3600, 900, 'highpass', 0.85, 0, 1.0, 0.5, true);
    this._noise(0.88, 920, 110, 'lowpass', 1.0, 0.01, 1.1, 0.8, true);
    this._noise(0.55, 1850, 320, 'bandpass', 0.58, 0.06, 1.2, 0.6);
  }

  playEnemyAlert(type) {
    this.unlock();
    if (!this.ctx) return;
    if (type === 'boss' || type === 'boss_witch' || type === 'boss_queen' || type === 'boss_giant' || type === 'boss_king') {
      const f0 = type === 'boss_queen' ? 460 : type === 'boss_witch' ? 320 : type === 'boss_giant' ? 88 : type === 'boss_king' ? 98 : 115;
      const f1 = type === 'boss_queen' ? 210 : type === 'boss_witch' ? 140 : 44;
      this._beastGrowl(f0, f1, 0.78, 0.68, 0, type === 'boss_queen' ? 1450 : type === 'boss_witch' ? 1050 : 400);
      this._beastGrowl(172, 92, 0.58, 0.42, 0.08, 720);
    } else if (type === 'werewolf' || type === 'golem' || type === 'knight') {
      this._beastGrowl(type === 'golem' ? 92 : 135, type === 'golem' ? 46 : 72, 0.56, 0.58, 0, type === 'knight' ? 460 : 380);
    } else if (type === 'wolf' || type === 'stalker') {
      this._beastGrowl(type === 'stalker' ? 310 : 195, type === 'stalker' ? 165 : 118, 0.34, 0.44, 0, type === 'stalker' ? 1120 : 760);
    } else if (type === 'imp' || type === 'reaper' || type === 'witch' || type === 'wraith') {
      this._beastGrowl(type === 'wraith' ? 540 : 420, type === 'wraith' ? 240 : 185, 0.42, 0.38, 0, type === 'wraith' ? 1550 : 1250);
    } else {
      this._beastGrowl(160, 98, 0.32, 0.42, 0, 580);
    }
  }

  playEnemyHurt() {
    this.unlock();
    if (!this.ctx) return;
    this._beastGrowl(210, 110, 0.14, 0.34, 0, 680);
    this._noise(0.08, 1200, 380, 'lowpass', 0.32);
  }

  playEnemyDeath(isBoss = false) {
    this.unlock();
    if (!this.ctx) return;
    if (isBoss) {
      this.duckMusic(0.8, 0.4);
      this._beastGrowl(155, 34, 1.15, 0.82, 0, 380);
      this._tone(95, 20, 0.9, 'sine', 0.85, 0, 0.65, true);
      this._noise(0.85, 650, 120, 'lowpass', 0.72, 0.05, 1.0, 0.7, true);
    } else {
      this._beastGrowl(185, 52, 0.36, 0.46, 0, 520);
      this._tone(110, 36, 0.22, 'sine', 0.42, 0, 0.2);
      this._noise(0.22, 920, 220, 'lowpass', 0.42, 0, 1.0, 0.3);
    }
  }

  playPlayerHurt() {
    this.unlock();
    if (!this.ctx) return;
    this._tone(145, 42, 0.22, 'sine', 0.72, 0, 0.2, true);
    this._noise(0.18, 820, 190, 'lowpass', 0.62, 0, 1.2, 0.25, true);
  }

  playPickup(kind = 'item') {
    this.unlock();
    if (!this.ctx) return;
    // Rich warm metallic chimes & gothic chords (no tinny 8-bit square beeps!)
    if (kind === 'weapon' || kind === 'key') {
      this._tone(293.66, 293.66, 0.22, 'triangle', 0.3, 0, 0.55);
      this._tone(440.0, 440.0, 0.26, 'triangle', 0.28, 0.06, 0.6);
      this._tone(587.33, 587.33, 0.38, 'sine', 0.32, 0.12, 0.7);
      this._noise(0.05, 3200, 1800, 'bandpass', 0.22, 0, 3.0); // crisp weapon cocking/key clink!
    } else if (kind === 'secret') {
      this._tone(261.63, 261.63, 0.35, 'triangle', 0.28, 0, 0.7);
      this._tone(329.63, 329.63, 0.35, 'triangle', 0.26, 0.08, 0.7);
      this._tone(392.0, 392.0, 0.45, 'sine', 0.3, 0.16, 0.75);
      this._tone(523.25, 523.25, 0.55, 'sine', 0.32, 0.24, 0.8);
    } else {
      this._tone(440, 587.33, 0.14, 'sine', 0.24, 0, 0.4);
      this._tone(659.25, 880, 0.16, 'triangle', 0.16, 0.04, 0.45);
    }
  }

  playKillstreak(count = 2) {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const base = Math.min(523.25, 293.66 + count * 38);
    this._tone(base, base, 0.22, 'triangle', 0.26, 0, 0.6);
    this._tone(base * 1.5, base * 1.5, 0.32, 'sine', 0.28, 0.06, 0.65);
    this._tone(base * 0.5, base * 0.5, 0.24, 'sine', 0.3, 0, 0.4);
  }

  playOverdrive() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Thunderous heavy metal drop + blazing power-chord surge!
    this.duckMusic(0.5, 0.45);
    this._tone(110, 32, 0.55, 'sine', 0.85, 0, 0.6, true);
    this._tone(146.83, 293.66, 0.48, 'sawtooth', 0.34, 0.02, 0.65, true);
    this._tone(220.0, 440.0, 0.52, 'sawtooth', 0.28, 0.06, 0.65, true);
    this._noise(0.45, 650, 2600, 'bandpass', 0.48, 0, 1.3, 0.55, true);
  }

  playPumpkinSmash() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(155, 42, 0.14, 'sine', 0.54, 0, 0.2);
    this._noise(0.16, 1350, 340, 'bandpass', 0.52, 0, 1.4, 0.25);
  }

  playThunder() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Rolling cinematic storm crack & deep distant rumble!
    this._noise(0.18, 2400, 420, 'bandpass', 0.36, 0, 1.2, 0.7);
    this._noise(1.45, 340, 75, 'lowpass', 0.58, 0.08, 1.0, 0.8, true);
    this._tone(68, 22, 1.15, 'sine', 0.42, 0.06, 0.7, true);
  }

  playDoor(opening = true) {
    this.unlock();
    if (!this.ctx) return;
    if (opening) {
      // Heavy iron latch + deep rumbling oak & stone door slide!
      this._tone(140, 52, 0.09, 'sine', 0.42);
      this._noise(0.05, 2400, 1200, 'bandpass', 0.32, 0, 2.8);
      this._noise(0.44, 420, 190, 'lowpass', 0.46, 0.05, 1.2, 0.35);
      this._tone(92, 64, 0.38, 'triangle', 0.24, 0.06, 0.3);
    } else {
      this._noise(0.36, 360, 160, 'lowpass', 0.42, 0, 1.2, 0.3);
      this._tone(96, 34, 0.16, 'sine', 0.54, 0.26, 0.35, true);
    }
  }

  playLocked() {
    this.unlock();
    if (!this.ctx) return;
    // Heavy dull iron padlock clunk-clunk (not an 8-bit buzz!)
    this._tone(130, 68, 0.07, 'sine', 0.38);
    this._noise(0.05, 1600, 800, 'bandpass', 0.34, 0, 3.2);
    this._tone(115, 58, 0.08, 'sine', 0.36, 0.11);
    this._noise(0.05, 1400, 650, 'bandpass', 0.32, 0.11, 3.2);
  }

  playLift(rising = true) {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._noise(0.55, 340, 140, 'lowpass', 0.42, 0, 1.3, 0.4);
    this._tone(rising ? 58 : 84, rising ? 86 : 48, 0.52, 'triangle', 0.32, 0, 0.35, true);
    this._noise(0.28, 1900, 1100, 'bandpass', 0.16, 0.08, 3.5, 0.3);
  }

  playWaveHorn() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Deep cinematic Nordic/Gothic brass war-horn + sub-impact!
    this.duckMusic(0.95, 0.45);
    this._tone(73.42, 73.42, 0.85, 'sine', 0.55, 0, 0.65, true);
    this._tone(146.83, 146.83, 0.45, 'sawtooth', 0.24, 0, 0.75, true);
    this._tone(220.0, 214.0, 0.72, 'sawtooth', 0.22, 0.28, 0.8, true);
    this._tone(174.61, 146.83, 0.85, 'triangle', 0.3, 0.58, 0.85);
  }

  playTeleport() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Swirling eldritch mirror-warp sweep!
    this._tone(160, 720, 0.32, 'sine', 0.42, 0, 0.65);
    this._tone(680, 190, 0.38, 'triangle', 0.32, 0.05, 0.75);
    this._noise(0.35, 600, 3400, 'bandpass', 0.36, 0, 2.2, 0.65);
  }

  playSwitch() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Heavy iron lever clunk + bright rune unlock chime!
    this._tone(145, 55, 0.1, 'sine', 0.55, 0, 0.2, true);
    this._noise(0.06, 2600, 1100, 'bandpass', 0.42, 0, 2.8);
    this._tone(523.25, 783.99, 0.24, 'triangle', 0.28, 0.06, 0.55);
  }

  playCrusherThud() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(88, 24, 0.32, 'sine', 0.72, 0, 0.45, true);
    this._noise(0.26, 620, 140, 'lowpass', 0.62, 0, 1.1, 0.45, true);
  }

  playHazardBurn() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._noise(0.22, 3200, 1200, 'bandpass', 0.34, 0, 1.4, 0.2);
    this._tone(125, 65, 0.14, 'sawtooth', 0.22, 0, 0.15, true);
  }

  playPushwall() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Heavy Wolfenstein 3D / DOOM stone-slab sliding rumble!
    this._noise(1.05, 310, 115, 'lowpass', 0.56, 0, 1.4, 0.45, true);
    this._tone(64, 42, 0.95, 'triangle', 0.36, 0, 0.35, true);
    this._noise(0.45, 920, 440, 'bandpass', 0.22, 0.12, 2.2, 0.3);
  }

  playTreasure() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Crisp sparkling Wolf3D golden chalice & ruby chime!
    this._tone(659.25, 659.25, 0.14, 'sine', 0.26, 0, 0.55);
    this._tone(880.0, 880.0, 0.16, 'sine', 0.26, 0.055, 0.6);
    this._tone(1318.5, 1318.5, 0.28, 'triangle', 0.28, 0.11, 0.7);
  }

  playUrnSmash() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Crisp Hexen terracotta pottery & bone urn shatter!
    this._noise(0.09, 3600, 1400, 'highpass', 0.48, 0, 1.8, 0.3);
    this._noise(0.18, 1950, 520, 'bandpass', 0.44, 0.02, 2.4, 0.35);
    this._tone(290, 95, 0.12, 'triangle', 0.32, 0, 0.2);
  }

  playArtifactSelect() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(520, 680, 0.06, 'triangle', 0.18, 0, 0.25);
  }

  playArtifactUse(kind) {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (kind === 'flask') {
      this._tone(340, 580, 0.16, 'sine', 0.32, 0, 0.45);
      this._tone(580, 880, 0.22, 'triangle', 0.26, 0.08, 0.55);
      this._noise(0.14, 1400, 2600, 'bandpass', 0.16, 0, 2.0);
    } else if (kind === 'repulsion') {
      // Resonant Silver Repulsion Bell + thunderous force shockwave!
      this.duckMusic(0.4, 0.5);
      this._tone(120, 28, 0.38, 'sine', 0.85, 0, 0.55, true);
      this._tone(987.77, 960, 0.55, 'sine', 0.34, 0, 0.85);
      this._tone(1479.98, 1460, 0.48, 'triangle', 0.24, 0.01, 0.85);
      this._noise(0.28, 3400, 620, 'bandpass', 0.55, 0, 1.4, 0.6);
    } else if (kind === 'flechette') {
      this._noise(0.14, 1200, 2600, 'bandpass', 0.26, 0, 1.8);
      this._tone(240, 140, 0.12, 'sine', 0.24);
    } else if (kind === 'flechette_burst') {
      this._noise(0.11, 4200, 1800, 'highpass', 0.45, 0, 1.8, 0.35);
      this._noise(0.65, 2200, 680, 'bandpass', 0.42, 0.04, 1.3, 0.45);
      this._tone(160, 55, 0.2, 'sine', 0.42, 0, 0.3);
    } else if (kind === 'ward') {
      this._tone(220, 330, 0.35, 'triangle', 0.32, 0, 0.65);
      this._tone(330, 440, 0.42, 'sine', 0.28, 0.08, 0.7);
    } else if (kind === 'tome') {
      // Heretic Tome of Power booming dark cathedral chord!
      this.duckMusic(0.6, 0.42);
      this._tone(73.42, 73.42, 0.65, 'sine', 0.75, 0, 0.65, true);
      this._tone(146.83, 293.66, 0.55, 'sawtooth', 0.3, 0.02, 0.75, true);
      this._tone(220.0, 440.0, 0.58, 'triangle', 0.3, 0.05, 0.8);
      this._tone(349.23, 587.33, 0.64, 'sine', 0.26, 0.09, 0.85);
    }
  }

  playAmbushTrap() {
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.duckMusic(0.65, 0.45);
    this._tone(92, 34, 0.62, 'sawtooth', 0.48, 0, 0.65, true);
    this._noise(0.55, 480, 140, 'lowpass', 0.56, 0.04, 1.2, 0.55, true);
    this._tone(138.59, 69.3, 0.52, 'triangle', 0.34, 0.08, 0.7);
  }

  playTallyTick() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(780, 560, 0.028, 'triangle', 0.14);
  }

  playTallyStamp() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._tone(155, 44, 0.14, 'sine', 0.52, 0, 0.25, true);
    this._noise(0.08, 1800, 480, 'bandpass', 0.32, 0, 1.6, 0.3);
  }

  playShieldClang() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    // Crisp iron buckler deflection clang!
    this._tone(1180, 740, 0.14, 'triangle', 0.34, 0, 0.5);
    this._tone(1820, 1640, 0.18, 'sine', 0.24, 0.01, 0.6);
    this._noise(0.06, 4200, 1800, 'highpass', 0.3, 0, 1.8);
  }

  playEnemyCast(kind = 'fire') {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (kind === 'hex') {
      // Wicked emerald-violet witch hex warble
      this._tone(520, 210, 0.24, 'sawtooth', 0.24, 0, 0.55);
      this._tone(780, 340, 0.18, 'triangle', 0.18, 0.03, 0.6);
      this._noise(0.16, 1800, 720, 'bandpass', 0.22, 0, 2.2, 0.45);
    } else if (kind === 'frost') {
      // Crystalline icy cryo-shard shatter launch
      this._tone(1680, 920, 0.16, 'sine', 0.24, 0, 0.65);
      this._tone(2350, 1420, 0.12, 'triangle', 0.18, 0.02, 0.65);
      this._noise(0.11, 5200, 2600, 'highpass', 0.26, 0, 1.8, 0.4);
    } else if (kind === 'bone') {
      // Brutal snarling bone-lance throw
      this._noise(0.13, 1450, 420, 'bandpass', 0.38, 0, 1.6, 0.35);
      this._tone(220, 92, 0.16, 'sawtooth', 0.28, 0, 0.3, true);
    } else {
      // Hellfire / cinder blast cast
      this._noise(0.18, 950, 280, 'bandpass', 0.38, 0, 1.3, 0.45, true);
      this._tone(185, 68, 0.2, 'sawtooth', 0.32, 0, 0.4, true);
    }
  }

  playAmbientAccent(kind = 'wind') {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (kind === 'bell') {
      // Distant haunted gothic church bell toll!
      this._tone(196.0, 194.5, 1.65, 'sine', 0.12, 0, 0.85);
      this._tone(392.0, 389.0, 1.15, 'triangle', 0.07, 0, 0.85);
      this._tone(466.16, 463.0, 0.85, 'sine', 0.05, 0.01, 0.85);
    } else if (kind === 'howl') {
      // Eerie far-off Darkwood wolf howl!
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.45);
      osc.frequency.exponentialRampToValueAtTime(275, now + 1.15);
      osc.frequency.exponentialRampToValueAtTime(185, now + 1.65);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520;
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1, now + 0.32);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.68);
      osc.connect(bp).connect(g).connect(this._destNode(0.85));
      osc.start(now);
      osc.stop(now + 1.72);
    } else if (kind === 'swamp') {
      // Bubbling Witch's Mire cauldron/acid bog pop + eerie marsh breeze!
      this._tone(160, 420, 0.09, 'sine', 0.09, 0, 0.45);
      this._tone(210, 520, 0.08, 'sine', 0.07, 0.14, 0.45);
      this._noise(1.1, 420, 220, 'bandpass', 0.07, 0, 1.8, 0.6);
    } else if (kind === 'cavern_drip') {
      // Echoing hollow subterranean water drop in a deep stone cellar!
      this._tone(920, 1520, 0.075, 'sine', 0.11, 0, 0.9);
      this._tone(1180, 1780, 0.06, 'sine', 0.06, 0.24, 0.9);
    } else if (kind === 'tunnel_whisper') {
      // Unsettling deep-earth groan & eerie subterranean tunnel draft!
      this._tone(54, 38, 1.35, 'sine', 0.15, 0, 0.85);
      this._noise(1.5, 190, 520, 'bandpass', 0.08, 0.08, 4.2, 0.85);
    } else if (kind === 'blizzard') {
      this._noise(1.8, 520, 1450, 'bandpass', 0.09, 0, 2.8, 0.75);
      this._tone(440, 390, 0.85, 'sine', 0.04, 0.1, 0.85);
    } else if (kind === 'hell_rumble') {
      this._tone(48, 30, 1.4, 'sine', 0.18, 0, 0.85, true);
      this._noise(1.2, 260, 95, 'lowpass', 0.12, 0.05, 1.2, 0.75);
    } else {
      // Haunted howling midnight wind gust!
      this._noise(1.6, 260, 620, 'bandpass', 0.09, 0, 3.2, 0.7);
    }
  }
}
