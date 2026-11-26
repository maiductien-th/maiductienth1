// =========================================================
// ASSET LOADER & ASPECT-RATIO SAFE RENDERING HELPERS
// Zero fetch(), 100% offline file:// compatible
// =========================================================
(function (global) {
  'use strict';

  class AssetManager {
    constructor(manifest) {
      this.manifest = manifest;
      this.images = new Map();
      this.failed = new Set();
      this.avatarCache = new Map();
      this.totalCount = 0;
      this.loadedCount = 0;
    }

    preloadAll(onProgress) {
      const paths = [];
      const m = this.manifest;

      m.maps.forEach((x) => paths.push(x.path));
      (m.giftBoards || []).forEach((x) => paths.push(x.path));
      m.characters.forEach((x) => paths.push(x.path));
      m.faces.forEach((x) => paths.push(x.path));
      if (m.waiter) paths.push(m.waiter.path);
      ['common', 'rare', 'legendary', 'nightmare'].forEach((tier) => {
        (m.fish[tier] || []).forEach((x) => paths.push(x.path));
      });
      Object.values(m.gear || {}).forEach((x) => paths.push(x.path));
      Object.values(m.effects || {}).forEach((x) => paths.push(x.path));
      ['common', 'special'].forEach((tier) => {
        (m.buffs[tier] || []).forEach((x) => {
          paths.push(x.path);
          if (x.thumb) paths.push(x.thumb);
        });
      });

      const unique = Array.from(new Set(paths));
      this.totalCount = unique.length;
      this.loadedCount = 0;

      return new Promise((resolve) => {
        if (!unique.length) {
          resolve({ loaded: 0, failed: 0 });
          return;
        }
        let settled = 0;
        const finishOne = () => {
          settled++;
          this.loadedCount = settled;
          if (onProgress) onProgress(settled, unique.length);
          if (settled >= unique.length) {
            resolve({ loaded: this.images.size, failed: this.failed.size });
          }
        };

        unique.forEach((path) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            this.images.set(path, img);
            finishOne();
          };
          img.onerror = () => {
            this.failed.add(path);
            console.warn('[AssetManager] Failed to load:', path);
            finishOne();
          };
          img.src = path;
        });
      });
    }

    get(path) {
      const img = this.images.get(path);
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
    }

    getAvatar(url) {
      if (!url) return null;
      // Already preloaded local manifest image -> return immediately with zero network/CORS!
      const preloaded = this.images.get(url);
      if (preloaded && preloaded.complete && preloaded.naturalWidth > 0) return preloaded;

      const existing = this.avatarCache.get(url);
      if (existing) {
        return existing.loaded ? existing.img : null;
      }
      const entry = { img: new Image(), loaded: false };
      // Only set crossOrigin for external http(s) TikTok avatar URLs, NEVER for local file:// paths!
      if (/^https?:/i.test(url)) {
        entry.img.crossOrigin = 'anonymous';
      }
      entry.img.onload = () => {
        entry.loaded = entry.img.naturalWidth > 0;
      };
      entry.img.onerror = () => {
        entry.loaded = false;
      };
      entry.img.src = url;
      this.avatarCache.set(url, entry);
      return null;
    }

    /**
     * Resolve a displayable circular avatar URL for DOM <img> overlays (100% file:// zero-CORS!):
     * - Returns real TikTok profilePictureUrl when connected live via TikFinity
     * - Falls back cleanly to their local meme face or character sprite when offline
     */
    getPlayerAvatarSrc(player) {
      if (!player) return '';
      if (player.profile && player.profile.avatarUrl) {
        return player.profile.avatarUrl;
      }
      if (player.charMeta && !player.charMeta.hasFace && player.faceMeta) {
        return player.faceMeta.path;
      }
      return player.charMeta ? player.charMeta.path : 'assets/faces/face_01.png';
    }

    /**
     * Draw a crisp circular TikTok Avatar (or character+face portrait fallback) directly on Canvas!
     */
    drawPlayerAvatarCircle(ctx, player, cx, cy, radius, borderColor) {
      if (!player) return;
      const tiktokUrl = player.profile && player.profile.avatarUrl;
      const tiktokImg = tiktokUrl ? this.getAvatar(tiktokUrl) : null;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      if (tiktokImg) {
        ctx.drawImage(tiktokImg, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        // Colorful deterministic portrait backdrop + character head & meme face!
        let hash = 0;
        const nm = player.name || 'P';
        for (let i = 0; i < nm.length; i++) hash = (hash * 31 + nm.charCodeAt(i)) | 0;
        const hue = Math.abs(hash) % 360;
        ctx.fillStyle = `hsl(${hue}, 52%, 28%)`;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

        const body = player.charMeta ? this.get(player.charMeta.path) : null;
        if (body) {
          const targetH = radius * 3.1;
          const sc = targetH / body.naturalHeight;
          const dw = body.naturalWidth * sc;
          const dh = body.naturalHeight * sc;
          const dx = cx - dw * 0.5;
          const dy = cy - radius * 0.88;
          ctx.drawImage(body, dx, dy, dw, dh);
          if (!player.charMeta.hasFace && player.charMeta.faceAnchor && player.faceMeta) {
            const face = this.get(player.faceMeta.path);
            if (face) {
              const [fx, fy, fwR, fhR] = player.charMeta.faceAnchor;
              const bw = dw * fwR;
              const bh = dh * fhR;
              const fsc = Math.min(bw / face.naturalWidth, bh / face.naturalHeight);
              const fdw = face.naturalWidth * fsc;
              const fdh = face.naturalHeight * fsc;
              ctx.drawImage(face, dx + dw * fx - fdw * 0.5, dy + dh * fy - fdh * 0.5, fdw, fdh);
            }
          }
        }
      }
      ctx.restore();

      if (borderColor) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = borderColor;
        ctx.stroke();
        ctx.restore();
      }
    }

    /**
     * Draw an image preserving exact natural aspect ratio (NEVER distorts/stretches!).
     * anchorY: 0 = top, 0.5 = center, 1 = bottom (feet).
     */
    drawFit(ctx, pathOrImg, cx, cy, maxW, maxH, opts) {
      const img = typeof pathOrImg === 'string' ? this.get(pathOrImg) : pathOrImg;
      if (!img || !img.naturalWidth || !img.naturalHeight) return null;
      const o = opts || {};
      const flipX = !!o.flipX;
      const anchorX = o.anchorX !== undefined ? o.anchorX : 0.5;
      const anchorY = o.anchorY !== undefined ? o.anchorY : 0.5;
      const rotation = o.rotation || 0;
      const alpha = o.alpha !== undefined ? o.alpha : 1;

      const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;

      ctx.save();
      if (alpha < 1) ctx.globalAlpha *= alpha;
      ctx.translate(cx, cy);
      if (rotation) ctx.rotate(rotation);
      if (flipX) ctx.scale(-1, 1);
      const dx = -dw * anchorX;
      const dy = -dh * anchorY;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();

      return { dw, dh, scale };
    }

    /**
     * Draw character body + composited meme face from g.ng.m.t.nhan.v.t.rar cleanly!
     * Returns rendered bounding metrics so rod/nameplate align accurately.
     */
    drawCharacterWithFace(ctx, charMeta, faceMeta, cx, footY, targetHeight, flipX, extraTilt) {
      const bodyImg = this.get(charMeta.path);
      if (!bodyImg) return null;

      // Taller anime bodies slightly scaled so head-to-feet reads harmonious with chibi bodies
      const hLimit = charMeta.isTall ? targetHeight * 1.12 : targetHeight;
      const scale = hLimit / bodyImg.naturalHeight;
      const dw = bodyImg.naturalWidth * scale;
      const dh = bodyImg.naturalHeight * scale;

      ctx.save();
      ctx.translate(cx, footY);
      if (extraTilt) ctx.rotate(extraTilt);
      if (flipX) ctx.scale(-1, 1);

      const dx = -dw * 0.5;
      const dy = -dh;
      ctx.drawImage(bodyImg, dx, dy, dw, dh);

      // Composite face onto faceless character bodies
      if (!charMeta.hasFace && charMeta.faceAnchor && faceMeta) {
        const faceImg = this.get(faceMeta.path);
        if (faceImg) {
          const [fx, fy, fwR, fhR] = charMeta.faceAnchor;
          const boxW = dw * fwR;
          const boxH = dh * fhR;
          const fScale = Math.min(boxW / faceImg.naturalWidth, boxH / faceImg.naturalHeight);
          const fdw = faceImg.naturalWidth * fScale;
          const fdh = faceImg.naturalHeight * fScale;
          const fpx = dx + dw * fx - fdw * 0.5;
          const fpy = dy + dh * fy - fdh * 0.5;
          ctx.drawImage(faceImg, fpx, fpy, fdw, fdh);
        }
      }

      ctx.restore();
      return { dw, dh, topY: footY - dh };
    }

    /**
     * Draw an animated sprite sheet frame (used for the 12 dragon/god buff auras!).
     */
    drawBuffFrame(ctx, buffMeta, cx, cy, size, timeSec, alpha) {
      const sheet = this.get(buffMeta.path);
      if (!sheet) return;
      const idx = Math.floor(timeSec * (buffMeta.fps || 14)) % buffMeta.frames;
      const col = idx % buffMeta.cols;
      const row = Math.floor(idx / buffMeta.cols);
      const sx = col * buffMeta.fw;
      const sy = row * buffMeta.fh;

      ctx.save();
      if (alpha !== undefined && alpha < 1) ctx.globalAlpha *= alpha;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(sheet, sx, sy, buffMeta.fw, buffMeta.fh, cx - size * 0.5, cy - size * 0.5, size, size);
      ctx.restore();
    }
  }

  global.AssetManager = AssetManager;
})(window);
