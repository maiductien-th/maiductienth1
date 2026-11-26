// =========================================================
// REAL MP3 AUDIO ENGINE (FROM Am.thanh.chuyen.dung.cho.cau.ca.rar)
// + AMBIENT RAIN LAYER & VIETNAMESE AI VOICE ANNOUNCER
// 100% file:// offline compatible (HTMLAudioElement, zero fetch!)
// =========================================================
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.unlocked = false;
      this.rainNode = null;
      this.rainGain = null;
      this.isRaining = false;

      // Real MP3 bank from window.ASSET_MANIFEST.audio
      this.audioBank = (global.ASSET_MANIFEST && global.ASSET_MANIFEST.audio) || {};
      this.ambientEl = null;
      this.lastPlayAt = {}; // per-category rate limit so 50 anglers never distort audio
      this.activeVoices = 0;
      this.maxConcurrentSfx = 8;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = !this.ctx || this.ctx.state === 'running';

      if (this.unlocked) {
        if (this.isRaining && !this.rainNode && this.ctx) {
          this._startRainLoop();
        }
        this._ensureAmbientLoop();
      }
      return this.unlocked;
    }

    setEnabled(val) {
      this.enabled = !!val;
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(
          this.enabled && this.isRaining ? 0.035 : 0.0001,
          this.ctx.currentTime,
          0.3
        );
      }
      if (this.ambientEl) {
        if (this.enabled && this.unlocked) {
          this.ambientEl.volume = this.isRaining ? 0.14 : 0.18;
          this.ambientEl.play().catch(() => {});
        } else {
          this.ambientEl.pause();
        }
      }
    }

    setWeatherRain(raining) {
      this.isRaining = !!raining;
      if (this.ambientEl && this.enabled && this.unlocked) {
        this.ambientEl.volume = this.isRaining ? 0.14 : 0.18;
      }
      if (!this.ctx || !this.unlocked) return;
      if (this.isRaining && !this.rainNode) {
        this._startRainLoop();
      }
      if (this.rainGain) {
        this.rainGain.gain.setTargetAtTime(
          this.enabled && this.isRaining ? 0.035 : 0.0001,
          this.ctx.currentTime,
          0.5
        );
      }
    }

    _ensureAmbientLoop() {
      const ambList = this.audioBank.ambient;
      if (!ambList || !ambList.length) return;
      if (!this.ambientEl) {
        const el = new Audio(ambList[0].path); // Câu cá - Sóng biển bến tàu.mp3
        el.loop = true;
        el.volume = this.isRaining ? 0.14 : 0.18;
        this.ambientEl = el;
      }
      if (this.enabled) {
        this.ambientEl.play().catch(() => {});
      }
    }

    _startRainLoop() {
      try {
        const ctx = this.ctx;
        const len = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.04 * white) / 1.04;
          data[i] = last * 2.2;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 0.7;

        const gain = ctx.createGain();
        gain.gain.value = this.enabled && this.isRaining ? 0.035 : 0.0001;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this.rainNode = src;
        this.rainGain = gain;
      } catch (e) {}
    }

    /**
     * Play a random real MP3 from a manifest audio category with smart concurrency & rate-limiting.
     */
    _playClip(category, vol, minGapMs, force) {
      if (!this.enabled || !this.unlocked) return false;
      const list = this.audioBank[category];
      if (!list || !list.length) return false;

      const now = Date.now();
      const gap = minGapMs || 180;
      if (!force && this.lastPlayAt[category] && now - this.lastPlayAt[category] < gap) {
        return true; // throttled gracefully
      }
      if (!force && this.activeVoices >= this.maxConcurrentSfx) {
        return true;
      }

      this.lastPlayAt[category] = now;
      const item = list[Math.floor(Math.random() * list.length)];
      try {
        const el = new Audio(item.path);
        el.volume = Math.max(0.05, Math.min(1, vol || 0.45));
        this.activeVoices++;
        const cleanup = () => {
          this.activeVoices = Math.max(0, this.activeVoices - 1);
          el.onended = null;
          el.onerror = null;
        };
        el.onended = cleanup;
        el.onerror = cleanup;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(cleanup);
        }
        return true;
      } catch (e) {
        return false;
      }
    }

    _tone(freq, dur, type, vol, startDelay, endFreq) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + (startDelay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playCast() {
      if (!this._playClip('cast', 0.34, 280)) {
        this._tone(520, 0.14, 'triangle', 0.05, 0, 210);
      }
      setTimeout(() => {
        this._playClip('plop', 0.28, 300);
      }, 220);
    }

    playBite() {
      this._playClip('bite', 0.42, 260);
      this._tone(960, 0.07, 'sine', 0.05, 0);
    }

    playReel() {
      this._playClip('reel', 0.36, 320);
    }

    playSplash(big) {
      if (big) {
        this._playClip('splash_heavy', 0.62, 200, true);
      } else {
        this._playClip('splash', 0.42, 240);
      }
    }

    playImpact() {
      this._playClip('impact', 0.52, 200, true);
    }

    playCatch(tier) {
      if (tier === 'nightmare') {
        this._playClip('splash_heavy', 0.85, 0, true);
        setTimeout(() => this._playClip('impact', 0.7, 0, true), 120);
        this._tone(110, 0.8, 'sawtooth', 0.10, 0, 55);
        [220, 277.18, 329.63, 440, 554.37, 659.25].forEach((f, i) => {
          this._tone(f, 0.42, 'triangle', 0.10, 0.06 * i);
        });
      } else if (tier === 'legendary') {
        this._playClip('splash_heavy', 0.78, 0, true);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone(f, 0.35, 'triangle', 0.10, 0.07 * i);
        });
      } else if (tier === 'rare') {
        this._playClip('splash', 0.58, 150, true);
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          this._tone(f, 0.22, 'sine', 0.075, 0.055 * i);
        });
      } else {
        this._playClip('splash', 0.36, 280);
      }
    }

    playGift(special) {
      if (special) this._playClip('impact', 0.35, 300);
      const notes = special
        ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5]
        : [587.33, 739.99, 880, 1174.66];
      notes.forEach((f, i) => this._tone(f, 0.24, 'triangle', 0.09, 0.055 * i));
    }

    playWaiterBell() {
      this._tone(1396.9, 0.42, 'sine', 0.11, 0);
      this._tone(2793.8, 0.28, 'sine', 0.05, 0.01);
    }

    playLike() {
      this._tone(740, 0.08, 'sine', 0.04, 0, 980);
    }

    playJoin() {
      this._playClip('plop', 0.3, 300);
      this._tone(440, 0.10, 'sine', 0.05, 0);
      this._tone(659.25, 0.12, 'sine', 0.055, 0.07);
    }

    playLevelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, 0.2, 'sine', 0.075, 0.07 * i);
      });
    }
  }

  // =========================================================
  // AI VIETNAMESE VOICE ANNOUNCER (Web Speech API Queue)
  // =========================================================
  class AIVoiceAnnouncer {
    constructor() {
      this.enabled = true;
      this.supported = typeof global.speechSynthesis !== 'undefined';
      this.viVoice = null;
      this.queue = [];
      this.speaking = false;
      this.lastSpokenAt = 0;
      if (this.supported) {
        this._pickVoice();
        if (global.speechSynthesis.onvoiceschanged !== undefined) {
          global.speechSynthesis.onvoiceschanged = () => this._pickVoice();
        }
      }
    }

    _pickVoice() {
      try {
        const voices = global.speechSynthesis.getVoices() || [];
        this.viVoice =
          voices.find((v) => /vi[-_]?VN/i.test(v.lang) && /google|hoaimy|namminh|natural/i.test(v.name)) ||
          voices.find((v) => /vi[-_]?VN/i.test(v.lang)) ||
          voices.find((v) => /vietnam/i.test(v.name)) ||
          null;
      } catch (e) {}
    }

    setEnabled(val) {
      this.enabled = !!val;
      if (!this.enabled && this.supported) {
        this.queue = [];
        try { global.speechSynthesis.cancel(); } catch (e) {}
        this.speaking = false;
      }
    }

    speak(text, priority) {
      if (!this.enabled || !this.supported || !text) return;
      const prio = priority || 1;
      const clean = String(text).replace(/\s+/g, ' ').trim();
      if (!clean) return;

      if (prio === 1 && (this.queue.length >= 2 || this.speaking)) {
        return;
      }
      if (prio >= 3) {
        this.queue = this.queue.filter((q) => q.prio >= 3);
        if (this.speaking && Date.now() - this.lastSpokenAt > 1200) {
          try { global.speechSynthesis.cancel(); } catch (e) {}
          this.speaking = false;
        }
      } else if (this.queue.length >= 4) {
        const dropIdx = this.queue.findIndex((q) => q.prio < prio);
        if (dropIdx >= 0) this.queue.splice(dropIdx, 1);
        else return;
      }

      this.queue.push({ text: clean, prio });
      this.queue.sort((a, b) => b.prio - a.prio);
      this._pump();
    }

    _pump() {
      if (this.speaking || !this.queue.length || !this.enabled || !this.supported) return;
      const item = this.queue.shift();
      try {
        const utter = new SpeechSynthesisUtterance(item.text);
        utter.lang = 'vi-VN';
        if (this.viVoice) utter.voice = this.viVoice;
        utter.rate = item.prio >= 3 ? 1.05 : 1.12;
        utter.pitch = item.prio >= 3 ? 1.08 : 1.02;
        utter.volume = 1.0;

        this.speaking = true;
        this.lastSpokenAt = Date.now();

        const done = () => {
          this.speaking = false;
          setTimeout(() => this._pump(), 180);
        };
        utter.onend = done;
        utter.onerror = done;

        setTimeout(() => {
          if (this.speaking && Date.now() - this.lastSpokenAt > 11000) {
            this.speaking = false;
            try { global.speechSynthesis.cancel(); } catch (e) {}
            this._pump();
          }
        }, 11500);

        global.speechSynthesis.speak(utter);
      } catch (e) {
        this.speaking = false;
      }
    }
  }

  global.SoundEngine = SoundEngine;
  global.AIVoiceAnnouncer = AIVoiceAnnouncer;
})(window);
