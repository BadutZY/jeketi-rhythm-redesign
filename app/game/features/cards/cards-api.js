/* ==========================================================================
   CARDS API
   --------------------------------------------------------------------------
   Menyusun API publik window.Cards.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  const {
    TIERS, TEAMS, MEMBERS, TRAINEES, OTHERS, persist, makeCard, makeSpecial, enableTilt, renderTabs,
    renderRow, renderProgress, renderAll, refreshBadge, screenOpen, showScreen, hideScreen,
    openViewer, tierFor, award, give, reveal, memberOf, tierIndex, countOf, bestOf, removeCards,
    COMBINE_NEED, combineNeed, SELL_VALUE, canCombine, combine, sellSpare, ownedIds, canCombineAny
  } = kit;

  window.Cards = {
    showScreen, hideScreen, award, give, reveal, tierFor,
    makeCard, makeSpecial, enableTilt, TIERS, MEMBERS, TEAMS, TRAINEES, OTHERS,
    count: countOf, best: bestOf, remove: removeCards, canCombine, combine, sellSpare, ownedIds, canCombineAny, memberOf, tierIndex, openViewer, COMBINE_NEED, combineNeed, SELL_VALUE,
    refresh() { if (screenOpen()) { renderTabs(); renderRow(false); renderProgress(); } },
    debugDrop(grade = 'S', fullCombo = false) { reveal(award(grade, fullCombo), true); },
    reset() { kit.store = {}; persist(); refreshBadge(); if (screenOpen()) renderAll(true); },
  };
})();
