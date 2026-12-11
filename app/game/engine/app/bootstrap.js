/* ==========================================================================
   BOOTSTRAP
   --------------------------------------------------------------------------
   Menjalankan mesin game: bangun menu, tampilkan layar judul,
   dan beri tahu halaman induk saat sedang bermain.
   ========================================================================== */

buildMenu();
showMainMenu();

(function watchPlayMode() {
  let last = null;
  function sync() {
    const playing = game.style.display !== 'none';
    if (playing === last) return;
    last = playing;
    document.documentElement.classList.toggle('play-phone', playing);
    if (window.parent !== window) { try { window.parent.postMessage({ jeketi: 'play', on: playing }, '*'); } catch (e) {} }
  }
  new MutationObserver(sync).observe(game, { attributes: true, attributeFilter: ['style'] });
  sync();
})();
