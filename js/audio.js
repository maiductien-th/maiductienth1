// =========================================================
// AUDIO ENGINE (Web Audio SFX + Ambient Rain) & AI VIETNAMESE VOICE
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
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = this.ctx.state === 'running';
      if (this.unlocked && this.isRaining && !this.rainNode) {
        this._startRainLoop();
      }
      return this.unlocked;
    }

    setEnabled(val) {
      this.enabled = !!val;
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(
          this.enabled && this.isRaining ? 0.045 : 0.0001,
          this.ctx.currentTime,
          0.3
        );
      }
    }

    setWeatherRain(raining) {
      this.isRaining = !!raining;
      if (!this.ctx || !this.unlocked) return;
      if (this.isRaining && !this.rainNode) {
        this._startRainLoop();
      }
      if (this.rainGain) {
        this.rainGain.gain.setTargetAtTime(
          this.enabled && this.isRaining ? 0.045 : 0.0001,
          this.ctx.currentTime,
          0.5
        );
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
          data[i] = last * 2.4;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 0.7;

        const gain = ctx.createGain();
        gain.gain.value = this.enabled && this.isRaining ? 0.045 : 0.0001;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this.rainNode = src;
        this.rainGain = gain;
      } catch (e) {}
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
      gain.gain.linearRampToValueAtTime(vol || 0.1, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _noiseSplash(dur, vol, freq) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = freq || 900;
      filt.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = vol || 0.14;
      src.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      src.start();
    }

    playCast() {
      this._tone(520, 0.14, 'triangle', 0.05, 0, 210);
      this._tone(340, 0.12, 'sine', 0.07, 0.14, 150);
    }

    playBite() {
      this._tone(880, 0.09, 'sine', 0.09, 0);
      this._tone(1174, 0.11, 'sine', 0.09, 0.09);
    }

    playSplash(big) {
      this._noiseSplash(big ? 0.55 : 0.28, big ? 0.18 : 0.09, big ? 680 : 1200);
    }

    playCatch(tier) {
      if (tier === 'nightmare') {
        this.playSplash(true);
        this._tone(110, 0.85, 'sawtooth', 0.12, 0, 55);
        [220, 277.18, 329.63, 440, 554.37, 659.25].forEach((f, i) => {
          this._tone(f, 0.45, 'triangle', 0.11, 0.06 * i);
        });
      } else if (tier === 'legendary') {
        this.playSplash(true);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone(f, 0.36, 'triangle', 0.11, 0.075 * i);
        });
      } else if (tier === 'rare') {
        this.playSplash(false);
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          this._tone(f, 0.22, 'sine', 0.085, 0.06 * i);
        });
      } else {
        this.playSplash(false);
        this._tone(523.25, 0.12, 'sine', 0.06, 0);
        this._tone(659.25, 0.16, 'sine', 0.06, 0.07);
      }
    }

    playGift(special) {
      const notes = special
        ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5]
        : [587.33, 739.99, 880, 1174.66];
      notes.forEach((f, i) => this._tone(f, 0.24, 'triangle', 0.095, 0.055 * i));
    }

    playWaiterBell() {
      this._tone(1396.9, 0.42, 'sine', 0.12, 0);
      this._tone(2793.8, 0.28, 'sine', 0.05, 0.01);
    }

    playLike() {
      this._tone(740, 0.08, 'sine', 0.045, 0, 980);
    }

    playJoin() {
      this._tone(440, 0.11, 'sine', 0.06, 0);
      this._tone(659.25, 0.14, 'sine', 0.065, 0.08);
    }

    playLevelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone(f, 0.2, 'sine', 0.08, 0.07 * i);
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
        // Prefer Google / Microsoft Vietnamese natural voices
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

    /**
     * priority: 1 = routine (welcome/common catch), 2 = gift/rare, 3 = legendary/nightmare
     */
    speak(text, priority) {
      if (!this.enabled || !this.supported || !text) return;
      const prio = priority || 1;
      const clean = String(text).replace(/\s+/g, ' ').trim();
      if (!clean) return;

      // Avoid queue flooding during high chat traffic
      if (prio === 1 && (this.queue.length >= 2 || this.speaking)) {
        return;
      }
      if (prio >= 3) {
        // Urgent epic announcement cuts through routine queue
        this.queue = this.queue.filter((q) => q.prio >= 3);
        if (this.speaking && Date.now() - this.lastSpokenAt > 1200) {
          try { global.speechSynthesis.cancel(); } catch (e) {}
          this.speaking = false;
        }
      } else if (this.queue.length >= 4) {
        // Drop lowest-priority oldest entry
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

        // Safety watchdog in case browser speech engine stalls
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
