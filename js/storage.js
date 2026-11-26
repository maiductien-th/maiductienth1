// =========================================================
// PERSISTENT STORAGE (localStorage) FOR LEVELS, BXH & CONFIG
// =========================================================
(function (global) {
  'use strict';

  const STORAGE_KEY_PROFILES = 'ccvc_profiles_v1';
  const STORAGE_KEY_SETTINGS = 'ccvc_settings_v1';

  const DEFAULT_GIFT_MAPPINGS = {
    bait: 'rose, hoa hồng, hoa hong, tiktok, tim, heart, mồi, moi, gg, kem, ice cream',
    change_char: 'hat, mũ bảo hiểm, đổi nhân vật, doi nhan vat, đổi skin, doi skin, biến hình, bien hinh, nón, non',
    tent: 'doughnut, bánh rán, banh ran, lều, leu, tent, donut',
    boat: 'perfume, nước hoa, nuoc hoa, cap, mũ, mu, thuyền, thuyen, boat',
    tractor: 'heart me, trái tim tay, trai tim tay, máy cày, may cay, tractor, panda',
    ferrari: 'money gun, súng tiền, sung tien, ferrari, siêu xe, sieu xe, corgi',
    lamborghini: 'lion, sư tử, su tu, sports car, lamborghini, lambo, castle',
    submarine: 'universe, vũ trụ, vu tru, tàu ngầm, tau ngam, submarine, whale, cá voi',
    waiter: 'coffee, cà phê, ca phe, burger, pizza, đồ ăn, do an, trà sữa, tra sua, phục vụ',
    buff_common: 'finger heart, ngón tay trái tim, buff thường, buff thuong, rose bouquet, bó hoa',
    buff_special: 'galaxy, thiên hà, thien ha, crown, vương miện, vuong mien, buff đặc biệt, buff dac biet, dragon, rồng',
    zoom: 'sunglasses, kính râm, kinh ram, soi, zoom, spotlight, camera, microphone, mic'
  };

  const DEFAULT_SETTINGS = {
    wsUrl: 'ws://localhost:21213',
    botEnabled: true,
    soundEnabled: true,
    voiceEnabled: true,
    showChatFeed: true,
    cameraAutoScroll: true,
    scrollSpeed: 26,
    giftMappings: Object.assign({}, DEFAULT_GIFT_MAPPINGS)
  };

  class GameStorage {
    constructor() {
      this.profiles = this._loadJSON(STORAGE_KEY_PROFILES, {});
      const savedSettings = this._loadJSON(STORAGE_KEY_SETTINGS, {});
      this.settings = Object.assign({}, DEFAULT_SETTINGS, savedSettings);
      this.settings.giftMappings = Object.assign(
        {},
        DEFAULT_GIFT_MAPPINGS,
        savedSettings.giftMappings || {}
      );
      this._saveTimer = null;
    }

    _loadJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    }

    scheduleSave() {
      if (this._saveTimer) return;
      this._saveTimer = setTimeout(() => {
        this._saveTimer = null;
        this.saveNow();
      }, 800);
    }

    saveNow() {
      try {
        localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(this.profiles));
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
      } catch (e) {
        console.warn('[GameStorage] Could not save to localStorage:', e);
      }
    }

    xpForNextLevel(level) {
      return Math.floor(80 * Math.pow(1.32, Math.max(0, level - 1)));
    }

    getOrCreateProfile(userId, displayName, avatarUrl) {
      const key = String(userId || displayName).toLowerCase().trim();
      let p = this.profiles[key];
      if (!p) {
        p = {
          key,
          name: displayName || 'Cần Thủ',
          avatarUrl: avatarUrl || '',
          level: 1,
          xp: 0,
          vip: 0,
          totalWeight: 0,
          catchCount: 0,
          bestFishName: '',
          bestFishWeight: 0,
          bestFishTier: 'common',
          bestFishPath: '',
          unlockedGear: [],
          lastSeen: Date.now()
        };
        this.profiles[key] = p;
      } else {
        if (displayName) p.name = displayName;
        if (avatarUrl) p.avatarUrl = avatarUrl;
        p.lastSeen = Date.now();
      }
      this.scheduleSave();
      return p;
    }

    addXP(profile, amount) {
      let leveledUp = false;
      profile.xp += Math.max(1, Math.round(amount));
      while (profile.xp >= this.xpForNextLevel(profile.level)) {
        profile.xp -= this.xpForNextLevel(profile.level);
        profile.level++;
        leveledUp = true;
      }
      this.scheduleSave();
      return leveledUp;
    }

    recordCatch(profile, fish, weightKg, xpGain) {
      profile.totalWeight = Math.round((profile.totalWeight + weightKg) * 10) / 10;
      profile.catchCount += 1;
      if (weightKg > profile.bestFishWeight) {
        profile.bestFishWeight = weightKg;
        profile.bestFishName = fish.name;
        profile.bestFishTier = fish.tier;
        profile.bestFishPath = fish.path;
      }
      const leveledUp = this.addXP(profile, xpGain);
      this.scheduleSave();
      return leveledUp;
    }

    unlockGear(profile, gearId) {
      if (!profile.unlockedGear) profile.unlockedGear = [];
      if (!profile.unlockedGear.includes(gearId)) {
        profile.unlockedGear.push(gearId);
      }
      profile.vip = Math.min(9, Math.max(profile.vip, 1 + Math.floor(profile.unlockedGear.length / 2)));
      this.scheduleSave();
    }

    getLeaderboard(sortBy) {
      const arr = Object.values(this.profiles);
      if (sortBy === 'level') {
        arr.sort((a, b) => (b.level - a.level) || (b.xp - a.xp));
      } else if (sortBy === 'best') {
        arr.sort((a, b) => (b.bestFishWeight - a.bestFishWeight) || (b.totalWeight - a.totalWeight));
      } else {
        arr.sort((a, b) => (b.totalWeight - a.totalWeight) || (b.level - a.level));
      }
      return arr.slice(0, 30);
    }

    resetProfiles() {
      this.profiles = {};
      this.saveNow();
    }
  }

  global.DEFAULT_GIFT_MAPPINGS = DEFAULT_GIFT_MAPPINGS;
  global.GameStorage = GameStorage;
})(window);
