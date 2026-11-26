// =========================================================
// APPLICATION BOOTSTRAP · CÂU CÁ VẠN CÂN (9:16 TIKTOK LIVE)
// =========================================================
(function (global) {
  'use strict';

  async function bootstrap() {
    if (!global.ASSET_MANIFEST) {
      console.error('[Main] Missing window.ASSET_MANIFEST (js/asset-manifest.js)');
      return;
    }

    const canvas = document.getElementById('game-canvas');
    const storage = new global.GameStorage();
    const sound = new global.SoundEngine();
    const voice = new global.AIVoiceAnnouncer();
    const assets = new global.AssetManager(global.ASSET_MANIFEST);
    const world = new global.RiverWorld(global.ASSET_MANIFEST);

    let ui = null;

    const game = new global.FishingGameEngine(canvas, assets, storage, sound, voice, world, {
      onStatsUpdate: (s) => ui && ui.updateStats(s),
      onWeatherChange: (w) => ui && ui.updateWeather(w),
      onRecordUpdate: (r) => ui && ui.updateRecord(r),
      onZoomState: (active, reason, secs, avatarSrc) => ui && ui.updateZoomChip(active, reason, secs, avatarSrc),
      onCameraUpdate: (ratio, occRatio, topSlot) => ui && ui.updateCameraScrollbar(ratio, occRatio, topSlot),
      onGiftBanner: (d) => ui && ui.showGiftBanner(d),
      onRareCatch: (ev) => ui && ui.showRareCatch(ev),
      onEpicCatch: (ev) => ui && ui.showEpicCatch(ev),
      onFeedEvent: (ev) => ui && ui.pushFeed(ev)
    });

    const tikfinity = new global.TikFinityClient(game, storage, (state, msg) => {
      if (ui) ui.updateWSStatus(state, msg);
    });

    const bot = new global.BotSimulator(game);
    ui = new global.GameUI(game, storage, sound, voice, tikfinity, bot);

    // Preload all manifest assets (graceful non-blocking start so first paint is instant)
    const preloadPromise = assets.preloadAll();

    // Start 60 FPS canvas immediately, then seed demo bots once core images settle
    ui.updateRecord(null);
    game.start();

    const summary = await preloadPromise;
    console.info(`[Câu Cá Vạn Cân] Assets ready: ${summary.loaded}/${assets.totalCount} (failed: ${summary.failed})`);

    if (storage.settings.botEnabled) {
      bot.seedInitialLake();
      bot.start();
    }

    // Expose debug handle on window for effortless inspection/testing
    global.__CCVC__ = { game, assets, storage, sound, voice, tikfinity, bot, ui, world };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
