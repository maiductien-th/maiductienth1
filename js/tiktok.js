// =========================================================
// TIKFINITY WEBSOCKET CLIENT & OFFLINE BOT SIMULATOR
// =========================================================
(function (global) {
  'use strict';

  class TikFinityClient {
    constructor(game, storage, onStatusChange) {
      this.game = game;
      this.storage = storage;
      this.onStatusChange = onStatusChange || (() => {});
      this.ws = null;
      this.url = storage.settings.wsUrl || 'ws://localhost:21213';
      this.shouldReconnect = false;
      this.reconnectTimer = null;
      this.status = 'offline';
    }

    connect(customUrl) {
      if (customUrl) {
        this.url = customUrl.trim();
        this.storage.settings.wsUrl = this.url;
        this.storage.scheduleSave();
      }
      this.disconnect(false);
      this.shouldReconnect = true;
      this._setStatus('connecting', `Đang kết nối ${this.url}...`);

      try {
        this.ws = new WebSocket(this.url);
      } catch (e) {
        this._setStatus('offline', 'URL WebSocket không hợp lệ');
        return;
      }

      this.ws.onopen = () => {
        this._setStatus('online', `Đã kết nối TikFinity (${this.url})`);
      };

      this.ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          this._handlePacket(msg);
        } catch (e) {
          // Ignore non-JSON heartbeat frames
        }
      };

      this.ws.onerror = () => {
        // Error detail handled cleanly in onclose without console spam
      };

      this.ws.onclose = () => {
        this.ws = null;
        if (this.shouldReconnect) {
          this._setStatus('connecting', 'Mất kết nối · Tự kết nối lại sau 4s...');
          this.reconnectTimer = setTimeout(() => {
            if (this.shouldReconnect) this.connect(this.url);
          }, 4000);
        } else {
          this._setStatus('offline', 'Đã ngắt kết nối (chạy offline)');
        }
      };
    }

    disconnect(updateStatus) {
      this.shouldReconnect = false;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (this.ws) {
        try { this.ws.close(); } catch (e) {}
        this.ws = null;
      }
      if (updateStatus !== false) {
        this._setStatus('offline', 'Chưa kết nối (đang chạy offline)');
      }
    }

    _setStatus(state, message) {
      this.status = state;
      this.onStatusChange(state, message);
    }

    _handlePacket(packet) {
      if (!packet || typeof packet !== 'object') return;
      const eventName = String(packet.event || packet.type || '').toLowerCase();
      const d = packet.data || packet;

      const userId = d.userId || d.uniqueId || d.nickname || (d.user && (d.user.userId || d.user.uniqueId)) || '';
      const displayName = d.nickname || d.uniqueId || (d.user && (d.user.nickname || d.user.uniqueId)) || 'Khán giả';
      const avatarUrl =
        d.profilePictureUrl ||
        d.avatarUrl ||
        (d.user && d.user.profilePictureUrl) ||
        '';

      if (eventName === 'chat' || eventName === 'comment') {
        const comment = d.comment || d.text || d.message || '';
        this.game.handleComment(userId, displayName, comment, avatarUrl);
      } else if (eventName === 'like') {
        const count = Number(d.likeCount || d.count || 1);
        this.game.handleLike(userId, displayName, count, avatarUrl);
      } else if (eventName === 'follow' || (eventName === 'social' && /follow/i.test(d.displayType || ''))) {
        this.game.handleFollow(userId, displayName, avatarUrl);
      } else if (eventName === 'member' || eventName === 'join') {
        this.game.handleViewerEnterRoom(displayName);
      } else if (eventName === 'gift') {
        // TikFinity sends repeatEnd=false during streak and repeatEnd=true at end (or giftType!==1 for single gifts)
        if (d.giftType === 1 && d.repeatEnd === false) return;
        const giftName = String(d.giftName || d.name || 'Quà TikTok');
        const coins = Number(d.diamondCount || d.coins || d.cost || 1) * Math.max(1, Number(d.repeatCount || 1));
        const actionId = this.resolveGiftAction(giftName, coins);
        this.game.triggerGiftAction(userId, displayName, actionId, giftName, avatarUrl);
      }
    }

    /**
     * Resolve TikTok gift name against customizable Admin Gift Mappings,
     * with intelligent coin-tier fallback so any unmapped gift still triggers a great reward!
     */
    resolveGiftAction(giftName, coins) {
      const lower = String(giftName || '').toLowerCase().trim();
      const maps = this.storage.settings.giftMappings || {};
      const checkOrder = [
        'buff_special',
        'submarine',
        'lamborghini',
        'ferrari',
        'tractor',
        'boat',
        'tent',
        'waiter',
        'buff_common',
        'zoom',
        'bait'
      ];

      for (let i = 0; i < checkOrder.length; i++) {
        const actionId = checkOrder[i];
        const rawList = maps[actionId] || '';
        const keywords = rawList
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        for (let k = 0; k < keywords.length; k++) {
          if (lower.includes(keywords[k])) return actionId;
        }
      }

      // Smart coin-tier fallback for unmapped TikTok gifts
      if (coins >= 1000) return 'submarine';
      if (coins >= 500) return 'lamborghini';
      if (coins >= 200) return 'buff_special';
      if (coins >= 100) return 'ferrari';
      if (coins >= 50) return 'boat';
      if (coins >= 25) return 'tent';
      if (coins >= 10) return 'buff_common';
      if (coins >= 5) return 'waiter';
      return 'bait';
    }
  }

  // =========================================================
  // REALISTIC VIETNAMESE TIKTOK BOT SIMULATOR (OFFLINE DEMO)
  // =========================================================
  const BOT_NAMES = [
    'Loveria 😍', 'MRenn.`w`', 'Huy Hoàng', 'Tuấn Kiệt Cute', 'Tùng Peo Leng',
    'Đăng Huy', 'Thăng Sái', 'nguyên Tiến', 'bá sàn', 'FB: Út Pan',
    'Tý Ngố', 'dưa lưới chơi', 'cườngtrần©', 'Vũ Việt Anh', 'Bùi Thị Mạnh',
    'Robin Văn', 'Hoài Sợ Ma', 'Minh Trí 99', 'Khánh Vy', 'Bảo Ngọc',
    'Đạt Villa Câu', 'Anh Ba Miền Tây', 'Sơn Tùng Câu', 'Cá Sấu Chúa', 'Bé Na 2k4',
    'Hoàng Tử Cá', 'Thảo Nhi', 'Hải Đăng Pro', 'Quang Linh', 'Linh Ka',
    'Nam Định Boy', 'Trâm Anh', 'Hưng Vlog', 'Kiên Review', 'Duy Mạnh',
    'Ngọc Trinh', 'Phúc XO', 'Tiến Bịp', 'Thành Cry', 'Xuân Bắc'
  ];

  const BOT_COMMENTS = [
    'kéo con cá mập coi!',
    'hồ này nhiều cá khủng quá',
    'nổ cá ác mộng đi trời ơi',
    'ai mua mồi chung không',
    'cần câu xịn thế!',
    'trời mưa cá lớn dễ cắn ghê',
    'soi camera tui với shop ơi',
    'cho tui 1 con cá chép rồng!',
    'lên siêu xe đi anh em',
    'gọi phục vụ mang phở ra bờ',
    'cá tiểu côn nặng ghê',
    'tặng hoa hồng lấy mồi nè!'
  ];

  class BotSimulator {
    constructor(game) {
      this.game = game;
      this.enabled = true;
      this.timer = null;
      this.nameIdx = 0;
    }

    seedInitialLake() {
      // Seed 16 lively anglers on the first screen so opening index.html looks immediately vibrant!
      const count = 16;
      for (let i = 0; i < count; i++) {
        const name = this._nextName();
        // Mix: most bought bait & are actively fishing, 3 waiting for bait so both states are visible
        const initBait = i % 5 === 4 ? 0 : 5 + (i % 4);
        const p = this.game.addPlayer('bot_' + i + '_' + name, name, '', {
          silent: true,
          initialBait: initBait
        });
        if (p) {
          p.profile.level = 1 + (i % 9);
          if (i === 1) {
            p.props.add('tractor');
            p.profile.vip = 1;
          } else if (i === 4) {
            p.props.add('tent');
            p.profile.vip = 1;
          } else if (i === 7) {
            p.props.add('boat');
            p.profile.vip = 2;
          }
          // Stagger initial fishing timers so bites happen naturally one after another!
          if (p.state === 'CASTING') {
            p.state = 'FISHING';
            p.stateDuration = 4 + Math.random() * 8;
            p.stateTimer = 1.2 + Math.random() * 7;
          }
        }
      }
      this.game._emitStatsUI();
    }

    start() {
      this.stop();
      this.enabled = true;
      this._scheduleNext();
    }

    stop() {
      this.enabled = false;
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    }

    _nextName() {
      const base = BOT_NAMES[this.nameIdx % BOT_NAMES.length];
      const suffix = this.nameIdx >= BOT_NAMES.length ? ' ' + (Math.floor(this.nameIdx / BOT_NAMES.length) + 1) : '';
      this.nameIdx++;
      return base + suffix;
    }

    _scheduleNext() {
      if (!this.enabled) return;
      const delay = 2600 + Math.random() * 3400;
      this.timer = setTimeout(() => {
        if (!this.enabled) return;
        this._step();
        this._scheduleNext();
      }, delay);
    }

    _step() {
      const roll = Math.random();
      const playerCount = this.game.players.size;

      if (playerCount < 24 && roll < 0.24) {
        // Bot joins via comment "1" (starts with 0 bait!)
        const name = this._nextName();
        this.game.handleComment('bot_' + Date.now() + '_' + Math.random(), name, '1');
      } else if (roll < 0.44) {
        // Bot waiting for bait buys bait!
        const waiter = this.game.getRandomPlayer((p) => p.bait === 0) || this.game.getRandomPlayer();
        if (waiter) {
          this.game.triggerGiftAction(waiter.key, waiter.name, 'bait', 'Hoa Hồng', '', {
            skipZoom: Math.random() < 0.45
          });
        }
      } else if (roll < 0.66) {
        // Bot comments
        const p = this.game.getRandomPlayer();
        if (p) {
          const msg = BOT_COMMENTS[Math.floor(Math.random() * BOT_COMMENTS.length)];
          this.game.handleComment(p.key, p.name, msg);
        }
      } else if (roll < 0.82) {
        // Bot likes
        const p = this.game.getRandomPlayer();
        if (p) {
          this.game.handleLike(p.key, p.name, 2 + Math.floor(Math.random() * 8));
        }
      } else if (roll < 0.89) {
        // Bot follows
        const p = this.game.getRandomPlayer();
        if (p) this.game.handleFollow(p.key, p.name);
      } else {
        // Fun showcase gift (tent, boat, tractor, ferrari, waiter, buff_common, buff_special)
        const p = this.game.getRandomPlayer();
        if (p) {
          const pool = ['waiter', 'buff_common', 'tent', 'boat', 'tractor', 'buff_special', 'ferrari', 'zoom'];
          const actionId = pool[Math.floor(Math.random() * pool.length)];
          this.game.triggerGiftAction(p.key, p.name, actionId, global.GIFT_CATALOG[actionId].shortName);
        }
      }
    }
  }

  global.TikFinityClient = TikFinityClient;
  global.BotSimulator = BotSimulator;
})(window);
