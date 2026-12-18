// Red Riding Hood Duke-Style Voice Engine — Anti-Spam Shuffle-Bag Pacing!
// Plays baked ElevenLabs MP3 clips from assets/voices/<id>.mp3 automatically when present
// (listed in assets/voices/manifest.json), with Web Speech + caption fallback.
// Uses per-category shuffle decks + global recent-line memory + generous cooldowns
// so Red drops punchy, unrepeated dark-humor lines without ever spamming!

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
    this.decks = new Map(); // Shuffle-bag per category (zero repeats until full deck plays!)
    this.recentIds = []; // Global recent-history memory (last 18 lines)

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
      // No baked ElevenLabs pack yet — Web Speech + captions active!
    }
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const en = voices.filter((v) => /^en/i.test(v.lang));
      const preferred = ['Samantha', 'Karen', 'Victoria', 'Tessa', 'Ava', 'Zira', 'Google US English'];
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

  setMode(mode) {
    const norm = mode === 'both' ? 'on' : mode;
    if (norm !== 'on' && norm !== 'captions' && norm !== 'off') return this.mode;
    this.mode = norm;
    if (this.mode !== 'on') this.stopAudio();
    if (this.mode === 'off') this.activeLine = null;
    return this.mode;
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

  _drawFromDeck(category, pool) {
    let deck = this.decks.get(category);
    if (!deck || deck.length === 0) {
      deck = pool.slice();
      // Fisher-Yates shuffle
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      // Avoid putting the most recently spoken line at the very front of the fresh deck!
      const lastRecent = this.recentIds[this.recentIds.length - 1];
      if (deck.length > 1 && deck[deck.length - 1].id === lastRecent) {
        [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1], deck[0]];
      }
      this.decks.set(category, deck);
    }
    // Prefer a line not in global recent history when possible
    let pickIdx = deck.length - 1;
    for (let i = deck.length - 1; i >= 0; i--) {
      if (!this.recentIds.includes(deck[i].id)) {
        pickIdx = i;
        break;
      }
    }
    const [chosen] = deck.splice(pickIdx, 1);
    this.recentIds.push(chosen.id);
    if (this.recentIds.length > 18) this.recentIds.shift();
    return chosen;
  }

  /**
   * Trigger a Duke-style one-liner with strict anti-spam cooldowns and shuffle-bag variety!
   */
  say(category, opts = {}) {
    if (this.mode === 'off') return false;
    const pool = this.byCategory.get(category);
    if (!pool || pool.length === 0) return false;

    const force = !!opts.force;
    const chance = opts.chance ?? 1.0;
    if (!force && Math.random() > chance) return false;

    const linePrio = pool[0].prio || 1;
    // Never interrupt an actively speaking line unless forced (e.g. Boss Phase 2 or manual Taunt)
    if (!force) {
      if (this.activeLine && this.activeLine.timer > 0.1) return false;
      if (this.catCooldowns.has(category)) return false;
      if (this.globalCooldown > 0) return false;
    } else if (this.activeLine && this.activeLine.prio > linePrio && this.activeLine.timer > 0.5) {
      return false;
    }

    const chosen = this._drawFromDeck(category, pool);
    const estDur = Math.max(2.3, Math.min(4.8, 1.35 + chosen.text.length * 0.052));
    this.activeLine = {
      id: chosen.id,
      text: chosen.text,
      timer: estDur,
      total: estDur,
      prio: chosen.prio || 1,
    };

    // Generous spacing so Red's voice feels iconic & punchy, never chatty or spammy!
    const defaultGlobal = category === 'taunt' ? 3.5 : (linePrio >= 3 ? 6.5 : 11.5);
    const defaultCat = category === 'taunt' ? 3.5 : (linePrio >= 3 ? 12.0 : 24.0);
    this.globalCooldown = opts.globalCooldown ?? defaultGlobal;
    this.catCooldowns.set(category, opts.catCooldown ?? defaultCat);

    if (this.mode === 'on') {
      if (this.soundEngine && typeof this.soundEngine.duckMusic === 'function') {
        this.soundEngine.duckMusic(Math.min(3.2, estDur * 0.85), 0.52);
      }
      this._playClipOrSpeech(chosen);
    }
    return true;
  }

  _playClipOrSpeech(line) {
    this.stopAudio();

    if (this.manifest.has(line.id)) {
      let aud = this.audioCache.get(line.id);
      if (!aud) {
        aud = new Audio(`assets/voices/${line.id}.mp3`);
        aud.volume = 0.94;
        this.audioCache.set(line.id, aud);
      }
      this.currentAudio = aud;
      aud.currentTime = 0;
      aud.play().catch(() => {});
      return;
    }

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
