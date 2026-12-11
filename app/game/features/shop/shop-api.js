/* ==========================================================================
   SHOP API
   --------------------------------------------------------------------------
   Menyusun API publik window.Shop dari semua bagian shop.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const {
    TIER_BONUS, CENTER_BONUS, OSHI_MULT, SONG_MATCH, TEAM_BONUS, songTeam, slotCount, load, save,
    getOshi, setOshi, cooldownLeft, packStatus, pityA, noteResult, tierBonus, openPack, calc,
    autoLineup, beginRun, getRun, listeners, hide, renderShop, pickOshi, renderSquad, renderBest,
    setSong, openLineup, openLineupEditor, lineupRule, customLineup, hideHud, setCheerPaused, fillStrips, fillStripFrom, fillCenter, pulse,
    refreshBadges, openShop
  } = kit;

  window.Shop = {
    open: openShop, openLineup, openLineupEditor, lineupRule, customLineup, setSong, songTeam, renderSquad, hide, openPack, packStatus, cooldownLeft,
    getOshi, setOshi, pickOshi, tierBonus, pityA, noteResult, calc, autoLineup, slotCount, renderBest, beginRun, getRun, hideHud, pulse, setCheerPaused, fillStrips, fillStripFrom, fillCenter,
    onChange(fn) { listeners.push(fn); },
    TIER_BONUS, CENTER_BONUS, OSHI_MULT, SONG_MATCH, TEAM_BONUS,
    isOpen: () => !!kit.openName,
    reset() { kit.S = load(); kit.S.firstDone = {}; kit.S.cd = {}; kit.S.pity = 0; save(); if (kit.openName === 'shop') renderShop(); refreshBadges(); },
  };
  refreshBadges();
  setTimeout(() => { try { renderSquad(); } catch (e) {  } }, 600);
})();