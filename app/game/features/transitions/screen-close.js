/* ==========================================================================
   SCREEN CLOSE (MY CARDS / SHOP)
   --------------------------------------------------------------------------
   Animasi menutup My Cards dan Card Shop kembali ke Pick a Song.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  if (!kit.ready) return;
  const { menu, orderHeader, armMenuIn, scheduleCards } = kit;
  Object.assign(kit, { flushClose, closeOverlay });

  // ------------------------------------------------------------------
  // Tutup MY CARDS / CARD SHOP.
  // Supaya tidak lag: (1) isi layar dianimasikan keluar dulu (hanya beberapa wadah besar),
  // (2) BARU kerja berat (render kartu member) dijalankan saat tidak ada yang bergerak,
  // (3) menu lagu masuk bertahap seperti biasa.
  // ------------------------------------------------------------------
  kit.closing = false;
  var closeCleanup = null;

  function flushClose() {
    if (closeCleanup) closeCleanup();
  }

  function closeOverlay(screen, isCards) {
    flushClose();
    kit.closing = true;
    var anims = [];
    var gone = 'cubic-bezier(0.55, 0, 0.8, 0.35)';
    var back = 'cubic-bezier(0.5, -0.4, 0.75, 0.2)'; // sedikit ancang-ancang

    function out(sel, to, delay, duration, easing, origin) {
      Array.prototype.forEach.call(screen.querySelectorAll(sel), function (el, i) {
        if (origin) el.style.transformOrigin = origin;
        var end = { translate: to.t || '0 0', scale: to.s || '1', rotate: to.r || '0deg', opacity: 0 };
        var a = el.animate(
          [{ translate: '0 0', scale: '1', rotate: '0deg', opacity: getComputedStyle(el).opacity }, end],
          { delay: delay + i * 55, duration: duration, easing: easing || gone, fill: 'forwards' }
        );
        anims.push(a);
      });
    }

    screen.classList.remove('cs-enter', 'sh-enter');
    screen.classList.add('tr-closing');

    if (isCards) {
      out('#cards-legend', { t: '0 50px' }, 0, 240);
      out('#cards-sheet', { t: '0 75vh', r: '-4deg', s: '0.92' }, 40, 440, back);
      out('#cards-tabs', { t: '0 -30px', s: '0.94' }, 120, 260);
      out('.cards-header', { t: '0 -90px' }, 170, 300, back);
    } else {
      out('.sh-foot', { t: '0 50px' }, 0, 220);
      out('.sh-tile', { t: '0 60vh', r: '6deg', s: '0.85' }, 30, 360, back);
      out('.sh-sale, .sh-sign', { s: '0.4' }, 80, 240);
      out('.sh-awn-top, .sh-awn-fringe', { s: '1 0' }, 160, 280, gone, 'top center');
      out('.sh-head', { t: '0 -70px' }, 200, 280, back);
    }

    var finish = function () {
      if (!kit.closing) return;
      kit.closing = false;
      clearTimeout(safety);
      var id = armMenuIn();
      menu.style.setProperty('--hd', '0.08s');
      // fungsi yang sama dengan tombol BACK asli
      if (isCards) window.Cards.hideScreen();
      else window.Shop.hide();
      window.showSongSelect();
      orderHeader();
      scheduleCards(id);

      var timer = setTimeout(flushClose, 450); // layar lama sudah memudar
      closeCleanup = function () {
        closeCleanup = null;
        clearTimeout(timer);
        screen.classList.remove('tr-closing');
        anims.forEach(function (a) {
          a.cancel();
        });
      };
    };
    var safety = setTimeout(finish, 900);
    Promise.all(
      anims.map(function (a) {
        return a.finished;
      })
    ).then(finish, finish);
  }
})();
