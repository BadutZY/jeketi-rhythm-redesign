/* ==========================================================================
   STARTER ONBOARDING
   --------------------------------------------------------------------------
   Alur pemain baru: pilih oshi, kartu oshi gratis lalu Starter Pack.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PacksKit || (window.PacksKit = {});
  const { OSHI_GIFT_KEY, claimed, open } = kit;
  Object.assign(kit, { onFirstPlay });

  function giveOshiCard() {
    try {
      if (localStorage.getItem(OSHI_GIFT_KEY) === '1') return;
      const oshi = window.Shop && Shop.getOshi ? Shop.getOshi() : null;
      if (!oshi || !window.Cards) return;
      if (!Cards.give(oshi, 'C')) return;
      localStorage.setItem(OSHI_GIFT_KEY, '1');
      window.dispatchEvent(new CustomEvent('cards:change'));
    } catch (e) {  }
  }

  function onFirstPlay() {
    if (claimed()) return;
    // Pemain baru menekan PLAY: features/transitions menitipkan posisi tombol play + waktu klik,
    // supaya layar pilih oshi langsung tersambung dengan animasi keluar layar judul.
    const intro = window.__oshiIntro || null;
    window.__oshiIntro = null;
    if (intro && window.Shop && Shop.pickOshi && !Shop.getOshi()) {
      // starter pack dibuka di bawah layar oshi yang sedang memudar -> menyambung tanpa jeda
      Shop.pickOshi(() => { giveOshiCard(); if (!claimed()) open('starter'); }, { intro });
      return;
    }
    setTimeout(() => {
      if (claimed()) return;
      if (window.Shop && !Shop.getOshi()) Shop.pickOshi(() => { giveOshiCard(); setTimeout(() => open('starter'), 350); });
      else { giveOshiCard(); open('starter'); }
    }, 500);
  }
})();
