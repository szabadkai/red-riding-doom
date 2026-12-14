// Red Riding Hood Duke-Style Voice Engine!
// Plays baked ElevenLabs MP3 clips from assets/voices/<id>.mp3 automatically when present
// (listed in assets/voices/manifest.json), with crisp Web Speech API + subtitle fallback
// until ElevenLabs voice packs are generated!

import { VOICE_LINES } from '../game/voiceLines.js';

export class VoiceEngine {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.mode = 'on'; // 'on' | 'captions' | 'off'
    this.byCategory = new Map();
    for (const line of VOICE_LINES) {
      if (!this.byCategory.has(line.cat)) this.byCategory.set(line.cat, []);
      this.byCategory.get(line.cat).push(line);
    }

    this.manifest = new Set();
    this.audioCache = new Map();
    this.currentAudio = null;
    this.preferredVoice = null;

    this.activeLine = null; // { id, text, timer, total, prio }
    this.globalCooldown = 0;
    this.catCooldowns = new Map();
    this.lastLineIdByCat = new Map();

    this._loadManifest();
    this._initSpeechVoices();
  }

  async _loadManifest() {
    try {
      const res = await fetch('assets/voices/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const data = await res.json();
      const ids = Array.isArray(data) ? data : (data.ids || []);
      for (const id of ids) this.manifest.add(id);
    } catch (_) {
      // No baked ElevenLabs pack yet — Web Speech + captions seamlessly active!
    }
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const en = voices.filter((v) => /^en/i.test(v.lang));
      // Prefer crisp expressive English female voices (Samantha, Karen, Victoria, Google US English, Zira)
      const preferred = [
        'Samantha', 'Karen', 'Victoria', 'Tessa', 'Ava', 'Zira', 'Google US English',
      ];
      for (const name of preferred) {
        const hit = en.find((v) => v.name.includes(name));
        if (hit) { this.preferredVoice = hit; return; }
      }
      this.preferredVoice = en[0] || voices[0] || null;
    };
    pick();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = pick;
    }
  }

  cycleMode() {
    this.mode = this.mode === 'on' ? 'captions' : this.mode === 'captions' ? 'off' : 'on';
    if (this.mode !== 'on') this.stopAudio();
    if (this.mode === 'off') this.activeLine = null;
    return this.mode;
  }

  getModeLabel() {
    return this.mode === 'on' ? 'VOICE + CAPTIONS' : this.mode === 'captions' ? 'CAPTIONS ONLY' : 'OFF';
  }

  stopAudio() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (_) {}
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  update(dt) {
    if (this.globalCooldown > 0) this.globalCooldown = Math.max(0, this.globalCooldown - dt);
    for (const [k, v] of this.catCooldowns.entries()) {
      if (v <= dt) this.catCooldowns.delete(k);
      else this.catCooldowns.set(k, v - dt);
    }
    if (this.activeLine) {
      this.activeLine.timer -= dt;
      if (this.activeLine.timer <= 0) this.activeLine = null;
    }
  }

  isTalking() {
    return !!(this.activeLine && this.activeLine.timer > 0.25);
  }

  /**
   * Trigger a Duke-style one-liner from a category with smart anti-spam & priority!
   */
  say(category, opts = {}) {
    if (this.mode === 'off') return false;
    const pool = this.byCategory.get(category);
    if (!pool || pool.length === 0) return false;

    const force = !!opts.force;
    const chance = opts.chance ?? 1.0;
    if (!force && Math.random() > chance) return false;

    const linePrio = pool[0].prio || 1;
    if (!force) {
      if (this.catCooldowns.has(category)) return false;
      if (this.globalCooldown > 0 && linePrio < 3) return false;
      if (this.activeLine && this.activeLine.prio >= linePrio && this.activeLine.timer > 0.6) return false;
    }

    // Pick a line without repeating the previous one from this category
    const lastId = this.lastLineIdByCat.get(category);
    const candidates = pool.length > 1 ? pool.filter((l) => l.id !== lastId) : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastLineIdByCat.set(category, chosen.id);

    const estDur = Math.max(2.2, Math.min(4.8, 1.35 + chosen.text.length * 0.052));
    this.activeLine = {
      id: chosen.id,
      text: chosen.text,
      timer: estDur,
      total: estDur,
      prio: chosen.prio || 1,
    };

    this.globalCooldown = opts.globalCooldown ?? (linePrio >= 3 ? 1.8 : 3.2);
    this.catCooldowns.set(category, opts.catCooldown ?? (category === 'taunt' ? 2.0 : 6.5));

    if (this.mode === 'on') {
      if (this.soundEngine && typeof this.soundEngine.duckMusic === 'function') {
        this.soundEngine.duckMusic(Math.min(3.0, estDur * 0.8), 0.56);
      }
      this._playClipOrSpeech(chosen);
    }
    return true;
  }

  _playClipOrSpeech(line) {
    this.stopAudio();

    // 1. Real ElevenLabs baked MP3 clip (zero latency when generated!)
    if (this.manifest.has(line.id)) {
      let aud = this.audioCache.get(line.id);
      if (!aud) {
        aud = new Audio(`assets/voices/${line.id}.mp3`);
        aud.volume = 0.92;
        this.audioCache.set(line.id, aud);
      }
      this.currentAudio = aud;
      aud.currentTime = 0;
      aud.play().catch(() => {});
      return;
    }

    // 2. Crisp Web Speech API fallback until ElevenLabs voice pack is baked!
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const u = new SpeechSynthesisUtterance(line.text);
        if (this.preferredVoice) u.voice = this.preferredVoice;
        u.rate = 1.13;
        u.pitch = 1.02;
        u.volume = 0.86;
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }
  }
}
