// =========================================================
// WINDING RIVER WORLD GEOMETRY, 1000 RANDOM SLOTS & GIFT CATALOG
// =========================================================
(function (global) {
  'use strict';

  const VIEW_W = 540;
  const VIEW_H = 960;
  const TILE_H = 960;
  const MAX_SLOTS = 1000;
  const SLOTS_PER_BANK_PER_TILE = 14; // 28 visible slots per 9:16 screen (matches 24-30 requirement)
  const NUM_TILES = Math.ceil((MAX_SLOTS / 2) / SLOTS_PER_BANK_PER_TILE); // 36 tiles -> 1000+ slots
  const WORLD_H = NUM_TILES * TILE_H;

  // Dramatically winding S-curve repeating tile pair (zero straight canal segments!)
  const TILE_PATTERN = ['tile_wind_a', 'tile_wind_b'];

  // Rebalanced gift catalog: buffs & gear boost drop rates realistically without guaranteeing drops!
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
    change_char: {
      id: 'change_char',
      label: 'Đổi Nhân Vật & Gương Mặt',
      shortName: 'Đổi Nhân Vật',
      desc: 'Biến hình sang nhân vật & biểu cảm mới ngẫu nhiên + zoom 5s',
      thumb: 'assets/characters/char_01.png',
      xp: 35,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    tent: {
      id: 'tent',
      label: 'Lều Cắm Trại VIP',
      shortName: 'Lều Cắm Trại',
      desc: 'Dựng lều bên bờ sông · +0,4% Huyền Thoại · +0,08% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/tent.png',
      gearKey: 'tent',
      placement: 'land',
      xp: 80,
      legendaryBonus: 0.004,
      nightmareBonus: 0.0008
    },
    boat: {
      id: 'boat',
      label: 'Thuyền Gỗ Ra Giữa Sông',
      shortName: 'Thuyền Gỗ',
      desc: 'Ngồi lên thuyền chèo ra giữa sông câu · +0,7% Huyền Thoại · +0,15% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/boat.png',
      gearKey: 'boat',
      placement: 'water',
      xp: 120,
      legendaryBonus: 0.007,
      nightmareBonus: 0.0015
    },
    tractor: {
      id: 'tractor',
      label: 'Máy Cày Độ Chở Cá',
      shortName: 'Máy Cày Độ',
      desc: 'Đậu máy cày sau lưng · +1,0% Huyền Thoại · +0,22% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/tractor_wood.png',
      gearKey: 'tractor_wood',
      placement: 'land',
      xp: 150,
      legendaryBonus: 0.010,
      nightmareBonus: 0.0022
    },
    ferrari: {
      id: 'ferrari',
      label: 'Siêu Xe Ferrari Vàng',
      shortName: 'Siêu Xe Ferrari',
      desc: 'Đỗ siêu xe Ferrari bên bờ · +1,6% Huyền Thoại · +0,4% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/ferrari.png',
      gearKey: 'ferrari',
      placement: 'land',
      xp: 260,
      legendaryBonus: 0.016,
      nightmareBonus: 0.004
    },
    lamborghini: {
      id: 'lamborghini',
      label: 'Siêu Xe Lamborghini',
      shortName: 'Siêu Xe Lamborghini',
      desc: 'Đỗ siêu xe Lamborghini · +2,5% Huyền Thoại · +0,7% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/lamborghini.png',
      gearKey: 'lamborghini',
      placement: 'land',
      xp: 450,
      legendaryBonus: 0.025,
      nightmareBonus: 0.007
    },
    submarine: {
      id: 'submarine',
      label: 'Tàu Ngầm Thợ Săn',
      shortName: 'Tàu Ngầm VIP',
      desc: 'Cưỡi tàu ngầm giữa sông câu · +3,5% Huyền Thoại · +1,2% Ác Mộng · zoom 5s',
      thumb: 'assets/gear/submarine.png',
      gearKey: 'submarine',
      placement: 'water',
      xp: 700,
      legendaryBonus: 0.035,
      nightmareBonus: 0.012
    },
    waiter: {
      id: 'waiter',
      label: 'Gọi Đồ Ăn (Nhân Viên)',
      shortName: 'Nhân Viên Phục Vụ',
      desc: 'Nhân viên mang món ngon ra tận chỗ câu + tăng tốc cắn câu + zoom 5s',
      thumb: 'assets/waiter/waiter.png',
      xp: 60,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    buff_common: {
      id: 'buff_common',
      label: 'Buff Thường (Hào Quang Rồng)',
      shortName: 'Buff Thường',
      desc: 'Hào Quang Rồng lượt tới · Tăng thêm +4,5% tỉ lệ Cá Huyền Thoại · zoom 5s',
      thumb: 'assets/buffs/thumb_buff_common_04.png',
      xp: 90,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    buff_special: {
      id: 'buff_special',
      label: 'Buff Đặc Biệt (Chiến Thần)',
      shortName: 'Buff Đặc Biệt',
      desc: 'Hào Quang Chiến Thần lượt tới · +2,5% Ác Mộng & +4,5% Huyền Thoại · zoom 5s',
      thumb: 'assets/buffs/thumb_buff_special_06.png',
      xp: 220,
      legendaryBonus: 0,
      nightmareBonus: 0
    },
    zoom: {
      id: 'zoom',
      label: 'Soi Camera Spotlight 5s',
      shortName: 'Soi Camera 5s',
      desc: 'Phóng to camera vào nhân vật 5s kèm Avatar TikTok, vương miện & vòng sáng vàng',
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
      this.signboards = this._buildSignboards();
    }

    /**
     * Place enlarged, ultra-readable 4-gift wooden signboards inside the wide meadows
     * formed by each S-curve bend, cycling Board 1 -> Board 2 -> Board 3 down the river!
     */
    _buildSignboards() {
      const boards = [];
      let boardCounter = 0;
      for (let i = 0; i < this.numTiles; i++) {
        const tile = this.tileSequence[i];
        const baseY = i * this.tileH;
        if (tile.id === 'tile_wind_a') {
          boards.push({ x: 434, y: baseY + 292, w: 192, tilt: 0.018, side: 'right', boardIdx: boardCounter++ % 3 });
          boards.push({ x: 104, y: baseY + 652, w: 192, tilt: -0.018, side: 'left', boardIdx: boardCounter++ % 3 });
        } else {
          boards.push({ x: 104, y: baseY + 358, w: 192, tilt: -0.018, side: 'left', boardIdx: boardCounter++ % 3 });
          boards.push({ x: 434, y: baseY + 735, w: 192, tilt: 0.018, side: 'right', boardIdx: boardCounter++ % 3 });
        }
      }
      return boards;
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
      const startY = 162;

      let id = 0;
      const totalRows = Math.ceil(MAX_SLOTS / 2);

      for (let row = 0; row < totalRows && id < MAX_SLOTS; row++) {
        // Left bank slot hugging the dramatic S-curve
        const yL = startY + row * rowStep;
        if (yL < this.worldH - 95 && id < MAX_SLOTS) {
          const bL = this.sampleBanksAt(yL);
          const waterSpan = Math.max(90, bL.rightWaterX - bL.leftWaterX);
          const centerX = (bL.leftWaterX + bL.rightWaterX) * 0.5;
          const standX = Math.max(26, Math.min(this.viewW - 40, bL.leftWaterX - 20));
          const boatX = Math.max(bL.leftWaterX + 30, Math.min(bL.rightWaterX - 30, centerX - 10 + ((row * 17) % 16)));
          const boatY = yL + 6;
          // Float lands comfortably inside the winding river ahead of angler/boat
          const floatTargetY = yL + 22 + ((row * 19) % 20);
          const bFloat = this.sampleBanksAt(floatTargetY);
          const fSpan = Math.max(70, bFloat.rightWaterX - bFloat.leftWaterX);
          const floatX = bFloat.leftWaterX + fSpan * (0.28 + ((row * 29) % 32) / 100);
          const boatFloatX = Math.max(bFloat.leftWaterX + 20, Math.min(bFloat.rightWaterX - 20, boatX + 42));

          slots.push({
            index: id,
            side: 'left',
            flipX: false,
            x: standX,
            y: yL,
            waterEdgeX: bL.leftWaterX,
            riverCenterX: centerX,
            boatX,
            boatY,
            floatX,
            floatY: floatTargetY,
            boatFloatX,
            boatFloatY: floatTargetY + 14,
            propLandX: Math.max(22, standX - 44),
            propLandY: yL - 4,
            waiterX: Math.max(20, standX - 26),
            waiterY: yL + 4,
            player: null
          });
          id++;
        }

        // Right bank slot (half-step vertical stagger)
        const yR = startY + row * rowStep + rowStep * 0.5;
        if (yR < this.worldH - 95 && id < MAX_SLOTS) {
          const bR = this.sampleBanksAt(yR);
          const waterSpan = Math.max(90, bR.rightWaterX - bR.leftWaterX);
          const centerX = (bR.leftWaterX + bR.rightWaterX) * 0.5;
          const standX = Math.min(this.viewW - 26, Math.max(40, bR.rightWaterX + 20));
          const boatX = Math.max(bR.leftWaterX + 30, Math.min(bR.rightWaterX - 30, centerX + 10 - ((row * 13) % 16)));
          const boatY = yR + 6;
          const floatTargetY = yR + 22 + ((row * 23) % 20);
          const bFloat = this.sampleBanksAt(floatTargetY);
          const fSpan = Math.max(70, bFloat.rightWaterX - bFloat.leftWaterX);
          const floatX = bFloat.rightWaterX - fSpan * (0.28 + ((row * 31) % 32) / 100);
          const boatFloatX = Math.max(bFloat.leftWaterX + 20, Math.min(bFloat.rightWaterX - 20, boatX - 42));

          slots.push({
            index: id,
            side: 'right',
            flipX: true,
            x: standX,
            y: yR,
            waterEdgeX: bR.rightWaterX,
            riverCenterX: centerX,
            boatX,
            boatY,
            floatX,
            floatY: floatTargetY,
            boatFloatX,
            boatFloatY: floatTargetY + 14,
            propLandX: Math.min(this.viewW - 22, standX + 44),
            propLandY: yR - 4,
            waiterX: Math.min(this.viewW - 20, standX + 26),
            waiterY: yR + 4,
            player: null
          });
          id++;
        }
      }

      return slots;
    }

    /**
     * Pick a RANDOM free slot along the winding river (NOT sequential 0,1,2,3!).
     * Uses smart progressive active-pool scaling so the first screen fills randomly & naturally
     * before gradually expanding across all 1,000 slots as the room grows!
     */
    findFreeSlot() {
      const occ = this.getOccupiedCount();
      if (occ >= this.slots.length) return null;

      // Active random window: starts across the entire first 28-slot winding screen,
      // then smoothly expands downriver as more viewers join (up to all 1,000 slots)
      const windowSize = Math.min(this.slots.length, Math.max(28, Math.ceil(occ * 1.45) + 18));
      const pool = [];
      for (let i = 0; i < windowSize; i++) {
        if (!this.slots[i].player) pool.push(this.slots[i]);
      }
      if (pool.length) {
        return pool[Math.floor(Math.random() * pool.length)];
      }
      // Fallback across entire 1,000 slots
      const allFree = [];
      for (let i = 0; i < this.slots.length; i++) {
        if (!this.slots[i].player) allFree.push(this.slots[i]);
      }
      return allFree.length ? allFree[Math.floor(Math.random() * allFree.length)] : null;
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
