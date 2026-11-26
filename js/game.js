// =========================================================
// CORE 60 FPS FISHING GAME ENGINE (HTML5 CANVAS)
// =========================================================
(function (global) {
  'use strict';

  const WEATHERS = [
    {
      id: 'rain',
      name: 'Trời Mưa',
      icon: '🌧️',
      banner: 'TRỜI MƯA · CÁ LỚN DỄ CẮN',
      rareBonus: 0.10,
      weightMult: 1.22,
      biteSpeedMult: 1.15,
      xpMult: 1.1
    },
    {
      id: 'sunny',
      name: 'Trời Nắng',
      icon: '☀️',
      banner: 'TRỜI NẮNG · COMMENT "1" ĐỂ VÀO CÂU',
      rareBonus: 0,
      weightMult: 1.0,
      biteSpeedMult: 1.0,
      xpMult: 1.0
    },
    {
      id: 'golden',
      name: 'Giờ Vàng',
      icon: '✨',
      banner: 'GIỜ VÀNG · BÃO CÁ KHỦNG · x1.5 XP',
      rareBonus: 0.08,
      weightMult: 1.3,
      biteSpeedMult: 1.25,
      xpMult: 1.5
    }
  ];

  const TIER_LABELS = {
    common: { vi: 'cá thường', badge: 'CÁ THƯỜNG', color: '#cbd5e1', xpMin: 12, xpMax: 24 },
    rare: { vi: 'cá hiếm', badge: '✨ CÁ HIẾM ✨', color: '#38bdf8', xpMin: 45, xpMax: 95 },
    legendary: { vi: 'cá huyền thoại', badge: '👑 CÁ HUYỀN THOẠI 👑', color: '#facc15', xpMin: 220, xpMax: 450 },
    nightmare: { vi: 'quái vật ác mộng', badge: '👹 ÁC MỘNG DÂN CÂU 👹', color: '#f87171', xpMin: 850, xpMax: 1800 }
  };

  function randRange(a, b) {
    return a + Math.random() * (b - a);
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function pickDifferent(arr, current) {
    if (!arr || arr.length <= 1) return arr[0];
    let next = pick(arr);
    for (let i = 0; i < 6 && next === current; i++) {
      next = pick(arr);
    }
    return next;
  }
  function formatKg(val) {
    return Number(val).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  function clamp(v, mn, mx) {
    return v < mn ? mn : v > mx ? mx : v;
  }

  class FishingGameEngine {
    constructor(canvas, assets, storage, sound, voice, world, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.assets = assets;
      this.storage = storage;
      this.sound = sound;
      this.voice = voice;
      this.world = world;
      this.cb = callbacks || {};

      this.viewW = world.viewW;
      this.viewH = world.viewH;
      this.dpr = 2;

      // Active players keyed by lowercase userKey
      this.players = new Map();
      this.roundRecord = { fishName: '', catcher: '', catcherAvatar: '', weight: 0, path: '', tier: 'common' };

      // Camera state (world coords)
      this.cam = {
        x: this.viewW * 0.5,
        y: this.viewH * 0.5,
        zoom: 1.0,
        targetX: this.viewW * 0.5,
        targetY: this.viewH * 0.5,
        targetZoom: 1.0,
        scrollDir: 1,
        autoScroll: storage.settings.cameraAutoScroll !== false,
        scrollSpeed: storage.settings.scrollSpeed || 26,
        dragging: false,
        dragStartY: 0,
        dragCamStartY: 0,
        shakeTime: 0,
        shakeMag: 0
      };

      // 5-second cinematic zoom spotlight (includes player TikTok Avatar!)
      this.focus = {
        player: null,
        timer: 0,
        duration: 5.0,
        reason: '',
        priority: 0
      };

      // Dynamic weather (starts on Rain to match reference screenshots!)
      this.weatherIdx = 0;
      this.weatherTimer = 85;
      this.rainDrops = [];
      this.rainRings = [];
      this.waterGlints = [];
      this.particles = [];

      this._initAmbientEntities();

      this.time = 0;
      this.lastFrame = 0;
      this.fps = 60;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
      this._welcomeCalloutTimer = 38;
      this._running = false;

      this._setupCanvasSize();
      this._bindPointerNavigation();
    }

    get weather() {
      return WEATHERS[this.weatherIdx];
    }

    _initAmbientEntities() {
      for (let i = 0; i < 85; i++) {
        this.rainDrops.push({
          x: Math.random() * this.viewW,
          y: Math.random() * this.viewH,
          len: randRange(13, 25),
          speed: randRange(440, 620),
          alpha: randRange(0.22, 0.55)
        });
      }
      for (let i = 0; i < 24; i++) {
        this.rainRings.push({
          fracX: randRange(0.12, 0.88),
          y: Math.random() * this.viewH,
          t: Math.random(),
          dur: randRange(0.75, 1.35)
        });
      }
      for (let i = 0; i < 18; i++) {
        this.waterGlints.push({
          fracX: randRange(0.15, 0.85),
          y: Math.random() * this.viewH,
          speed: randRange(10, 22),
          scale: randRange(0.35, 0.72),
          alpha: randRange(0.14, 0.30),
          kind: i % 2 === 0 ? 'water_glint' : 'water_sparkle'
        });
      }
    }

    _setupCanvasSize() {
      this.dpr = Math.min(window.devicePixelRatio || 2, 2);
      this.canvas.width = this.viewW * this.dpr;
      this.canvas.height = this.viewH * this.dpr;
    }

    _bindPointerNavigation() {
      const el = this.canvas;
      const toLogicalDelta = (clientDy) => {
        const rect = el.getBoundingClientRect();
        return rect.height > 0 ? (clientDy / rect.height) * this.viewH : clientDy;
      };

      el.addEventListener('pointerdown', (e) => {
        this.sound.unlock();
        if (this.focus.timer > 0) return;
        this.cam.dragging = true;
        this.cam.dragStartY = e.clientY;
        this.cam.dragCamStartY = this.cam.targetY;
        el.setPointerCapture(e.pointerId);
      });

      el.addEventListener('pointermove', (e) => {
        if (!this.cam.dragging) return;
        const dy = toLogicalDelta(e.clientY - this.cam.dragStartY);
        this.scrollCameraToY(this.cam.dragCamStartY - dy);
      });

      const stopDrag = () => {
        this.cam.dragging = false;
      };
      el.addEventListener('pointerup', stopDrag);
      el.addEventListener('pointercancel', stopDrag);

      el.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          if (this.focus.timer > 0) return;
          this.scrollCameraToY(this.cam.targetY + e.deltaY * 0.65);
        },
        { passive: false }
      );
    }

    scrollCameraToY(worldY) {
      const minY = this.viewH * 0.5;
      const maxY = Math.max(minY, this.world.worldH - this.viewH * 0.5);
      this.cam.targetY = clamp(worldY, minY, maxY);
    }

    scrollCameraToRatio(ratio) {
      const minY = this.viewH * 0.5;
      const maxY = Math.max(minY, this.world.worldH - this.viewH * 0.5);
      this.cam.targetY = minY + clamp(ratio, 0, 1) * (maxY - minY);
    }

    start() {
      if (this._running) return;
      this._running = true;
      this.lastFrame = performance.now();
      this.sound.setWeatherRain(this.weather.id === 'rain');
      this._emitWeatherUI();
      const loop = (now) => {
        if (!this._running) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        this.update(dt);
        this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    /**
     * Live world position of a player (smoothly rows out to mid-river when sitting on Boat / Submarine!)
     */
    _getPlayerPos(p) {
      const s = p.slot;
      const onSub = p.props.has('submarine');
      const onBoat = !onSub && p.props.has('boat');
      const onWater = onBoat || onSub;
      const t = p.boatLerp || 0;
      const bob = onWater ? Math.sin(this.time * 2.5 + p.bobPhase) * 2.6 * t : 0;
      const x = s.x + (s.boatX - s.x) * t;
      const y = s.y + (s.boatY - s.y) * t + bob;
      const floatX = s.floatX + (s.boatFloatX - s.floatX) * t;
      const floatY = s.floatY + (s.boatFloatY - s.floatY) * t;
      return {
        x,
        y,
        floatX,
        floatY,
        onWater: t > 0.15,
        vehicleKey: onSub ? 'submarine' : onBoat ? 'boat' : null,
        bob
      };
    }

    // =========================================================
    // PLAYER MANAGEMENT & INTERACTIONS
    // =========================================================
    handleViewerEnterRoom(displayName) {
      if (!displayName) return;
      this._emitFeed('join', displayName, 'vừa vào phòng LIVE · Comment "1" để vào câu!');
      this.voice.speak(
        `Chào mừng ${displayName} vào hồ câu cá vạn cân! Comment số 1 để nhận nhân vật và cần câu miễn phí, thả tim hoặc follow nhận ngay mồi câu nhé!`,
        1
      );
    }

    /**
     * Comment "1" -> Add player to a RANDOM free slot along the winding riverbank.
     * STRICT RULE: Gets character + face + rod + float + bucket ONLY. NO BAIT until gifting/liking/following!
     */
    addPlayer(userId, displayName, avatarUrl, opts) {
      const o = opts || {};
      const key = String(userId || displayName).toLowerCase().trim();
      if (this.players.has(key)) {
        const existing = this.players.get(key);
        if (avatarUrl) {
          existing.profile.avatarUrl = avatarUrl;
          existing._cachedAvatarUrl = null;
        }
        if (!o.silent) {
          this.showChatBubble(existing, existing.bait > 0 ? 'Đang kéo cá mạnh tay!' : 'Thả tim/Follow/Tặng quà nhận mồi nè!');
        }
        return existing;
      }

      const slot = this.world.findFreeSlot();
      if (!slot) {
        this._emitFeed('system', 'Hệ thống', 'Hồ đã đầy 1000 cần thủ!');
        return null;
      }

      const profile = this.storage.getOrCreateProfile(key, displayName, avatarUrl);
      const manifest = this.assets.manifest;

      // Restore saved character/face or pick randomly
      const charMeta =
        (profile.charId && manifest.characters.find((c) => c.id === profile.charId)) ||
        pick(manifest.characters);
      const faceMeta =
        (profile.faceId && manifest.faces.find((f) => f.id === profile.faceId)) ||
        pick(manifest.faces);
      const excitedFaceMeta = pickDifferent(manifest.faces, faceMeta);
      const floatKey = pick(['float_1', 'float_2', 'float_3']);
      const rodKey = pick(['rod_basic', 'rod_sport', 'rod_lure']);
      const baitBagKey = pick(['bait_green', 'bait_sack']);

      const restoredProps = new Set(profile.unlockedGear || []);
      const startsOnWater = restoredProps.has('boat') || restoredProps.has('submarine');

      const player = {
        key,
        name: profile.name,
        profile,
        slot,
        charMeta,
        faceMeta,
        excitedFaceMeta,
        rodKey,
        floatKey,
        baitBagKey,
        bait: o.initialBait || 0,
        state: (o.initialBait || 0) > 0 ? 'CASTING' : 'WAITING_BAIT',
        stateTimer: (o.initialBait || 0) > 0 ? randRange(0.2, 1.4) : 0,
        stateDuration: 0.65,
        bobPhase: Math.random() * Math.PI * 2,
        boatLerp: startsOnWater ? 1.0 : 0.0,
        bubbleText: '',
        bubbleTimer: 0,
        waiterTimer: 0,
        waiterFace: pick(manifest.faces),
        activeBuff: null,
        props: restoredProps,
        speedBoostTimer: 0,
        likeBaitCooldown: 0,
        caughtFish: null,
        caughtWeight: 0,
        caughtXp: 0,
        splashTimer: 0,
        splashType: 'splash_big',
        joinPop: 1.0,
        _cachedAvatarUrl: null
      };

      if (player.props.has('lamborghini') || player.props.has('submarine') || player.props.has('ferrari') || player.props.has('boat')) {
        player.rodKey = 'rod_lure';
      }

      slot.player = player;
      this.players.set(key, player);
      // Warm up avatar cache immediately
      this.assets.getPlayerAvatarSrc(player);

      if (!o.silent) {
        this.sound.playJoin();
        this.showChatBubble(player, player.bait > 0 ? 'Thả cần săn cá khủng!' : '1 · Đã vào bờ hồ!');
        this._emitFeed('join', player.name, 'comment "1" đã vào hồ nhận cần câu!');
        if (!o.skipVoice) {
          this.voice.speak(
            `${player.name} đã vào bờ hồ nhận cần câu! Thả tim, follow để nhận 1 lượt mồi hoặc tặng quà mua 5 lượt mồi nhé!`,
            1
          );
        }
      }

      this._emitStatsUI();
      return player;
    }

    getRandomPlayer(predicate) {
      const arr = [];
      this.players.forEach((p) => {
        if (!predicate || predicate(p)) arr.push(p);
      });
      return arr.length ? pick(arr) : null;
    }

    showChatBubble(player, text) {
      if (!player || !text) return;
      player.bubbleText = String(text).slice(0, 42);
      player.bubbleTimer = 4.6;
    }

    handleComment(userId, displayName, text, avatarUrl) {
      const clean = String(text || '').trim();
      if (!clean) return;
      const key = String(userId || displayName).toLowerCase().trim();
      const lower = clean.toLowerCase();

      if (lower === '1' || lower === 'số 1' || lower === 'so 1' || lower === 'vào câu' || lower === 'vao cau') {
        this.addPlayer(userId, displayName, avatarUrl);
        return;
      }

      const p = this.players.get(key);
      if (p) {
        if (avatarUrl) {
          p.profile.avatarUrl = avatarUrl;
          p._cachedAvatarUrl = null;
        }
        this.showChatBubble(p, clean);
        this._emitFeed('chat', p.name, clean);
      } else {
        this._emitFeed('chat', displayName, clean);
      }
    }

    /**
     * Thả tim (Like): Cộng XP, tim bay, cá cắn nhanh hơn + TẶNG 1 LƯỢT MỒI!
     */
    handleLike(userId, displayName, count, avatarUrl, opts) {
      const o = opts || {};
      const key = String(userId || displayName).toLowerCase().trim();
      let p = this.players.get(key);
      if (!p && userId && !o.allowRandom) {
        // Real TikTok viewer liking gets placed on a random riverbank slot automatically if not yet in lake
        p = this.addPlayer(userId, displayName, avatarUrl, { skipVoice: true });
      }
      if (!p) p = this.getRandomPlayer();
      if (!p) return;

      if (avatarUrl) {
        p.profile.avatarUrl = avatarUrl;
        p._cachedAvatarUrl = null;
      }

      const likes = Math.max(1, Math.min(30, count || 1));
      const xpGain = Math.max(3, Math.round(likes * 2.2));
      const lvUp = this.storage.addXP(p.profile, xpGain);
      p.speedBoostTimer = Math.max(p.speedBoostTimer, 12);

      // Grant +1 bait turn for liking! (12s anti-tap-spam cooldown on live bursts; always instant when testing via Admin)
      let gotBait = false;
      if (o.forceBait || p.likeBaitCooldown <= 0) {
        p.bait += 1;
        p.likeBaitCooldown = 12;
        gotBait = true;
        if (p.state === 'WAITING_BAIT') {
          p.state = 'CASTING';
          p.stateTimer = 0.55;
          p.stateDuration = 0.55;
        }
      }

      const pos = this._getPlayerPos(p);
      const hearts = Math.min(6, Math.max(2, Math.ceil(likes / 3)));
      for (let i = 0; i < hearts; i++) {
        this.particles.push({
          type: 'heart',
          x: pos.x + randRange(-18, 18),
          y: pos.y - randRange(42, 62),
          vx: randRange(-14, 14),
          vy: randRange(-44, -26),
          life: 0,
          maxLife: randRange(1.1, 1.7),
          size: randRange(9, 13)
        });
      }
      this.spawnFloatingText(
        pos.x,
        pos.y - 68,
        gotBait ? `+1 MỒI ❤️ · +${xpGain} XP` : `+${xpGain} XP`,
        gotBait ? '#fcd34d' : '#4ade80'
      );
      this.sound.playLike();

      if (gotBait) {
        this._emitFeed('chat', p.name, '❤️ thả tim nhận ngay +1 lượt mồi câu!');
      }

      if (lvUp) {
        this.spawnFloatingText(pos.x, pos.y - 88, `LÊN LV.${p.profile.level}!`, '#fde047');
        this.sound.playLevelUp();
      }
    }

    /**
     * Follow: Chào mừng + buff tốc độ + TẶNG NGAY 1 LƯỢT MỒI!
     */
    handleFollow(userId, displayName, avatarUrl) {
      const key = String(userId || displayName).toLowerCase().trim();
      let p = this.players.get(key);
      if (!p) {
        p = this.addPlayer(userId, displayName, avatarUrl, { skipVoice: true });
      }
      if (p) {
        if (avatarUrl) {
          p.profile.avatarUrl = avatarUrl;
          p._cachedAvatarUrl = null;
        }
        p.bait += 1;
        if (p.state === 'WAITING_BAIT') {
          p.state = 'CASTING';
          p.stateTimer = 0.55;
          p.stateDuration = 0.55;
        }
        p.speedBoostTimer = Math.max(p.speedBoostTimer, 25);
        this.storage.addXP(p.profile, 35);
        const pos = this._getPlayerPos(p);
        this.spawnFloatingText(pos.x, pos.y - 74, '+1 MỒI 🪱 · +35 XP!', '#6ee7b7');
        this.showChatBubble(p, 'Follow nhận +1 mồi câu!');
      }
      this._emitFeed('follow', displayName, 'đã Follow · Tặng ngay +1 lượt mồi câu!');
      this.sound.playGift(false);
      this.voice.speak(`Cảm ơn ${displayName} đã follow kênh! Tặng ngay 1 lượt mồi câu miễn phí!`, 2);
    }

    /**
     * Trigger a Gift Action (auto-adds player if not yet on lake, zooms camera 5s with TikTok Avatar!).
     */
    triggerGiftAction(userId, displayName, actionId, giftDisplayName, avatarUrl, opts) {
      const o = opts || {};
      const key = String(userId || displayName).toLowerCase().trim();
      let p = this.players.get(key);
      if (!p) {
        p = this.addPlayer(userId, displayName, avatarUrl, { silent: true });
      }
      if (!p) return null;

      if (avatarUrl) {
        p.profile.avatarUrl = avatarUrl;
        p._cachedAvatarUrl = null;
      }

      const cat = global.GIFT_CATALOG[actionId] || global.GIFT_CATALOG.bait;
      const lvUp = this.storage.addXP(p.profile, cat.xp || 30);
      p.profile.vip = Math.max(p.profile.vip || 0, 1);

      let bannerTitle = `${p.name} tặng quà!`;
      let bannerSub = '';
      let bannerThumb = cat.thumb;
      let isSpecialBanner = false;
      let voiceMsg = '';
      let zoomReason = `${p.name} · ${cat.shortName}`;

      if (actionId === 'bait') {
        p.bait += 5;
        if (p.state === 'WAITING_BAIT') {
          p.state = 'CASTING';
          p.stateTimer = 0.55;
          p.stateDuration = 0.55;
        }
        bannerTitle = `🪱 ${p.name} MUA MỒI CÂU (+5 LƯỢT)`;
        bannerSub = `Túi mồi đã đặt cạnh nhân vật · Hiện có ${p.bait} lượt câu!`;
        voiceMsg = `Chúc mừng ${p.name} đã mua mồi câu! Bắt đầu thả câu 5 lượt cực cháy!`;
        this.showChatBubble(p, `Đã mua mồi! (${p.bait} lượt)`);
        this.sound.playGift(false);
      } else if (actionId === 'change_char') {
        // Gift: Change Character body + meme face!
        const m = this.assets.manifest;
        p.charMeta = pickDifferent(m.characters, p.charMeta);
        p.faceMeta = pickDifferent(m.faces, p.faceMeta);
        p.excitedFaceMeta = pickDifferent(m.faces, p.faceMeta);
        p.profile.charId = p.charMeta.id;
        p.profile.faceId = p.faceMeta.id;
        p._cachedAvatarUrl = null;
        this.assets.getPlayerAvatarSrc(p);
        p.joinPop = 1.0;

        bannerThumb = p.charMeta.path;
        bannerTitle = `🎭 ${p.name} ĐỔI NHÂN VẬT MỚI!`;
        bannerSub = 'Biến hình sang tạo hình & biểu cảm hài hước mới toanh!';
        voiceMsg = `Biến hình! ${p.name} vừa tặng quà đổi sang nhân vật mới cực ngầu!`;
        this.showChatBubble(p, 'Tạo hình mới cực cháy nè!');
        this.sound.playGift(false);
      } else if (actionId === 'waiter') {
        p.waiterTimer = 9.0;
        p.waiterFace = pick(this.assets.manifest.faces);
        p.speedBoostTimer = Math.max(p.speedBoostTimer, 30);
        bannerTitle = `🍽️ ${p.name} GỌI ĐỒ ĂN CAO CẤP`;
        bannerSub = 'Nhân viên phục vụ đang mang món ngon ra tận chỗ câu!';
        voiceMsg = `${p.name} đã gọi đồ ăn cao cấp! Nhân viên phục vụ đang mang món ngon ra tận chỗ câu!`;
        this.showChatBubble(p, 'Phục vụ ơi, mang đồ ăn ra đây!');
        this.sound.playWaiterBell();
      } else if (actionId === 'buff_common') {
        const buffMeta = pick(this.assets.manifest.buffs.common);
        p.activeBuff = { tier: 'common', meta: buffMeta, remainingCasts: 1 };
        bannerThumb = buffMeta.thumb || buffMeta.path;
        bannerTitle = `🔥 ${p.name} · BUFF THƯỜNG`;
        bannerSub = `${buffMeta.name} · Tăng thêm +4,5% tỉ lệ Cá Huyền Thoại lượt tới!`;
        voiceMsg = `${p.name} đã kích hoạt Buff Thường ${buffMeta.name}, tăng tỉ lệ câu cá huyền thoại ở lượt tiếp theo!`;
        this.showChatBubble(p, `🔥 ${buffMeta.name}!`);
        this.sound.playGift(false);
      } else if (actionId === 'buff_special') {
        const buffMeta = pick(this.assets.manifest.buffs.special);
        p.activeBuff = { tier: 'special', meta: buffMeta, remainingCasts: 1 };
        isSpecialBanner = true;
        bannerThumb = buffMeta.thumb || buffMeta.path;
        bannerTitle = `⚡ ${p.name} · BUFF ĐẶC BIỆT`;
        bannerSub = `${buffMeta.name} · Tăng thêm +2,5% Ác Mộng & +4,5% Huyền Thoại lượt tới!`;
        voiceMsg = `Cực cháy! ${p.name} đã kích hoạt Buff Đặc Biệt ${buffMeta.name}, tăng tỉ lệ câu cá huyền thoại và quái vật ác mộng lượt tiếp theo!`;
        this.showChatBubble(p, `⚡ ${buffMeta.name}!`);
        this.sound.playGift(true);
      } else if (actionId === 'zoom') {
        bannerTitle = `🎯 SPOTLIGHT · ${p.name}`;
        bannerSub = 'Camera đang phóng to cận cảnh nhân vật trong 5 giây!';
        voiceMsg = `Cả phòng cùng hướng mắt về cần thủ ${p.name} đang tỏa sáng trên sông!`;
        this.showChatBubble(p, 'Lên sóng 5 giây nào cả nhà ơi!');
        this.sound.playGift(false);
      } else {
        // Equipment / Vehicles: tent, boat, tractor, ferrari, lamborghini, submarine
        p.props.add(actionId);
        this.storage.unlockGear(p.profile, actionId);
        if (actionId === 'lamborghini' || actionId === 'submarine' || actionId === 'ferrari' || actionId === 'boat') {
          p.rodKey = 'rod_lure';
          if (actionId !== 'boat') isSpecialBanner = true;
        }
        // Grant +3 bonus bait if they currently have 0 so they immediately fish with their new ride!
        if (p.bait === 0) {
          p.bait = 3;
          p.state = 'CASTING';
          p.stateTimer = 0.6;
          p.stateDuration = 0.6;
        }
        if (actionId === 'boat') {
          bannerTitle = `🚣 ${p.name} LÊN THUYỀN RA GIỮA SÔNG!`;
          bannerSub = `Ngồi thuyền câu giữa dòng · +${(cat.legendaryBonus * 100).toFixed(1)}% Huyền Thoại · +${(cat.nightmareBonus * 100).toFixed(2)}% Ác Mộng`;
          voiceMsg = `Quá đỉnh! ${p.name} đã tặng quà nhận Thuyền Gỗ, chèo thẳng ra giữa sông ngồi câu cá khủng!`;
          this.showChatBubble(p, 'Lên thuyền ra giữa sông câu thôi!');
        } else if (actionId === 'submarine') {
          bannerTitle = `🚤 ${p.name} CƯỠI TÀU NGẦM GIỮA SÔNG!`;
          bannerSub = `+${(cat.legendaryBonus * 100).toFixed(1)}% Huyền Thoại · +${(cat.nightmareBonus * 100).toFixed(1)}% Ác Mộng`;
          voiceMsg = `Đẳng cấp! ${p.name} đã triệu hồi Tàu Ngầm VIP ra giữa sông săn quái vật!`;
          this.showChatBubble(p, 'Tàu ngầm xuất kích giữa sông!');
        } else {
          bannerTitle = `🎁 ${p.name} NHẬN ${cat.shortName.toUpperCase()}!`;
          bannerSub = `+${(cat.legendaryBonus * 100).toFixed(1)}% Huyền Thoại · +${(cat.nightmareBonus * 100).toFixed(2)}% Ác Mộng`;
          voiceMsg = `Quá đỉnh! ${p.name} đã tặng quà nhận ${cat.shortName} bên bờ sông, tăng tỉ lệ câu cá khủng!`;
          this.showChatBubble(p, `Vừa tậu ${cat.shortName} nè!`);
        }
        this.sound.playGift(isSpecialBanner);
      }

      const pos = this._getPlayerPos(p);
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          type: 'heart',
          x: pos.x + randRange(-24, 24),
          y: pos.y - randRange(36, 72),
          vx: randRange(-22, 22),
          vy: randRange(-58, -32),
          life: 0,
          maxLife: randRange(1.2, 1.9),
          size: randRange(10, 15)
        });
      }
      this.spawnFloatingText(pos.x, pos.y - 76, `+${cat.xp || 30} XP`, '#fde047');
      if (lvUp) {
        this.spawnFloatingText(pos.x, pos.y - 96, `LÊN LV.${p.profile.level}!`, '#4ade80');
      }

      // Zoom camera 5s to the gifter (displaying their TikTok Avatar!)
      if (!o.skipZoom) {
        this.focusPlayer(p, 5.0, zoomReason, isSpecialBanner ? 2 : 1);
      }

      if (this.cb.onGiftBanner) {
        this.cb.onGiftBanner({
          title: bannerTitle,
          sub: bannerSub,
          thumb: bannerThumb,
          special: isSpecialBanner
        });
      }
      this._emitFeed('gift', p.name, `tặng ${giftDisplayName || cat.shortName} → ${cat.shortName}`);
      if (!o.skipVoice && voiceMsg) {
        this.voice.speak(voiceMsg, isSpecialBanner ? 3 : 2);
      }

      this.storage.scheduleSave();
      return p;
    }

    focusPlayer(player, duration, reason, priority) {
      if (!player) return;
      const prio = priority || 1;
      if (this.focus.timer > 0 && prio < this.focus.priority) return;
      this.focus.player = player;
      this.focus.duration = duration || 5.0;
      this.focus.timer = duration || 5.0;
      this.focus.reason = reason || player.name;
      this.focus.priority = prio;
      if (this.cb.onZoomState) {
        this.cb.onZoomState(
          true,
          this.focus.reason,
          Math.ceil(this.focus.timer),
          this.assets.getPlayerAvatarSrc(player),
          player
        );
      }
    }

    clearFocus() {
      this.focus.player = null;
      this.focus.timer = 0;
      this.focus.priority = 0;
      this.cam.targetX = this.viewW * 0.5;
      this.cam.targetZoom = 1.0;
      if (this.cb.onZoomState) this.cb.onZoomState(false);
    }

    triggerScreenShake(duration, magnitude) {
      this.cam.shakeTime = Math.max(this.cam.shakeTime, duration);
      this.cam.shakeMag = Math.max(this.cam.shakeMag, magnitude);
    }

    // =========================================================
    // REBALANCED PROBABILITY SYSTEM (RARE & EXCITING, NEVER SPAMMY!)
    // Base: Common 74.0%, Rare 24.8%, Legendary 1.0%, Nightmare 0.2%
    // Gear, Level & Buffs boost drop chances moderately — NEVER guaranteed!
    // =========================================================
    computeDropRates(player) {
      let nightmare = 0.002; // 0.2% base
      let legendary = 0.010; // 1.0% base
      let rare = 0.248;      // 24.8% base

      // 1. Gentle Level scaling
      const lv = Math.max(1, player.profile.level || 1);
      legendary += Math.min(0.025, (lv - 1) * 0.0012);
      nightmare += Math.min(0.008, (lv - 1) * 0.0003);

      // 2. Permanent Gift Equipment/Vehicle boost (additive, moderate!)
      player.props.forEach((gearId) => {
        const cat = global.GIFT_CATALOG[gearId];
        if (cat) {
          legendary += cat.legendaryBonus || 0;
          nightmare += cat.nightmareBonus || 0;
        }
      });

      // 3. Single-cast Buff aura (meaningful boost, NEVER guaranteed!)
      if (player.activeBuff) {
        if (player.activeBuff.tier === 'common') {
          legendary += 0.045; // +4.5% Legendary chance
        } else if (player.activeBuff.tier === 'special') {
          nightmare += 0.025; // +2.5% Nightmare chance
          legendary += 0.045; // +4.5% Legendary chance
        }
      }

      // 4. Weather bonus (boosts Rare rate)
      rare += this.weather.rareBonus || 0;

      // Hard safety caps so high-VIP stacked players still experience suspense (never guaranteed!)
      nightmare = clamp(nightmare, 0.002, 0.08);
      legendary = clamp(legendary, 0.010, 0.18);
      const topSum = nightmare + legendary;
      const rem = Math.max(0.10, 1.0 - topSum);
      rare = Math.min(rare, rem * 0.55);
      const common = Math.max(0, 1.0 - nightmare - legendary - rare);

      return { common, rare, legendary, nightmare };
    }

    rollFish(player, forcedTier) {
      let tier = forcedTier;
      if (!tier) {
        const r = this.computeDropRates(player);
        const roll = Math.random();
        if (roll < r.nightmare) tier = 'nightmare';
        else if (roll < r.nightmare + r.legendary) tier = 'legendary';
        else if (roll < r.nightmare + r.legendary + r.rare) tier = 'rare';
        else tier = 'common';
      }

      const pool = this.assets.manifest.fish[tier] || this.assets.manifest.fish.common;
      const fish = pick(pool);
      const baseW = randRange(fish.minKg, fish.maxKg);
      const weight = Math.round(baseW * this.weather.weightMult * 10) / 10;

      const tInfo = TIER_LABELS[tier];
      const xp = Math.round(randRange(tInfo.xpMin, tInfo.xpMax) * this.weather.xpMult);
      return { fish, tier, weight, xp };
    }

    completeCatch(player, forcedTier) {
      const { fish, tier, weight, xp } = this.rollFish(player, forcedTier);

      if (player.activeBuff) {
        player.activeBuff.remainingCasts--;
        if (player.activeBuff.remainingCasts <= 0) {
          player.activeBuff = null;
        }
      }

      if (!forcedTier && player.bait > 0) {
        player.bait = Math.max(0, player.bait - 1);
      }

      player.caughtFish = fish;
      player.caughtWeight = weight;
      player.caughtXp = xp;
      player.state = 'CELEBRATING';
      player.stateTimer = tier === 'nightmare' || tier === 'legendary' ? 3.8 : 2.2;
      player.stateDuration = player.stateTimer;
      player.splashTimer = 0.85;
      player.splashType = tier === 'nightmare' || tier === 'legendary' ? 'splash_pillar' : 'splash_big';

      const leveledUp = this.storage.recordCatch(player.profile, fish, weight, xp);
      this.sound.playCatch(tier);

      const pos = this._getPlayerPos(player);
      const catcherAvatar = this.assets.getPlayerAvatarSrc(player);

      this.spawnFloatingText(
        pos.x,
        pos.y - 72,
        `+${xp} XP`,
        tier === 'nightmare' ? '#f87171' : tier === 'legendary' ? '#fde047' : '#4ade80'
      );
      if (leveledUp) {
        this.spawnFloatingText(pos.x, pos.y - 92, `LÊN LV.${player.profile.level}!`, '#fde047');
        this.sound.playLevelUp();
      }

      this.particles.push({
        type: 'splash',
        fxKey: player.splashType,
        x: pos.floatX,
        y: pos.floatY,
        life: 0,
        maxLife: 0.75,
        size: tier === 'nightmare' ? 115 : tier === 'legendary' ? 95 : tier === 'rare' ? 72 : 52
      });

      // Update Biggest Catch of the Round card (with catcher's TikTok Avatar!)
      if (weight > this.roundRecord.weight) {
        this.roundRecord = {
          fishName: fish.name,
          catcher: player.name,
          catcherAvatar,
          weight,
          path: fish.path,
          tier
        };
        if (this.cb.onRecordUpdate) this.cb.onRecordUpdate(this.roundRecord);
      }

      // Voice announcement
      const tierInfo = TIER_LABELS[tier];
      const kgSpoken = formatKg(weight).replace(',', ' phẩy ');
      if (tier === 'nightmare') {
        this.voice.speak(
          `Chấn động toàn hồ! ${player.name} vừa kéo lên quái vật ác mộng ${fish.name}, nặng khủng khiếp ${kgSpoken} ki lô gam!`,
          3
        );
      } else if (tier === 'legendary') {
        this.voice.speak(
          `Tuyệt đỉnh! ${player.name} vừa câu được cá huyền thoại ${fish.name}, nặng ${kgSpoken} ki lô gam!`,
          3
        );
      } else if (tier === 'rare') {
        this.voice.speak(
          `${player.name} vừa câu được cá hiếm ${fish.name}, nặng ${kgSpoken} ki lô gam!`,
          2
        );
      } else {
        this.voice.speak(
          `${player.name} câu được ${tierInfo.vi} ${fish.name} nặng ${kgSpoken} ki lô gam.`,
          1
        );
      }

      // Visual Showcases (with player's TikTok Avatar!) & 5s Zoom for Legendary/Nightmare
      if (tier === 'rare') {
        if (this.cb.onRareCatch) {
          this.cb.onRareCatch({ player, fish, tier, weight, xp, catcherAvatar });
        }
        this._emitFeed('chat', player.name, `✨ câu được ${fish.name} (${formatKg(weight)} kg)`);
      } else if (tier === 'legendary' || tier === 'nightmare') {
        this.focusPlayer(
          player,
          5.0,
          `${tier === 'nightmare' ? '👹 ÁC MỘNG' : '👑 HUYỀN THOẠI'} · ${player.name}`,
          tier === 'nightmare' ? 4 : 3
        );
        this.triggerScreenShake(tier === 'nightmare' ? 0.65 : 0.4, tier === 'nightmare' ? 7 : 4);
        if (this.cb.onEpicCatch) {
          this.cb.onEpicCatch({ player, fish, tier, weight, xp, catcherAvatar });
        }
        this._emitFeed(
          tier === 'nightmare' ? 'catch-nightmare' : 'catch-epic',
          player.name,
          `${tier === 'nightmare' ? '👹' : '👑'} kéo lên ${fish.name} nặng ${formatKg(weight)} kg!`
        );
      }
    }

    spawnFloatingText(x, y, text, color) {
      this.particles.push({
        type: 'text',
        x,
        y,
        vy: -32,
        text,
        color: color || '#4ade80',
        life: 0,
        maxLife: 1.55
      });
    }

    // =========================================================
    // WEATHER & LAKE CONTROLS
    // =========================================================
    cycleWeather() {
      this.weatherIdx = (this.weatherIdx + 1) % WEATHERS.length;
      this.weatherTimer = 85;
      this.sound.setWeatherRain(this.weather.id === 'rain');
      this._emitWeatherUI();
      this._emitFeed('system', 'Thời tiết', `Chuyển sang ${this.weather.name} · ${this.weather.banner}`);
    }

    clearLake() {
      this.world.slots.forEach((s) => {
        s.player = null;
      });
      this.players.clear();
      this.clearFocus();
      this.roundRecord = { fishName: '', catcher: '', catcherAvatar: '', weight: 0, path: '', tier: 'common' };
      this.cam.targetX = this.viewW * 0.5;
      this.cam.targetY = this.viewH * 0.5;
      this.cam.targetZoom = 1.0;
      if (this.cb.onRecordUpdate) this.cb.onRecordUpdate(this.roundRecord);
      this._emitStatsUI();
    }

    // =========================================================
    // UPDATE LOOP (60 FPS)
    // =========================================================
    update(dt) {
      this.time += dt;

      this._fpsAccum += dt;
      this._fpsFrames++;
      if (this._fpsAccum >= 0.6) {
        this.fps = Math.round(this._fpsFrames / this._fpsAccum);
        this._fpsAccum = 0;
        this._fpsFrames = 0;
      }

      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.cycleWeather();
      }

      this._welcomeCalloutTimer -= dt;
      if (this._welcomeCalloutTimer <= 0) {
        this._welcomeCalloutTimer = 52;
        this.voice.speak(
          'Chào mừng anh em đang xem livestream câu cá vạn cân! Comment số 1 để vào sông nhận cần câu, thả tim hoặc follow nhận ngay mồi câu miễn phí nhé!',
          1
        );
      }

      // Camera Focus 5s Zoom (tracks live player position — including out on the Boat in mid-river!)
      if (this.focus.timer > 0 && this.focus.player) {
        this.focus.timer -= dt;
        const fp = this.focus.player;
        const pos = this._getPlayerPos(fp);
        const z = 1.82;
        const halfW = (this.viewW * 0.5) / z;
        const halfH = (this.viewH * 0.5) / z;
        const desiredX = pos.onWater ? pos.x : fp.slot.side === 'left' ? pos.x + 36 : pos.x - 36;
        this.cam.targetX = clamp(desiredX, halfW, this.viewW - halfW);
        this.cam.targetY = clamp(pos.y - 12, halfH, this.world.worldH - halfH);
        this.cam.targetZoom = z;

        if (this.cb.onZoomState) {
          this.cb.onZoomState(
            true,
            this.focus.reason,
            Math.max(1, Math.ceil(this.focus.timer)),
            this.assets.getPlayerAvatarSrc(fp),
            fp
          );
        }

        if (this.focus.timer <= 0) {
          this.clearFocus();
        }
      } else {
        this.cam.targetX = this.viewW * 0.5;
        this.cam.targetZoom = 1.0;

        if (this.cam.autoScroll && !this.cam.dragging) {
          const minY = this.viewH * 0.5;
          const maxOccupiedY = this.world.getMaxOccupiedY();
          const maxScrollY = Math.max(minY, maxOccupiedY - this.viewH * 0.5);
          if (maxScrollY > minY + 30) {
            this.cam.targetY += this.cam.scrollDir * this.cam.scrollSpeed * dt;
            if (this.cam.targetY >= maxScrollY) {
              this.cam.targetY = maxScrollY;
              this.cam.scrollDir = -1;
            } else if (this.cam.targetY <= minY) {
              this.cam.targetY = minY;
              this.cam.scrollDir = 1;
            }
          } else {
            this.cam.targetY = minY;
          }
        }
      }

      const lerpAmt = 1 - Math.exp(-5.8 * dt);
      this.cam.x += (this.cam.targetX - this.cam.x) * lerpAmt;
      this.cam.y += (this.cam.targetY - this.cam.y) * lerpAmt;
      this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * lerpAmt;

      if (this.cam.shakeTime > 0) {
        this.cam.shakeTime = Math.max(0, this.cam.shakeTime - dt);
      }

      // Update all active anglers
      this.players.forEach((p) => {
        if (p.joinPop > 0) p.joinPop = Math.max(0, p.joinPop - dt * 2.5);
        if (p.bubbleTimer > 0) p.bubbleTimer = Math.max(0, p.bubbleTimer - dt);
        if (p.waiterTimer > 0) p.waiterTimer = Math.max(0, p.waiterTimer - dt);
        if (p.speedBoostTimer > 0) p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
        if (p.splashTimer > 0) p.splashTimer = Math.max(0, p.splashTimer - dt);
        if (p.likeBaitCooldown > 0) p.likeBaitCooldown = Math.max(0, p.likeBaitCooldown - dt);

        // Smoothly glide angler onto Boat / Submarine in middle of the winding river!
        const wantsWater = p.props.has('boat') || p.props.has('submarine');
        const targetBoat = wantsWater ? 1.0 : 0.0;
        if (Math.abs(targetBoat - p.boatLerp) > 0.002) {
          p.boatLerp += (targetBoat - p.boatLerp) * Math.min(1, dt * 3.2);
        } else {
          p.boatLerp = targetBoat;
        }

        if (p.state === 'WAITING_BAIT') {
          if (p.bait > 0) {
            p.state = 'CASTING';
            p.stateTimer = 0.6;
            p.stateDuration = 0.6;
          }
          return;
        }

        const speedMult =
          (p.speedBoostTimer > 0 ? 1.38 : 1.0) *
          (p.waiterTimer > 0 ? 1.25 : 1.0) *
          this.weather.biteSpeedMult;

        p.stateTimer -= dt * (p.state === 'FISHING' ? speedMult : 1.0);

        if (p.stateTimer <= 0) {
          if (p.state === 'CASTING') {
            p.state = 'FISHING';
            p.stateDuration = randRange(5.8, 11.2);
            p.stateTimer = p.stateDuration;
            if (this._isPlayerNearCamera(p)) {
              this.sound.playCast();
            }
          } else if (p.state === 'FISHING') {
            p.state = 'BITING';
            p.stateDuration = 1.65;
            p.stateTimer = p.stateDuration;
            if (this._isPlayerNearCamera(p)) {
              this.sound.playBite();
            }
          } else if (p.state === 'BITING') {
            p.state = 'REELING';
            p.stateDuration = 0.85;
            p.stateTimer = p.stateDuration;
            if (this._isPlayerNearCamera(p)) {
              this.sound.playReel();
            }
          } else if (p.state === 'REELING') {
            this.completeCatch(p, null);
          } else if (p.state === 'CELEBRATING') {
            p.caughtFish = null;
            if (p.bait > 0) {
              p.state = 'CASTING';
              p.stateDuration = 0.6;
              p.stateTimer = 0.6;
            } else {
              p.state = 'WAITING_BAIT';
              p.stateTimer = 0;
            }
          }
        }
      });

      // Update ambient weather & glints
      if (this.weather.id === 'rain') {
        for (let i = 0; i < this.rainDrops.length; i++) {
          const d = this.rainDrops[i];
          d.y += d.speed * dt;
          d.x -= d.speed * 0.22 * dt;
          if (d.y > this.viewH + 30 || d.x < -30) {
            d.y = -randRange(10, 60);
            d.x = randRange(0, this.viewW + 140);
          }
        }
        for (let i = 0; i < this.rainRings.length; i++) {
          const r = this.rainRings[i];
          r.t += dt / r.dur;
          if (r.t >= 1) {
            r.t = 0;
            r.fracX = randRange(0.12, 0.88);
            r.y = Math.random() * this.viewH;
          }
        }
      }

      for (let i = 0; i < this.waterGlints.length; i++) {
        const g = this.waterGlints[i];
        g.y += g.speed * dt;
        if (g.y > this.viewH + 40) {
          g.y = -40;
          g.fracX = randRange(0.15, 0.85);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        if (pt.vx) pt.x += pt.vx * dt;
        if (pt.vy) pt.y += pt.vy * dt;
      }

      if (this.cb.onCameraUpdate) {
        const minY = this.viewH * 0.5;
        const maxY = Math.max(minY + 1, this.world.worldH - this.viewH * 0.5);
        const ratio = clamp((this.cam.y - minY) / (maxY - minY), 0, 1);
        const occRatio = clamp(this.world.getMaxOccupiedY() / this.world.worldH, 0.03, 1);
        const topSlot = Math.max(1, Math.floor((this.cam.y - this.viewH * 0.5) / (this.world.tileH / 28)) + 1);
        this.cb.onCameraUpdate(ratio, occRatio, topSlot);
      }
    }

    _isPlayerNearCamera(p) {
      return Math.abs(p.slot.y - this.cam.y) < this.viewH * 0.6;
    }

    // =========================================================
    // RENDER PIPELINE (60 FPS)
    // =========================================================
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      ctx.fillStyle = '#0d4044';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      let sx = 0;
      let sy = 0;
      if (this.cam.shakeTime > 0) {
        const decay = this.cam.shakeTime * 2;
        sx = (Math.random() - 0.5) * this.cam.shakeMag * Math.min(1, decay);
        sy = (Math.random() - 0.5) * this.cam.shakeMag * Math.min(1, decay);
      }

      ctx.save();
      ctx.translate(this.viewW * 0.5 + sx, this.viewH * 0.5 + sy);
      ctx.scale(this.cam.zoom, this.cam.zoom);
      ctx.translate(-this.cam.x, -this.cam.y);

      const visHalfH = (this.viewH * 0.5) / this.cam.zoom + 160;
      const visTop = Math.max(0, this.cam.y - visHalfH);
      const visBot = Math.min(this.world.worldH, this.cam.y + visHalfH);

      // LAYER 1: Seamless Winding S-Curve River Map Tiles
      this._renderMapTiles(ctx, visTop, visBot);

      // LAYER 2: Drifting Water Shimmers & Raindrop Surface Ripples following winding curves
      this._renderWaterSurfaceFX(ctx, visTop, visBot);

      // LAYER 2.5: In-World Wooden Gift Signboards planted in grassy meadows along the winding river
      if (this.storage.settings.showMapSignboards !== false) {
        this._renderMapSignboards(ctx, visTop, visBot);
      }

      // Frustum-culled visible players sorted by depth Y
      const visiblePlayers = [];
      for (let i = 0; i < this.world.slots.length; i++) {
        const s = this.world.slots[i];
        if (s.player && s.y >= visTop - 100 && s.y <= visBot + 100) {
          visiblePlayers.push(s.player);
        }
      }
      visiblePlayers.sort((a, b) => a.slot.y - b.slot.y);

      // LAYER 3: Land Props Behind Bank Anglers (Tents, Tractors, Ferrari, Lamborghini)
      for (let i = 0; i < visiblePlayers.length; i++) {
        this._renderLandProps(ctx, visiblePlayers[i]);
      }

      // LAYER 4: Fishing Floats, Ripples, Lines
      for (let i = 0; i < visiblePlayers.length; i++) {
        this._renderFishingLineAndFloat(ctx, visiblePlayers[i]);
      }

      // LAYER 5: Anglers (on Riverbank OR Seated inside Wooden Boat / Submarine in Mid-River!)
      for (let i = 0; i < visiblePlayers.length; i++) {
        this._renderAngler(ctx, visiblePlayers[i]);
      }

      // LAYER 6: World Particles (Splashes, Floating Hearts, +XP Popups)
      this._renderParticles(ctx);

      // LAYER 7: Nameplates, TikTok Avatars, Chat Bubbles, Focus Arrow & Crown
      for (let i = 0; i < visiblePlayers.length; i++) {
        this._renderAnglerOverlayUI(ctx, visiblePlayers[i]);
      }

      ctx.restore();

      // LAYER 8: Screen-Space Weather Atmosphere
      this._renderWeatherOverlay(ctx);

      ctx.restore();
    }

    _renderMapSignboards(ctx, visTop, visBot) {
      const gbList = this.assets.manifest.giftBoards;
      if (!gbList || !gbList.length) return;
      const boards = this.world.signboards || [];

      for (let i = 0; i < boards.length; i++) {
        const b = boards[i];
        const gb = gbList[(b.boardIdx || 0) % gbList.length];
        const img = this.assets.get(gb.path);
        if (!img) continue;
        const aspect = img.naturalHeight / img.naturalWidth;
        const bw = b.w;
        const bh = bw * aspect;
        if (b.y + bh * 0.65 < visTop - 40 || b.y - bh * 0.65 > visBot + 40) continue;

        const postH = 22;
        const framePad = 5;
        const fw = bw + framePad * 2;
        const fh = bh + framePad * 2;

        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.tilt) ctx.rotate(b.tilt);

        // Soft contact shadow planted on the grass under the signboard
        ctx.fillStyle = 'rgba(8, 22, 14, 0.42)';
        ctx.beginPath();
        ctx.ellipse(3, fh * 0.5 + postH - 1, fw * 0.46, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Two sturdy wooden support posts planted into the meadow
        const postOffsetX = fw * 0.30;
        const postW = 9;
        [-postOffsetX, postOffsetX].forEach((px) => {
          ctx.fillStyle = '#4e2e16';
          ctx.fillRect(px - postW * 0.5, fh * 0.5 - 3, postW, postH);
          ctx.fillStyle = '#6e4321';
          ctx.fillRect(px - postW * 0.5 + 1.5, fh * 0.5 - 3, 3, postH - 1);
          ctx.strokeStyle = '#2a1609';
          ctx.lineWidth = 1;
          ctx.strokeRect(px - postW * 0.5, fh * 0.5 - 3, postW, postH);
        });

        // Wooden roof trim & outer plank frame
        this._roundRect(ctx, -fw * 0.5, -fh * 0.5, fw, fh, 9);
        ctx.fillStyle = '#4a2a14';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#2c1709';
        ctx.stroke();

        // Inner warm bevel border
        this._roundRect(ctx, -fw * 0.5 + 2, -fh * 0.5 + 2, fw - 4, fh - 4, 7);
        ctx.strokeStyle = '#8b5a2b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Draw crisp user Gift Signboard image inside wooden frame (rounded clip)
        ctx.save();
        this._roundRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 5);
        ctx.clip();
        ctx.drawImage(img, -bw * 0.5, -bh * 0.5, bw, bh);
        // Subtle natural daylight vignette so board blends organically with painted meadow
        ctx.fillStyle = 'rgba(20, 14, 8, 0.06)';
        ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.restore();

        // Four subtle brass corner bolts on wood frame
        ctx.fillStyle = '#d9b36c';
        [
          [-fw * 0.5 + 4, -fh * 0.5 + 4],
          [fw * 0.5 - 4, -fh * 0.5 + 4],
          [-fw * 0.5 + 4, fh * 0.5 - 4],
          [fw * 0.5 - 4, fh * 0.5 - 4]
        ].forEach(([nx, ny]) => {
          ctx.beginPath();
          ctx.arc(nx, ny, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });

        // Tiny hand-drawn grass blades around post bases so it looks physically rooted in grass
        ctx.strokeStyle = '#2d6a2e';
        ctx.lineWidth = 1.6;
        [-postOffsetX, postOffsetX].forEach((px) => {
          const gy = fh * 0.5 + postH - 1;
          ctx.beginPath();
          ctx.moveTo(px - 6, gy);
          ctx.lineTo(px - 9, gy - 6);
          ctx.moveTo(px - 1, gy + 1);
          ctx.lineTo(px - 2, gy - 7);
          ctx.moveTo(px + 5, gy);
          ctx.lineTo(px + 8, gy - 6);
          ctx.stroke();
        });

        ctx.restore();
      }
    }

    _renderMapTiles(ctx, visTop, visBot) {
      const firstTile = Math.max(0, Math.floor(visTop / this.world.tileH));
      const lastTile = Math.min(this.world.numTiles - 1, Math.floor(visBot / this.world.tileH));
      for (let idx = firstTile; idx <= lastTile; idx++) {
        const tileMeta = this.world.tileSequence[idx];
        const img = this.assets.get(tileMeta.path);
        const ty = idx * this.world.tileH;
        if (img) {
          ctx.drawImage(img, 0, ty, this.viewW, this.world.tileH + 1);
        }
      }
    }

    _renderWaterSurfaceFX(ctx, visTop, visBot) {
      const fx = this.assets.manifest.effects;
      for (let i = 0; i < this.waterGlints.length; i++) {
        const g = this.waterGlints[i];
        const wy = Math.floor(visTop / this.viewH) * this.viewH + g.y;
        const drawY = wy < visTop - 40 ? wy + this.viewH : wy;
        if (drawY < visTop - 40 || drawY > visBot + 40) continue;
        const banks = this.world.sampleBanksAt(drawY);
        const gx = banks.leftWaterX + (banks.rightWaterX - banks.leftWaterX) * g.fracX;
        const fxMeta = fx[g.kind];
        if (fxMeta) {
          this.assets.drawFit(ctx, fxMeta.path, gx, drawY, 80 * g.scale, 26 * g.scale, {
            alpha: g.alpha * (0.75 + 0.25 * Math.sin(this.time * 2 + i))
          });
        }
      }

      if (this.weather.id === 'rain') {
        ctx.save();
        for (let i = 0; i < this.rainRings.length; i++) {
          const r = this.rainRings[i];
          const wy = Math.floor(visTop / this.viewH) * this.viewH + r.y;
          const drawY = wy < visTop ? wy + this.viewH : wy;
          const banks = this.world.sampleBanksAt(drawY);
          const rx = banks.leftWaterX + (banks.rightWaterX - banks.leftWaterX) * r.fracX;
          const rad = 3 + r.t * 15;
          ctx.strokeStyle = `rgba(195, 245, 240, ${(1 - r.t) * 0.35})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(rx, drawY, rad, rad * 0.44, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _renderLandProps(ctx, p) {
      const s = p.slot;
      const g = this.assets.manifest.gear;
      const px = s.propLandX;
      const py = s.propLandY;

      if (p.props.has('tent') && g.tent) {
        this.assets.drawFit(ctx, g.tent.path, px, py - 8, 64, 46, { anchorY: 0.85 });
      }

      let vehicleKey = null;
      if (p.props.has('lamborghini')) vehicleKey = 'lamborghini';
      else if (p.props.has('ferrari')) vehicleKey = 'ferrari';
      else if (p.props.has('tractor')) vehicleKey = 'tractor_wood';

      if (vehicleKey && g[vehicleKey]) {
        const vy = p.props.has('tent') ? py + 16 : py + 2;
        this.assets.drawFit(ctx, g[vehicleKey].path, px + (s.side === 'left' ? -4 : 4), vy, 80, 40, {
          flipX: s.side === 'left',
          anchorY: 0.85
        });
      }
    }

    _drawWaterRipple(ctx, x, y, maxR, alpha) {
      const t = (this.time * 0.85 + (x + y) * 0.01) % 1;
      const r1 = 5 + t * maxR;
      const r2 = 5 + ((t + 0.5) % 1) * maxR;
      ctx.save();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(210, 250, 248, ${(1 - t) * alpha})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r1, r1 * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      const t2 = (t + 0.5) % 1;
      ctx.strokeStyle = `rgba(210, 250, 248, ${(1 - t2) * alpha})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r2, r2 * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _getRodTip(p) {
      const s = p.slot;
      const pos = this._getPlayerPos(p);
      const dir = s.side === 'left' ? 1 : -1;
      const idleBob = Math.sin(this.time * 3 + p.bobPhase) * 1.2;
      const seatedLift = pos.onWater ? (pos.vehicleKey === 'submarine' ? 12 : 4) : 0;
      const handX = pos.x + dir * 8;
      const handY = pos.y - 23 - seatedLift + idleBob;
      const isBending = p.state === 'BITING' || p.state === 'REELING';
      const baseRot = p.state === 'WAITING_BAIT' ? -0.58 : p.state === 'CASTING' ? -0.35 : isBending ? -0.10 : -0.22;
      const bendShake = isBending ? Math.sin(this.time * 28 + p.bobPhase) * 0.08 : 0;
      const angle = baseRot + bendShake;
      const len = 54;
      const tipX = handX + dir * Math.cos(angle) * len;
      const tipY = handY + Math.sin(angle) * len;
      return { handX, handY, tipX, tipY, angle };
    }

    _renderFishingLineAndFloat(ctx, p) {
      if (p.state === 'WAITING_BAIT') return;
      const pos = this._getPlayerPos(p);
      const g = this.assets.manifest.gear;
      const fx = this.assets.manifest.effects;
      const rod = this._getRodTip(p);

      let flX = pos.floatX;
      let flY = pos.floatY;

      if (p.state === 'CASTING') {
        const prog = clamp(1 - p.stateTimer / Math.max(0.05, p.stateDuration), 0, 1);
        flX = rod.tipX + (pos.floatX - rod.tipX) * prog;
        flY = rod.tipY + (pos.floatY - rod.tipY) * prog - Math.sin(prog * Math.PI) * 38;
      } else if (p.state === 'FISHING') {
        flY += Math.sin(this.time * 3.2 + p.bobPhase) * 2.2;
      } else if (p.state === 'BITING') {
        flX += Math.sin(this.time * 34) * 3.5;
        flY += Math.cos(this.time * 28) * 3.2 + 3;
      } else if (p.state === 'REELING') {
        const prog = clamp(1 - p.stateTimer / Math.max(0.05, p.stateDuration), 0, 1);
        flX = pos.floatX + (rod.tipX - pos.floatX) * prog * 0.65;
        flY = pos.floatY + (rod.tipY - pos.floatY) * prog * 0.55;
      } else if (p.state === 'CELEBRATING') {
        return;
      }

      if (p.state === 'FISHING' || p.state === 'BITING') {
        this._drawWaterRipple(ctx, flX, flY + 2, p.state === 'BITING' ? 24 : 15, p.state === 'BITING' ? 0.8 : 0.55);
        if (p.state === 'BITING' && fx.ripple_ring) {
          const pulse = 0.8 + 0.35 * Math.sin(this.time * 18);
          this.assets.drawFit(ctx, fx.ripple_ring.path, flX, flY + 2, 42 * pulse, 24 * pulse, { alpha: 0.78 });
        }
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rod.tipX, rod.tipY);
      const midX = (rod.tipX + flX) * 0.5;
      const sag = p.state === 'BITING' || p.state === 'REELING' ? 2 : 10;
      const midY = (rod.tipY + flY) * 0.5 + sag;
      ctx.quadraticCurveTo(midX, midY, flX, flY - 5);
      ctx.strokeStyle = p.state === 'BITING' || p.state === 'REELING' ? 'rgba(255, 245, 200, 0.92)' : 'rgba(235, 248, 255, 0.62)';
      ctx.lineWidth = p.state === 'BITING' || p.state === 'REELING' ? 1.35 : 0.95;
      ctx.stroke();
      ctx.restore();

      const floatMeta = g[p.floatKey] || g.float_1;
      if (floatMeta) {
        const tilt = p.state === 'BITING' ? Math.sin(this.time * 30) * 0.45 : Math.sin(this.time * 2.5 + p.bobPhase) * 0.08;
        this.assets.drawFit(ctx, floatMeta.path, flX, flY - 4, 16, 22, { rotation: tilt });
      }

      if (p.state === 'BITING') {
        const pop = 1 + 0.14 * Math.sin(this.time * 24);
        ctx.save();
        ctx.translate(flX, flY - 26);
        ctx.scale(pop, pop);
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(28, 24, 18, 0.88)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#f5c258';
        ctx.stroke();
        ctx.fillStyle = '#ffe58f';
        ctx.font = '900 14px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 1);
        ctx.restore();
      }
    }

    _renderAngler(ctx, p) {
      const s = p.slot;
      const pos = this._getPlayerPos(p);
      const g = this.assets.manifest.gear;
      const dir = s.side === 'left' ? 1 : -1;
      const isFocused = this.focus.player === p && this.focus.timer > 0;

      // 1. Golden Concentric Highlight Ring under focused/spotlighted player
      if (isFocused) {
        const pulse = 0.88 + 0.14 * Math.sin(this.time * 6);
        const ringY = pos.onWater ? pos.y + 8 : pos.y - 2;
        ctx.save();
        const grad = ctx.createRadialGradient(pos.x, ringY, 4, pos.x, ringY, 46 * pulse);
        grad.addColorStop(0, 'rgba(255, 228, 102, 0.55)');
        grad.addColorStop(0.65, 'rgba(255, 200, 60, 0.25)');
        grad.addColorStop(1, 'rgba(255, 200, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(pos.x, ringY, 46 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffe477';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(pos.x, ringY, 32 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 238, 150, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(pos.x, ringY, 42 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Water Boat / Submarine Hull UNDER seated angler when out in middle of river!
      if (pos.onWater && pos.vehicleKey && g[pos.vehicleKey]) {
        this._drawWaterRipple(ctx, pos.x, pos.y + 10, 38, 0.48);
        if (pos.vehicleKey === 'submarine') {
          this.assets.drawFit(ctx, g.submarine.path, pos.x, pos.y + 4, 96, 52, {
            flipX: s.side === 'right'
          });
        } else {
          // Wooden boat hull right under the angler so they sit INSIDE the boat in mid-river!
          this.assets.drawFit(ctx, g.boat.path, pos.x, pos.y + 5, 86, 46, {
            flipX: s.side === 'right'
          });
        }
      } else {
        // Bank ground contact shadow
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y - 1, 16, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Temporary Waiter from nhan.vien.ph.c.v.rar
      if (p.waiterTimer > 0 && this.assets.manifest.waiter) {
        const fade = Math.min(1, p.waiterTimer / 0.8, (9.0 - p.waiterTimer) / 0.6);
        const wMeta = this.assets.manifest.waiter;
        const wx = pos.onWater ? pos.x - dir * 32 : s.waiterX;
        const wy = pos.onWater ? pos.y + 2 : s.waiterY;
        ctx.save();
        ctx.globalAlpha = clamp(fade, 0, 1);
        this.assets.drawCharacterWithFace(
          ctx,
          { path: wMeta.path, hasFace: false, isTall: false, faceAnchor: wMeta.faceAnchor },
          p.waiterFace,
          wx,
          wy,
          62,
          s.side === 'left'
        );
        ctx.restore();
      }

      // 4. Bucket & Bait Bag (placed beside feet on bank, or tucked inside boat!)
      const gearY = pos.onWater ? pos.y + 3 : pos.y + 1;
      if (g.bucket) {
        this.assets.drawFit(ctx, g.bucket.path, pos.x - dir * (pos.onWater ? 18 : 16), gearY, 18, 20, { anchorY: 1 });
      }
      if (p.bait > 0 && g[p.baitBagKey]) {
        this.assets.drawFit(ctx, g[p.baitBagKey].path, pos.x + dir * (pos.onWater ? 18 : 16), gearY + 2, 19, 24, { anchorY: 1 });
      }

      // 5. Character Body + Meme Face (seated cleanly inside boat hull when on water!)
      const idleBob = Math.sin(this.time * 3 + p.bobPhase) * 1.2;
      const pullTilt =
        p.state === 'REELING'
          ? -dir * 0.14
          : p.state === 'BITING'
          ? Math.sin(this.time * 24) * 0.06
          : 0;
      const activeFace =
        p.state === 'BITING' || p.state === 'REELING' || p.state === 'CELEBRATING'
          ? p.excitedFaceMeta
          : p.faceMeta;
      const popScale = p.joinPop > 0 ? 1 + Math.sin(p.joinPop * Math.PI) * 0.18 : 1;

      const charFootY = pos.onWater
        ? pos.vehicleKey === 'submarine'
          ? pos.y - 11
          : pos.y + 2
        : pos.y + idleBob;

      ctx.save();
      if (pos.onWater && pos.vehicleKey === 'boat') {
        // Soft clip below boat rim so legs tuck naturally INSIDE the wooden boat!
        ctx.beginPath();
        ctx.rect(pos.x - 55, pos.y - 120, 110, 121);
        ctx.clip();
      }
      if (popScale !== 1) {
        ctx.translate(pos.x, charFootY);
        ctx.scale(popScale, popScale);
        ctx.translate(-pos.x, -charFootY);
      }
      this.assets.drawCharacterWithFace(
        ctx,
        p.charMeta,
        activeFace,
        pos.x,
        charFootY,
        pos.onWater ? 60 : 66,
        s.flipX,
        pullTilt
      );
      ctx.restore();

      // 6. Real Fishing Rod from d.dung.rar (exact angle synced with _getRodTip!)
      const rodMeta = g[p.rodKey] || g.rod_basic;
      if (rodMeta) {
        const rod = this._getRodTip(p);
        const rot = s.side === 'left' ? rod.angle : -rod.angle;
        this.assets.drawFit(ctx, rodMeta.path, rod.handX, rod.handY, 64, 24, {
          flipX: s.side === 'right',
          anchorX: 0.14,
          anchorY: 0.52,
          rotation: rot
        });
      }

      // 7. Active Animated Buff Aura Sprite Sheet (buff.nhan.v.t.rar!)
      if (p.activeBuff && p.activeBuff.meta) {
        const auraSize = p.activeBuff.tier === 'special' ? 116 : 96;
        this.assets.drawBuffFrame(ctx, p.activeBuff.meta, pos.x, charFootY - 30, auraSize, this.time, 0.94);
      }

      // 8. Caught Fish Popping Out During Celebration (Real PNG from ca.rar!)
      if (p.state === 'CELEBRATING' && p.caughtFish) {
        const prog = clamp(1 - p.stateTimer / Math.max(0.1, p.stateDuration), 0, 1);
        const rise = Math.sin(Math.min(1, prog * 2.2) * Math.PI * 0.5);
        const fxX = pos.x + dir * 28;
        const fxY = charFootY - 26 - rise * 26 + Math.sin(this.time * 12) * 2.5;
        const fishSz =
          p.caughtFish.tier === 'nightmare'
            ? 84
            : p.caughtFish.tier === 'legendary'
            ? 74
            : p.caughtFish.tier === 'rare'
            ? 58
            : 44;
        this.assets.drawFit(ctx, p.caughtFish.path, fxX, fxY, fishSz, fishSz * 0.72, {
          flipX: s.side === 'right',
          rotation: Math.sin(this.time * 16) * 0.12
        });
      }
    }

    _renderAnglerOverlayUI(ctx, p) {
      const s = p.slot;
      const pos = this._getPlayerPos(p);
      const isFocused = this.focus.player === p && this.focus.timer > 0;
      const isVip = (p.profile.vip || 0) >= 1;
      const headRefY = pos.onWater && pos.vehicleKey === 'submarine' ? pos.y - 12 : pos.y;

      // 1. Focused Player's Bouncing Brown-Gold Arrow + Crown + Circular TikTok Avatar Spotlight!
      if (isFocused) {
        const bounce = Math.sin(this.time * 7) * 5;
        const arrowY = headRefY - 96 + bounce;
        ctx.save();
        ctx.translate(pos.x, arrowY);
        ctx.beginPath();
        ctx.moveTo(-6, -14);
        ctx.lineTo(6, -14);
        ctx.lineTo(6, -2);
        ctx.lineTo(13, -2);
        ctx.lineTo(0, 11);
        ctx.lineTo(-13, -2);
        ctx.lineTo(-6, -2);
        ctx.closePath();
        ctx.fillStyle = '#9c7844';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#3b2912';
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = '18px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', pos.x, headRefY - 70 + bounce * 0.35);
        ctx.restore();
      }

      // 2. Rounded Nameplate `[Avt] [Lv.X] [Tên]` beside angler (or neatly below boat when mid-river!)
      const lvLabel = isVip ? `💎V${p.profile.vip} Lv.${p.profile.level}` : `Lv.${p.profile.level}`;
      const shortName = p.name.length > 11 ? p.name.slice(0, 10) + '…' : p.name;
      const baitBadge = p.bait > 0 ? ` 🪱${p.bait}` : '';

      ctx.save();
      ctx.font = '700 9px "Segoe UI", sans-serif';
      const lvW = ctx.measureText(lvLabel).width;
      const nameW = ctx.measureText(shortName + baitBadge).width;
      // Always display circular TikTok avatar inside nameplate when zoomed OR when real TikTok avatar URL exists!
      const showAv = isFocused || !!(p.profile && p.profile.avatarUrl);
      const avSize = isFocused ? 20 : 14;
      const padX = 5.5;
      const pillW = padX * 2 + (showAv ? avSize + 4 : 0) + lvW + 4.5 + nameW;
      const pillH = isFocused ? 24 : 16;

      let rx;
      let tagY;
      if (pos.onWater) {
        rx = clamp(pos.x - pillW * 0.5, 6, this.viewW - pillW - 28);
        tagY = pos.y + 24;
      } else {
        if (s.side === 'left') {
          rx = clamp(pos.x - 18 - pillW, 4, this.viewW - pillW - 4);
        } else {
          rx = clamp(pos.x + 18, 4, this.viewW - pillW - 28);
        }
        tagY = pos.y - 26;
      }
      const ry = tagY - pillH * 0.5;

      this._roundRect(ctx, rx, ry, pillW, pillH, pillH * 0.5);
      ctx.fillStyle = isFocused
        ? 'rgba(34, 26, 8, 0.92)'
        : isVip
        ? 'rgba(14, 30, 34, 0.84)'
        : 'rgba(12, 18, 22, 0.78)';
      ctx.fill();
      ctx.lineWidth = isFocused || isVip ? 1.3 : 0.85;
      ctx.strokeStyle = isFocused
        ? '#ffe174'
        : isVip
        ? 'rgba(103, 232, 249, 0.72)'
        : 'rgba(255, 255, 255, 0.25)';
      ctx.stroke();

      let curX = rx + padX;
      if (showAv) {
        this.assets.drawPlayerAvatarCircle(
          ctx,
          p,
          curX + avSize * 0.5,
          tagY,
          avSize * 0.5,
          isFocused ? '#ffe174' : 'rgba(255,255,255,0.6)'
        );
        curX += avSize + 4;
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isVip ? '#7dd3fc' : '#a7f3d0';
      ctx.fillText(lvLabel, curX, tagY + 0.5);
      curX += lvW + 4.5;

      ctx.fillStyle = isFocused ? '#fff5c2' : '#ffffff';
      ctx.fillText(shortName, curX, tagY + 0.5);

      if (baitBadge) {
        const pureNameW = ctx.measureText(shortName).width;
        ctx.fillStyle = '#fcd34d';
        ctx.fillText(baitBadge, curX + pureNameW, tagY + 0.5);
      }

      if (p.state === 'WAITING_BAIT') {
        ctx.font = '700 8px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
        ctx.fillText('Chờ mua mồi', rx + pillW * 0.5, ry + pillH + 7);
      }

      ctx.restore();

      // 3. Chat Speech Bubble cleanly above head
      if (p.bubbleTimer > 0 && p.bubbleText) {
        const alpha = clamp(Math.min(1, p.bubbleTimer * 2), 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '600 10px "Segoe UI", sans-serif';
        const tw = Math.min(165, ctx.measureText(p.bubbleText).width + 14);
        const bh = 21;
        const bx = clamp(pos.x, tw * 0.5 + 6, this.viewW - tw * 0.5 - 6);
        const by = headRefY - (isFocused ? 116 : 74);

        this._roundRect(ctx, bx - tw * 0.5, by - bh * 0.5, tw, bh, 8);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.bubbleText, bx, by + 0.5, tw - 10);
        ctx.restore();
      }
    }

    _renderParticles(ctx) {
      const fx = this.assets.manifest.effects;
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        const prog = pt.life / pt.maxLife;
        const alpha = 1 - prog;

        if (pt.type === 'splash') {
          const fxMeta = fx[pt.fxKey] || fx.splash_big;
          if (fxMeta) {
            const sc = 0.55 + Math.sin(prog * Math.PI) * 0.65;
            this.assets.drawFit(ctx, fxMeta.path, pt.x, pt.y - prog * 14, pt.size * sc, pt.size * sc, {
              alpha: clamp(alpha * 1.25, 0, 1)
            });
          }
        } else if (pt.type === 'heart') {
          ctx.save();
          ctx.globalAlpha = clamp(alpha * 1.3, 0, 1);
          ctx.font = `${Math.round(pt.size)}px "Segoe UI Emoji", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('❤️', pt.x, pt.y);
          ctx.restore();
        } else if (pt.type === 'text') {
          ctx.save();
          ctx.globalAlpha = clamp(alpha * 1.4, 0, 1);
          ctx.font = '900 12.5px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
          ctx.strokeText(pt.text, pt.x, pt.y);
          ctx.fillStyle = pt.color;
          ctx.fillText(pt.text, pt.x, pt.y);
          ctx.restore();
        }
      }
    }

    _renderWeatherOverlay(ctx) {
      if (this.weather.id === 'rain') {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 28, 38, 0.14)';
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        ctx.strokeStyle = 'rgba(218, 240, 248, 0.42)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        for (let i = 0; i < this.rainDrops.length; i++) {
          const d = this.rainDrops[i];
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
        }
        ctx.stroke();
        ctx.restore();
      } else if (this.weather.id === 'golden') {
        ctx.save();
        const grad = ctx.createLinearGradient(0, 0, this.viewW, this.viewH);
        grad.addColorStop(0, 'rgba(255, 200, 75, 0.20)');
        grad.addColorStop(0.5, 'rgba(255, 165, 50, 0.08)');
        grad.addColorStop(1, 'rgba(255, 215, 90, 0.16)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.viewW, this.viewH);

        for (let i = 0; i < 16; i++) {
          const sx = (i * 89 + this.time * 12) % this.viewW;
          const sy = (i * 137 + Math.sin(this.time + i) * 28) % this.viewH;
          const a = 0.25 + 0.35 * Math.abs(Math.sin(this.time * 2.2 + i));
          ctx.fillStyle = `rgba(255, 238, 150, ${a})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    _emitWeatherUI() {
      if (this.cb.onWeatherChange) this.cb.onWeatherChange(this.weather);
    }

    _emitStatsUI() {
      if (this.cb.onStatsUpdate) {
        this.cb.onStatsUpdate({
          players: this.players.size,
          maxSlots: this.world.slots.length,
          fps: this.fps
        });
      }
    }

    _emitFeed(type, user, text) {
      if (this.cb.onFeedEvent) this.cb.onFeedEvent({ type, user, text });
    }
  }

  global.FishingGameEngine = FishingGameEngine;
  global.WEATHERS = WEATHERS;
  global.formatKg = formatKg;
})(window);
