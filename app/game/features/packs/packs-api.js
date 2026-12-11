/* ==========================================================================
   PACKS API
   --------------------------------------------------------------------------
   Menyusun API publik window.Packs.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PacksKit || (window.PacksKit = {});
  const { STARTER_KEY, OSHI_GIFT_KEY, PACKS, claimed, open, onFirstPlay } = kit;

  window.Packs = {
    PACKS, open, onFirstPlay, needsStarter: () => !claimed(),
    resetStarter() {
      try { localStorage.removeItem(STARTER_KEY); localStorage.removeItem(OSHI_GIFT_KEY); } catch (e) {  }
      if (window.Shop) Shop.setOshi(null);
    },
  };
})();
