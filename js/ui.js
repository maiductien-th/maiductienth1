// =========================================================
// HUD, OVERLAYS (WITH TIKTOK AVATARS), BXH & ADMIN DRAWER UI
// =========================================================
(function (global) {
  'use strict';

  class GameUI {
    constructor(game, storage, sound, voice, tikfinity, bot) {
      this.game = game;
      this.storage = storage;
      this.sound = sound;
      this.voice = voice;
      this.tikfinity = tikfinity;
      this.bot = bot;

      this.bxhTab = 'weight';
      this._rareTimer = null;
      this._epicTimer = null;
      this._giftTimer = null;

      this._cacheElements();
      this._bindHUD();
      this._bindAdmin();
      this._bindRiverScrollbar();
      this._bindKeyboard();
      this._renderGiftGuide();
      this._renderGiftMappingEditor();
      this._syncSettingControls();
    }

    _cacheElements() {
      const $ = (id) => document.getElementById(id);
      this.el = {
        statPlayers: $('stat-players'),
        statWeatherIco: $('stat-weather-ico'),
        statWeatherName: $('stat-weather-name'),
        wsDot: $('ws-dot'),
        wsLabel: $('ws-label'),
        admWsStatus: $('adm-ws-status'),

        recordCard: $('record-card'),
        recordFishImg: $('record-fish-img'),
        recordFishName: $('record-fish-name'),
        recordCatcherAvt: $('record-catcher-avt'),
        recordCatcher: $('record-catcher'),
        recordWeightBox: $('record-weight-box'),

        giftBanner: $('gift-banner'),
        giftBannerImg: $('gift-banner-img'),
        giftBannerTitle: $('gift-banner-title'),
        giftBannerSub: $('gift-banner-sub'),

        zoomChip: $('zoom-chip'),
        zoomChipAvt: $('zoom-chip-avt'),
        zoomChipText: $('zoom-chip-text'),

        rareToast: $('rare-toast'),
        rareToastImg: $('rare-toast-img'),
        rareToastFish: $('rare-toast-fish'),
        rareToastAvt: $('rare-toast-avt'),
        rareToastCatcher: $('rare-toast-catcher'),
        rareToastKg: $('rare-toast-kg'),
        rareToastXp: $('rare-toast-xp'),

        epicShowcase: $('epic-showcase'),
        epicTierBadge: $('epic-tier-badge'),
        epicFishImg: $('epic-fish-img'),
        epicFishName: $('epic-fish-name'),
        epicWeightPill: $('epic-weight-pill'),
        epicCatcherAvt: $('epic-catcher-avt'),
        epicCatcherLine: $('epic-catcher-line'),

        liveFeed: $('live-feed'),
        weatherBanner: $('weather-banner'),
        weatherBannerText: $('weather-banner-text'),
        audioUnlockBtn: $('audio-unlock-btn'),

        riverTrack: $('river-track'),
        riverOccupiedBar: $('river-occupied-bar'),
        riverThumb: $('river-thumb'),
        riverZoneLabel: $('river-zone-label'),

        modalBxh: $('modal-bxh'),
        bxhList: $('bxh-list'),
        modalGifts: $('modal-gifts'),
        giftGuideList: $('gift-guide-list'),

        adminPanel: $('admin-panel'),
        btnToggleSound: $('btn-toggle-sound'),
        btnToggleVoice: $('btn-toggle-voice'),

        chkBot: $('chk-bot'),
        chkSound: $('chk-sound'),
        chkVoice: $('chk-voice'),
        chkFeed: $('chk-feed'),
        chkSignboards: $('chk-signboards'),
        chkAutoScroll: $('chk-autoscroll'),
        rngScrollSpeed: $('rng-scroll-speed'),
        inpWsUrl: $('inp-ws-url'),
        btnWsConnect: $('btn-ws-connect'),
        giftMapEditor: $('gift-map-editor'),
        admStatsSummary: $('adm-stats-summary')
      };
    }

    _bindHUD() {
      const unlockAudio = () => {
        const ok = this.sound.unlock();
        if (ok) this.el.audioUnlockBtn.classList.add('hidden');
      };
      window.addEventListener('pointerdown', unlockAudio, { once: true });
      this.el.audioUnlockBtn.addEventListener('click', () => {
        this.sound.unlock();
        this.el.audioUnlockBtn.classList.add('hidden');
        this.voice.speak('Âm thanh và giọng đọc AI đã sẵn sàng! Comment số 1 để vào câu cá vạn cân!', 2);
      });
      setTimeout(() => {
        if (!this.sound.unlocked && this.sound.enabled) {
          this.el.audioUnlockBtn.classList.remove('hidden');
        }
      }, 900);

      document.getElementById('btn-open-bxh').addEventListener('click', () => this.openBXH());
      document.getElementById('btn-open-gifts').addEventListener('click', () => {
        this.el.modalGifts.classList.remove('hidden');
      });
      document.getElementById('btn-toggle-admin').addEventListener('click', () => this.toggleAdmin());
      document.getElementById('btn-close-admin').addEventListener('click', () => this.toggleAdmin(false));

      this.el.btnToggleSound.addEventListener('click', () => this.setSound(!this.sound.enabled));
      this.el.btnToggleVoice.addEventListener('click', () => this.setVoice(!this.voice.enabled));

      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = document.getElementById(btn.dataset.close);
          if (target) target.classList.add('hidden');
        });
      });

      document.querySelectorAll('.bxh-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.bxh-tab').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.bxhTab = btn.dataset.tab;
          this._renderBXH();
        });
      });
    }

    _bindAdmin() {
      document.querySelectorAll('.admin-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.admin-tab').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const tab = btn.dataset.atab;
          ['quick', 'tikfinity', 'settings'].forEach((t) => {
            document.getElementById('atab-' + t).classList.toggle('hidden', t !== tab);
          });
          if (tab === 'settings') this._updateAdminStats();
        });
      });

      this.el.chkBot.addEventListener('change', (e) => {
        this.storage.settings.botEnabled = e.target.checked;
        this.storage.scheduleSave();
        if (e.target.checked) this.bot.start();
        else this.bot.stop();
      });

      this.el.chkSound.addEventListener('change', (e) => this.setSound(e.target.checked));
      this.el.chkVoice.addEventListener('change', (e) => this.setVoice(e.target.checked));

      this.el.chkFeed.addEventListener('change', (e) => {
        this.storage.settings.showChatFeed = e.target.checked;
        this.storage.scheduleSave();
        this.el.liveFeed.classList.toggle('hidden', !e.target.checked);
      });

      this.el.chkSignboards.addEventListener('change', (e) => {
        this.storage.settings.showMapSignboards = e.target.checked;
        this.storage.scheduleSave();
      });

      this.el.chkAutoScroll.addEventListener('change', (e) => {
        this.storage.settings.cameraAutoScroll = e.target.checked;
        this.storage.scheduleSave();
        this.game.cam.autoScroll = e.target.checked;
      });

      this.el.rngScrollSpeed.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        this.game.cam.scrollSpeed = val;
        this.storage.settings.scrollSpeed = val;
        this.storage.scheduleSave();
      });

      const pickOrCreatePlayer = () => {
        let p = this.game.getRandomPlayer();
        if (!p) {
          p = this.game.addPlayer('test_' + Date.now(), this.bot._nextName(), '');
        }
        return p;
      };

      document.getElementById('act-join').addEventListener('click', () => {
        const name = this.bot._nextName();
        this.game.handleComment('manual_' + Date.now(), name, '1');
      });

      document.getElementById('act-buy-bait').addEventListener('click', () => {
        const p = this.game.getRandomPlayer((x) => x.bait === 0) || pickOrCreatePlayer();
        if (p) this.game.triggerGiftAction(p.key, p.name, 'bait', 'Hoa Hồng');
      });

      document.getElementById('act-comment').addEventListener('click', () => {
        const p = pickOrCreatePlayer();
        const lines = ['Sông uốn lượn quá đẹp!', 'Lên thuyền ra giữa sông coi!', 'Thả tim lấy mồi liền!', 'Đổi skin ngầu quá!'];
        this.game.handleComment(p.key, p.name, lines[Math.floor(Math.random() * lines.length)]);
      });

      document.getElementById('act-like').addEventListener('click', () => {
        const p = this.game.getRandomPlayer((x) => x.bait === 0) || pickOrCreatePlayer();
        this.game.handleLike(p.key, p.name, 10, '', { forceBait: true });
      });

      document.getElementById('act-follow').addEventListener('click', () => {
        const p = this.game.getRandomPlayer((x) => x.bait === 0) || pickOrCreatePlayer();
        this.game.handleFollow(p.key, p.name);
      });

      document.getElementById('act-zoom').addEventListener('click', () => {
        const p = pickOrCreatePlayer();
        this.game.triggerGiftAction(p.key, p.name, 'zoom', 'Kính Râm Spotlight');
      });

      const bindGiftBtn = (btnId, actionId) => {
        const el = document.getElementById(btnId);
        if (!el) return;
        el.addEventListener('click', () => {
          const p = pickOrCreatePlayer();
          this.game.triggerGiftAction(p.key, p.name, actionId, global.GIFT_CATALOG[actionId].shortName);
        });
      };
      bindGiftBtn('act-gift-char', 'change_char');
      bindGiftBtn('act-gift-tent', 'tent');
      bindGiftBtn('act-gift-boat', 'boat');
      bindGiftBtn('act-gift-tractor', 'tractor');
      bindGiftBtn('act-gift-ferrari', 'ferrari');
      bindGiftBtn('act-gift-lambo', 'lamborghini');
      bindGiftBtn('act-gift-sub', 'submarine');
      bindGiftBtn('act-gift-waiter', 'waiter');
      bindGiftBtn('act-gift-buff-common', 'buff_common');
      bindGiftBtn('act-gift-buff-special', 'buff_special');

      document.getElementById('act-gift-random').addEventListener('click', () => {
        const keys = Object.keys(global.GIFT_CATALOG);
        const k = keys[Math.floor(Math.random() * keys.length)];
        const p = pickOrCreatePlayer();
        this.game.triggerGiftAction(p.key, p.name, k, global.GIFT_CATALOG[k].shortName);
      });

      document.getElementById('act-catch-rare').addEventListener('click', () => {
        const p = pickOrCreatePlayer();
        this.game.completeCatch(p, 'rare');
      });

      document.getElementById('act-catch-legendary').addEventListener('click', () => {
        const p = pickOrCreatePlayer();
        this.game.completeCatch(p, 'legendary');
      });

      document.getElementById('act-catch-nightmare').addEventListener('click', () => {
        const p = pickOrCreatePlayer();
        this.game.completeCatch(p, 'nightmare');
      });

      document.getElementById('act-weather').addEventListener('click', () => this.game.cycleWeather());
      document.getElementById('act-bxh').addEventListener('click', () => this.openBXH());

      document.getElementById('act-stress').addEventListener('click', () => {
        for (let i = 0; i < 50; i++) {
          const name = this.bot._nextName();
          this.game.addPlayer('stress_' + Date.now() + '_' + i, name, '', {
            silent: true,
            initialBait: i % 3 === 0 ? 0 : 5
          });
        }
        this.game._emitStatsUI();
        this._updateAdminStats();
      });

      document.getElementById('act-clear').addEventListener('click', () => {
        this.game.clearLake();
        this._updateAdminStats();
      });

      this.el.btnWsConnect.addEventListener('click', () => {
        if (this.tikfinity.status === 'online' || this.tikfinity.status === 'connecting') {
          this.tikfinity.disconnect(true);
        } else {
          this.tikfinity.connect(this.el.inpWsUrl.value);
        }
      });

      document.getElementById('btn-save-gifts').addEventListener('click', () => {
        this.el.giftMapEditor.querySelectorAll('input[data-action]').forEach((inp) => {
          this.storage.settings.giftMappings[inp.dataset.action] = inp.value;
        });
        this.storage.saveNow();
        this._renderGiftGuide();
        this.showGiftBanner({
          title: '💾 Đã lưu cấu hình quà tặng',
          sub: 'TikFinity sẽ áp dụng ngay cho lượt quà tiếp theo!',
          thumb: 'assets/gear/bait_green.png',
          special: false
        });
      });

      document.getElementById('act-cam-top').addEventListener('click', () => {
        this.game.scrollCameraToRatio(0);
      });

      document.getElementById('act-cam-active').addEventListener('click', () => {
        const p = this.game.getRandomPlayer();
        if (p) this.game.scrollCameraToY(p.slot.y);
      });

      document.getElementById('act-reset-bxh').addEventListener('click', () => {
        this.storage.resetProfiles();
        this._renderBXH();
        this._updateAdminStats();
      });
    }

    _bindRiverScrollbar() {
      const track = this.el.riverTrack;
      let dragging = false;
      const move = (clientY) => {
        const rect = track.getBoundingClientRect();
        const r = (clientY - rect.top) / Math.max(1, rect.height);
        this.game.scrollCameraToRatio(r);
      };
      track.addEventListener('pointerdown', (e) => {
        dragging = true;
        track.setPointerCapture(e.pointerId);
        move(e.clientY);
      });
      track.addEventListener('pointermove', (e) => {
        if (dragging) move(e.clientY);
      });
      const end = () => { dragging = false; };
      track.addEventListener('pointerup', end);
      track.addEventListener('pointercancel', end);
    }

    _bindKeyboard() {
      window.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const k = e.key.toLowerCase();
        if (k === 'h') {
          this.toggleAdmin();
        } else if (k === 'm') {
          this.setSound(!this.sound.enabled);
        } else if (k === 'escape') {
          this.el.adminPanel.classList.add('hidden');
          this.el.modalBxh.classList.add('hidden');
          this.el.modalGifts.classList.add('hidden');
        }
      });
    }

    _syncSettingControls() {
      const s = this.storage.settings;
      this.el.chkBot.checked = !!s.botEnabled;
      this.el.chkSound.checked = !!s.soundEnabled;
      this.el.chkVoice.checked = !!s.voiceEnabled;
      this.el.chkFeed.checked = !!s.showChatFeed;
      this.el.chkSignboards.checked = s.showMapSignboards !== false;
      this.el.chkAutoScroll.checked = !!s.cameraAutoScroll;
      this.el.rngScrollSpeed.value = s.scrollSpeed || 26;
      this.el.inpWsUrl.value = s.wsUrl || 'ws://localhost:21213';
      this.el.liveFeed.classList.toggle('hidden', !s.showChatFeed);
      this.setSound(!!s.soundEnabled);
      this.setVoice(!!s.voiceEnabled);
    }

    setSound(enabled) {
      this.sound.setEnabled(enabled);
      this.storage.settings.soundEnabled = enabled;
      this.storage.scheduleSave();
      this.el.chkSound.checked = enabled;
      this.el.btnToggleSound.textContent = enabled ? '🔊' : '🔇';
      this.el.btnToggleSound.classList.toggle('muted', !enabled);
    }

    setVoice(enabled) {
      this.voice.setEnabled(enabled);
      this.storage.settings.voiceEnabled = enabled;
      this.storage.scheduleSave();
      this.el.chkVoice.checked = enabled;
      this.el.btnToggleVoice.classList.toggle('muted', !enabled);
    }

    toggleAdmin(forceState) {
      if (typeof forceState === 'boolean') {
        this.el.adminPanel.classList.toggle('hidden', !forceState);
      } else {
        this.el.adminPanel.classList.toggle('hidden');
      }
      if (!this.el.adminPanel.classList.contains('hidden')) {
        this._updateAdminStats();
      }
    }

    // =========================================================
    // ENGINE CALLBACK HANDLERS (ALL DISPLAY PLAYER TIKTOK AVATAR!)
    // =========================================================
    updateWSStatus(state, message) {
      this.el.wsDot.className = 'ws-dot ' + (state === 'online' ? 'online' : state === 'connecting' ? 'connecting' : '');
      this.el.wsLabel.textContent = state === 'online' ? 'LIVE' : state === 'connecting' ? 'Kết nối...' : 'Offline';
      this.el.admWsStatus.textContent = 'Trạng thái: ' + message;
      this.el.btnWsConnect.textContent = state === 'online' || state === 'connecting' ? 'Ngắt' : 'Kết Nối';
    }

    updateStats(stats) {
      this.el.statPlayers.textContent = stats.players;
    }

    updateWeather(weather) {
      this.el.statWeatherIco.textContent = weather.icon;
      this.el.statWeatherName.textContent = weather.name;
      this.el.weatherBannerText.textContent = weather.banner;
      this.el.weatherBanner.className = 'weather-banner weather-' + weather.id;
    }

    updateRecord(rec) {
      if (!rec || !rec.weight) {
        this.el.recordFishImg.src = 'assets/fish/rare/ca_tieu_con.png';
        this.el.recordFishName.textContent = 'Đang chờ cần thủ...';
        this.el.recordCatcher.textContent = 'Comment "1" để vào câu ngay!';
        this.el.recordCatcherAvt.classList.add('hidden');
        this.el.recordWeightBox.textContent = '0,0 kg';
        return;
      }
      this.el.recordFishImg.src = rec.path;
      this.el.recordFishName.textContent = rec.fishName;
      this.el.recordCatcher.textContent = rec.catcher;
      if (rec.catcherAvatar) {
        this.el.recordCatcherAvt.src = rec.catcherAvatar;
        this.el.recordCatcherAvt.classList.remove('hidden');
      } else {
        this.el.recordCatcherAvt.classList.add('hidden');
      }
      this.el.recordWeightBox.textContent = global.formatKg(rec.weight) + ' kg';
      this.el.recordCard.classList.remove('record-flash');
      void this.el.recordCard.offsetWidth;
      this.el.recordCard.classList.add('record-flash');
    }

    updateZoomChip(active, reason, secs, avatarSrc) {
      if (!active) {
        this.el.zoomChip.classList.add('hidden');
        return;
      }
      if (avatarSrc) {
        this.el.zoomChipAvt.src = avatarSrc;
        this.el.zoomChipAvt.classList.remove('hidden');
      } else {
        this.el.zoomChipAvt.classList.add('hidden');
      }
      this.el.zoomChip.classList.remove('hidden');
      this.el.zoomChipText.textContent = `${reason} · ${secs}s`;
    }

    updateCameraScrollbar(ratio, occRatio, topSlot) {
      const thumbPct = ratio * 84;
      this.el.riverThumb.style.top = thumbPct.toFixed(2) + '%';
      this.el.riverOccupiedBar.style.height = (occRatio * 100).toFixed(1) + '%';
      this.el.riverZoneLabel.textContent = `${topSlot}-${Math.min(1000, topSlot + 27)}`;
    }

    showGiftBanner(data) {
      this.el.giftBannerImg.src = data.thumb || 'assets/gear/bait_green.png';
      this.el.giftBannerTitle.textContent = data.title;
      this.el.giftBannerSub.textContent = data.sub;
      this.el.giftBanner.classList.toggle('tier-special', !!data.special);
      this.el.giftBanner.classList.remove('hidden');
      clearTimeout(this._giftTimer);
      this._giftTimer = setTimeout(() => {
        this.el.giftBanner.classList.add('hidden');
      }, 4200);
    }

    showRareCatch(ev) {
      if (!this.el.epicShowcase.classList.contains('hidden')) return;
      this.el.rareToastImg.src = ev.fish.path;
      this.el.rareToastFish.textContent = ev.fish.name;
      this.el.rareToastCatcher.textContent = ev.player.name;
      const av = ev.catcherAvatar || this.game.assets.getPlayerAvatarSrc(ev.player);
      if (av) {
        this.el.rareToastAvt.src = av;
        this.el.rareToastAvt.classList.remove('hidden');
      } else {
        this.el.rareToastAvt.classList.add('hidden');
      }
      this.el.rareToastKg.textContent = global.formatKg(ev.weight) + ' kg';
      this.el.rareToastXp.textContent = `+${ev.xp} XP`;
      this.el.rareToast.classList.remove('hidden');
      clearTimeout(this._rareTimer);
      this._rareTimer = setTimeout(() => {
        this.el.rareToast.classList.add('hidden');
      }, 3200);
    }

    showEpicCatch(ev) {
      this.el.rareToast.classList.add('hidden');
      const isNM = ev.tier === 'nightmare';
      this.el.epicShowcase.classList.toggle('is-nightmare', isNM);
      this.el.epicTierBadge.textContent = isNM ? '👹 ÁC MỘNG CỦA DÂN CÂU 👹' : '👑 CÁ HUYỀN THOẠI 👑';
      this.el.epicFishImg.src = ev.fish.path;
      this.el.epicFishName.textContent = ev.fish.name;
      this.el.epicWeightPill.textContent = global.formatKg(ev.weight) + ' kg';
      const av = ev.catcherAvatar || this.game.assets.getPlayerAvatarSrc(ev.player);
      if (av) {
        this.el.epicCatcherAvt.src = av;
        this.el.epicCatcherAvt.classList.remove('hidden');
      } else {
        this.el.epicCatcherAvt.classList.add('hidden');
      }
      this.el.epicCatcherLine.innerHTML = `Cần thủ: <strong>${this._escape(ev.player.name)}</strong> · +${ev.xp} XP`;
      this.el.epicShowcase.classList.remove('hidden');
      clearTimeout(this._epicTimer);
      this._epicTimer = setTimeout(() => {
        this.el.epicShowcase.classList.add('hidden');
      }, 4600);
    }

    pushFeed(ev) {
      const row = document.createElement('div');
      row.className = 'feed-item type-' + (ev.type || 'chat');
      row.innerHTML = `<span class="feed-user">${this._escape(ev.user)}</span> <span>${this._escape(ev.text)}</span>`;
      this.el.liveFeed.appendChild(row);
      while (this.el.liveFeed.children.length > 6) {
        this.el.liveFeed.removeChild(this.el.liveFeed.firstChild);
      }
    }

    openBXH() {
      this._renderBXH();
      this.el.modalBxh.classList.remove('hidden');
    }

    _renderBXH() {
      const rows = this.storage.getLeaderboard(this.bxhTab);
      if (!rows.length) {
        this.el.bxhList.innerHTML = '<div style="text-align:center;padding:24px;color:#94a3b8;font-size:12px;">Chưa có dữ liệu câu cá. Hãy thả cần ngay!</div>';
        return;
      }
      this.el.bxhList.innerHTML = rows
        .map((p, i) => {
          const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
          const topCls = i < 3 ? ` top-${i + 1}` : '';
          let valText = '';
          if (this.bxhTab === 'level') {
            valText = `Lv.${p.level}`;
          } else if (this.bxhTab === 'best') {
            valText = `${global.formatKg(p.bestFishWeight || 0)} kg`;
          } else {
            valText = `${global.formatKg(p.totalWeight || 0)} kg`;
          }
          const sub =
            this.bxhTab === 'best' && p.bestFishName
              ? `Kỷ lục: ${this._escape(p.bestFishName)} · Lv.${p.level}`
              : `Lv.${p.level} · ${p.catchCount || 0} con cá${p.vip ? ' · VIP ' + p.vip : ''}`;
          const livePlayer = this.game.players.get(p.key);
          const avSrc = p.avatarUrl || (livePlayer ? this.game.assets.getPlayerAvatarSrc(livePlayer) : 'assets/characters/char_01.png');
          return `
            <div class="bxh-row${topCls}">
              <div class="bxh-rank">${rank}</div>
              <img class="bxh-avt" src="${avSrc}" alt="" />
              <div class="bxh-meta">
                <div class="bxh-name">${this._escape(p.name)}</div>
                <div class="bxh-sub">${sub}</div>
              </div>
              <div class="bxh-val">${valText}</div>
            </div>
          `;
        })
        .join('');
    }

    _renderGiftGuide() {
      const maps = this.storage.settings.giftMappings || {};
      const items = Object.values(global.GIFT_CATALOG);
      this.el.giftGuideList.innerHTML = items
        .map((cat) => {
          const firstKey = (maps[cat.id] || '').split(',')[0].trim() || cat.shortName;
          return `
            <div class="gift-guide-row">
              <img class="gift-guide-thumb" src="${cat.thumb}" alt="${this._escape(cat.shortName)}" />
              <div class="gift-guide-info">
                <div class="gift-guide-title">${this._escape(cat.label)}</div>
                <div class="gift-guide-desc">${this._escape(cat.desc)}</div>
              </div>
              <span class="gift-guide-trigger">${this._escape(firstKey)}</span>
            </div>
          `;
        })
        .join('');
    }

    _renderGiftMappingEditor() {
      const maps = this.storage.settings.giftMappings || {};
      this.el.giftMapEditor.innerHTML = Object.values(global.GIFT_CATALOG)
        .map(
          (cat) => `
          <div class="gift-map-row">
            <label>${this._escape(cat.label)}</label>
            <input type="text" data-action="${cat.id}" value="${this._escape(maps[cat.id] || '')}" />
          </div>
        `
        )
        .join('');
    }

    _updateAdminStats() {
      const m = this.game.assets.manifest;
      const totalFish =
        m.fish.common.length + m.fish.rare.length + m.fish.legendary.length + m.fish.nightmare.length;
      this.el.admStatsSummary.innerHTML = `
        • Cần thủ đang trên hồ: <strong>${this.game.players.size} / 1000</strong><br/>
        • Tốc độ khung hình: <strong>${this.game.fps} FPS</strong><br/>
        • Tài nguyên đã nạp: <strong>${this.game.assets.images.size} / ${this.game.assets.totalCount} ảnh</strong> (lỗi: ${this.game.assets.failed.size})<br/>
        • Nhân vật: ${m.characters.length} · Gương mặt: ${m.faces.length} · Cá: ${totalFish} · Buff: ${m.buffs.common.length + m.buffs.special.length}<br/>
        • Tỉ lệ gốc: Thường 74% · Hiếm 24,8% · Huyền Thoại 1% · Ác Mộng 0,2%
      `;
    }

    _escape(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  global.GameUI = GameUI;
})(window);
