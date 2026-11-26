// =========================================================
// RIVER WORLD GEOMETRY, 1000-SLOT LAYOUT & GIFT CATALOG
// =========================================================
(function (global) {
  'use strict';

  const VIEW_W = 540;
  const VIEW_H = 960;
  const TILE_H = 960;
  const MAX_SLOTS = 1000;
  const SLOTS_PER_BANK_PER_TILE = 14; // 28 visible slots per 9:16 screen (matches 24-30 requirement)
  const NUM_TILES = Math.ceil((MAX_SLOTS / 2) / SLOTS_PER_BANK_PER_TILE); // 36 tiles -> 1008 capacity -> capped at 1000
  const WORLD_H = NUM_TILES * TILE_H;

  // Scenic repeating tile pattern
  const TILE_PATTERN = [
    'tile_curve_l',
    'tile_straight',
    'tile_curve_r',
    'tile_curve_l',
    'tile_curve_r',
    'tile_straight'
  ];

  // Gift reward catalog using real assets from d.dung.rar, nhan.vien.ph.c.v.rar, buff.nhan.v.t.rar
  const GIFT_CATALOG = {
    bait: {
      id: 'bait',
      label: 'Mua Mồi Câu (+5 lượt)',
      shortName: 'Túi Mồi Câu',
      desc: 'Cấp 5 lượt thả câu tự động + đặt túi mồi bên cạnh + zoom 5s',
      thumb: 'assets/gear/bait_green.png',
      xp: 25,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    tent: {
      id: 'tent',
      label: 'Lều Cắm Trại VIP',
      shortName: 'Lều Cắm Trại',
      desc: 'Dựng lều bên bờ hồ · +2,5% cá Huyền Thoại · +0,5% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/tent.png',
      gearKey: 'tent',
      placement: 'land',
      xp: 80,
      legendaryBonus: 0.025,
      nightmareBonus: 0.005
    },
    boat: {
      id: 'boat',
      label: 'Thuyền Gỗ Ra Khơi',
      shortName: 'Thuyền Gỗ',
      desc: 'Hạ thủy thuyền gỗ trước mặt · +4% Huyền Thoại · +1% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/boat.png',
      gearKey: 'boat',
      placement: 'water',
      xp: 120,
      legendaryBonus: 0.04,
      nightmareBonus: 0.01
    },
    tractor: {
      id: 'tractor',
      label: 'Máy Cày Độ Chở Cá',
      shortName: 'Máy Cày Độ',
      desc: 'Đậu máy cày sau lưng · +5% Huyền Thoại · +1,5% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/tractor_wood.png',
      gearKey: 'tractor_wood',
      placement: 'land',
      xp: 150,
      legendaryBonus: 0.05,
      nightmareBonus: 0.015
    },
    ferrari: {
      id: 'ferrari',
      label: 'Siêu Xe Ferrari Vàng',
      shortName: 'Siêu Xe Ferrari',
      desc: 'Đỗ siêu xe Ferrari bên bờ · +8% Huyền Thoại · +3% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/ferrari.png',
      gearKey: 'ferrari',
      placement: 'land',
      xp: 260,
      legendaryBonus: 0.08,
      nightmareBonus: 0.03
    },
    lamborghini: {
      id: 'lamborghini',
      label: 'Siêu Xe Lamborghini',
      shortName: 'Siêu Xe Lamborghini',
      desc: 'Đỗ siêu xe Lamborghini · +12% Huyền Thoại · +6% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/lamborghini.png',
      gearKey: 'lamborghini',
      placement: 'land',
      xp: 450,
      legendaryBonus: 0.12,
      nightmareBonus: 0.06
    },
    submarine: {
      id: 'submarine',
      label: 'Tàu Ngầm Thợ Săn',
      shortName: 'Tàu Ngầm VIP',
      desc: 'Triệu hồi tàu ngầm dưới sông · +18% Huyền Thoại · +12% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/submarine.png',
      gearKey: 'submarine',
      placement: 'water',
      xp: 700,
      legendaryBonus: 0.18,
      nightmareBonus: 0.12
    },
    waiter: {
      id: 'waiter',
      label: 'Gọi Đồ Ăn (Nhân Viên)',
      shortName: 'Nhân Viên Phục Vụ',
      desc: 'Nhân viên mang món ngon ra tận bờ + tăng tốc cắn câu + zoom 5s',
      thumb: 'assets/waiter/waiter.png',
      xp: 60,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    buff_common: {
      id: 'buff_common',
      label: 'Buff Thường (Hào Quang Rồng)',
      shortName: 'Buff Thường',
      desc: 'Hiệu ứng Hào Quang Rồng lượt câu tiếp theo · +28% cá Huyền Thoại · zoom 5s',
      thumb: 'assets/buffs/thumb_buff_common_04.png',
      xp: 90,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    buff_special: {
      id: 'buff_special',
      label: 'Buff Đặc Biệt (Chiến Thần)',
      shortName: 'Buff Đặc Biệt',
      desc: 'Hiệu ứng Thần Long/Chiến Thần lượt câu tiếp theo · +26% Ác Mộng · zoom 5s',
      thumb: 'assets/buffs/thumb_buff_special_06.png',
      xp: 220,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    zoom: {
      id: 'zoom',
      label: 'Soi Camera Spotlight 5s',
      shortName: 'Soi Camera 5s',
      desc: 'Phóng to camera vào nhân vật 5 giây kèm vương miện & vòng sáng vàng',
      thumb: 'assets/gear/float_1.png',
      xp: 45,
      legendaryBonus: 0,
      nightmareBonus: 0
    }
  };

  class RiverWorld {
    constructor(manifest) {
      this.manifest = manifest;
      this.viewW = VIEW_W;
      this.viewH = VIEW_H;
      this.tileH = TILE_H;
      this.numTiles = NUM_TILES;
      this.worldH = WORLD_H;

      this.tileMap = {};
      manifest.maps.forEach((m) => {
        this.tileMap[m.id] = m;
      });

      this.tileSequence = [];
      for (let i = 0; i < NUM_TILES; i++) {
        const id = TILE_PATTERN[i % TILE_PATTERN.length];
        this.tileSequence.push(this.tileMap[id] || manifest.maps[0]);
      }

      this.slots = this._buildSlots();
    }

    /**
     * Sample left & right water shoreline X coordinates (in logical 0..540 px) at any world Y.
     */
    sampleBanksAt(worldY) {
      const clampedY = Math.max(0, Math.min(this.worldH - 1, worldY));
      const tileIdx = Math.min(this.numTiles - 1, Math.floor(clampedY / this.tileH));
      const localY = clampedY - tileIdx * this.tileH;
      const tile = this.tileSequence[tileIdx];
      const arrL = tile.leftWater;
      const arrR = tile.rightWater;
      const t = (localY / this.tileH) * (arrL.length - 1);
      const i0 = Math.floor(t);
      const i1 = Math.min(arrL.length - 1, i0 + 1);
      const frac = t - i0;
      const leftRatio = arrL[i0] + (arrL[i1] - arrL[i0]) * frac;
      const rightRatio = arrR[i0] + (arrR[i1] - arrR[i0]) * frac;
      return {
        leftWaterX: leftRatio * this.viewW,
        rightWaterX: rightRatio * this.viewW
      };
    }

    _buildSlots() {
      const slots = [];
      const rowStep = this.tileH / SLOTS_PER_BANK_PER_TILE; // ~68.57px
      const startY = 165; // Clears the top "CÁ LỚN NHẤT VÒNG" HUD card cleanly

      let id = 0;
      const totalRows = Math.ceil(MAX_SLOTS / 2);

      for (let row = 0; row < totalRows && id < MAX_SLOTS; row++) {
        // Left bank slot
        const yL = startY + row * rowStep;
        if (yL < this.worldH - 95 && id < MAX_SLOTS) {
          const bL = this.sampleBanksAt(yL);
          const standX = Math.max(46, bL.leftWaterX - 24);
          const waterSpan = bL.rightWaterX - bL.leftWaterX;
          slots.push({
            index: id,
            side: 'left',
            flipX: false, // Characters naturally face right toward the river
            x: standX,
            y: yL,
            waterEdgeX: bL.leftWaterX,
            floatX: bL.leftWaterX + Math.min(waterSpan * 0.44, 42 + ((row * 37) % 58)),
            floatY: yL + 22 + ((row * 19) % 24),
            propLandX: Math.max(24, standX - 48),
            propLandY: yL - 4,
            propWaterX: bL.leftWaterX + 34,
            propWaterY: yL + 10,
            waiterX: Math.max(26, standX - 28),
            waiterY: yL + 4,
            player: null
          });
          id++;
        }

        // Right bank slot (staggered half-step vertically for clean organic look!)
        const yR = startY + row * rowStep + rowStep * 0.5;
        if (yR < this.worldH - 95 && id < MAX_SLOTS) {
          const bR = this.sampleBanksAt(yR);
          const standX = Math.min(this.viewW - 46, bR.rightWaterX + 24);
          const waterSpan = bR.rightWaterX - bR.leftWaterX;
          slots.push({
            index: id,
            side: 'right',
            flipX: true, // Flip horizontally scale(-1, 1) so right-bank anglers face left toward water!
            x: standX,
            y: yR,
            waterEdgeX: bR.rightWaterX,
            floatX: bR.rightWaterX - Math.min(waterSpan * 0.44, 42 + ((row * 43) % 58)),
            floatY: yR + 22 + ((row * 23) % 24),
            propLandX: Math.min(this.viewW - 24, standX + 48),
            propLandY: yR - 4,
            propWaterX: bR.rightWaterX - 34,
            propWaterY: yR + 10,
            waiterX: Math.min(this.viewW - 26, standX + 28),
            waiterY: yR + 4,
            player: null
          });
          id++;
        }
      }

      return slots;
    }

    findFreeSlot() {
      for (let i = 0; i < this.slots.length; i++) {
        if (!this.slots[i].player) return this.slots[i];
      }
      return null;
    }

    getOccupiedCount() {
      let c = 0;
      for (let i = 0; i < this.slots.length; i++) {
        if (this.slots[i].player) c++;
      }
      return c;
    }

    getMaxOccupiedY() {
      let maxY = this.viewH;
      for (let i = this.slots.length - 1; i >= 0; i--) {
        if (this.slots[i].player) {
          maxY = Math.max(this.viewH, this.slots[i].y + 220);
          break;
        }
      }
      return Math.min(this.worldH, maxY);
    }
  }

  global.GIFT_CATALOG = GIFT_CATALOG;
  global.RiverWorld = RiverWorld;
})(window);
