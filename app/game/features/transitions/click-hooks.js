/* ==========================================================================
   CLICK HOOKS
   --------------------------------------------------------------------------
   Pemasangan transisi ke klik tombol (fase capture dan bubble) serta alur
   pemain baru (PLAY -> pilih oshi).
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  if (!kit.ready) return;
  const {
    main, menu, shown, makeGhost, dropGhost, clearMenuIn, orderHeader, armMenuIn, scheduleCards,
    dropBackGhosts, snapshotSquad, snapshotLayout, playBack, playTitleExit, flushClose, closeOverlay
  } = kit;

  // ------------------------------------------------------------------
  // Pemasangan ke klik tombol
  // ------------------------------------------------------------------
  // PENTING: pengecekan "layar sudah pindah atau belum" TIDAK BOLEH memakai Promise/microtask.
  // Microtask berjalan tepat setelah listener capture ini selesai, yaitu SEBELUM handler click
  // milik engine (app/game/engine) dipanggil -> layar belum pindah -> animasi langsung dibatalkan (bug sebelumnya).
  // Karena itu pengecekan dilakukan di listener fase bubble (jalan SETELAH handler engine (app/game/engine),
  // masih di event yang sama sehingga tidak ada frame yang terlewat), dengan setTimeout sebagai cadangan.
  // ------------------------------------------------------------------
  // Pemain baru: PLAY -> layar PILIH OSHI (bukan langsung Pick a Song)
  // Kertas judul tetap jatuh seperti biasa, tetapi menu lagu DITAHAN (body.op-first) dan
  // layar oshi mekar dari tombol play (lihat pickOshi di features/shop). Menu lagu baru masuk
  // dengan animasi lengkapnya setelah oshi dipilih DAN starter pack selesai dibuka.
  // ------------------------------------------------------------------
  var firstTimer = 0;

  function needsOshiIntro() {
    try {
      return !!(
        window.Packs && Packs.needsStarter && Packs.needsStarter() &&
        window.Shop && Shop.pickOshi && Shop.getOshi && !Shop.getOshi() &&
        !document.querySelector('.oshi-pick')
      );
    } catch (err) {
      return false;
    }
  }

  function endFirst(animate) {
    clearInterval(firstTimer);
    firstTimer = 0;
    if (!document.body.classList.contains('op-first')) return;
    if (!animate || !shown(menu)) {
      document.body.classList.remove('op-first');
      return;
    }
    var t0 = performance.now();
    var id = armMenuIn(t0); // header + daftar lagu ditahan dulu (mn-hold, sq-hold)...
    document.body.classList.remove('op-first'); // ...baru menu dibuka, di frame yang sama
    orderHeader();
    scheduleCards(id, t0);
  }

  // Tunggu sampai layar oshi dan starter pack sudah tidak ada, lalu jalankan masuknya menu lagu.
  function waitFirst() {
    clearInterval(firstTimer);
    var begun = performance.now();
    var saw = false;
    firstTimer = setInterval(function () {
      var busy = document.querySelector('.oshi-pick') || document.getElementById('pack-overlay');
      if (busy) saw = true;
      var el = performance.now() - begun;
      if (busy || el < 900 || (!saw && el < 2500)) return;
      endFirst(true);
    }, 120);
  }

  var pending = null;

  function finishPending() {
    var p = pending;
    if (!p) return;
    pending = null;
    if (p.kind === 'play') {
      window.__oshiIntro = null; // sudah dipakai (atau tidak dipakai) oleh features/packs
      // layar belum pindah (game menolak / ada overlay) -> batalkan supaya tidak ada "kedip"
      if (shown(main) || !shown(menu)) {
        dropGhost(p.ghost);
        clearMenuIn();
        if (p.first) endFirst(false);
        return;
      }
      kit.mainGhost = p.ghost;
      playTitleExit(p.ghost);
      if (p.first) {
        waitFirst();
        return;
      }
      orderHeader();
      scheduleCards(p.id, p.t0);
    } else {
      if (shown(menu) || !shown(main)) {
        dropGhost(p.ghost);
        return;
      }
      var timing = playBack(p.ghost, p.squad, p.layout);
      kit.backGhosts.push(p.ghost);
      // intro layar judul menunggu sampai daftar lagu hampir hilang
      main.style.setProperty('--mm-off', (timing.listAt + 420) / 1000 + 's');
      kit.backTimer = setTimeout(dropBackGhosts, timing.total + 80);
    }
  }

  // Capture phase: jalan SEBELUM handler click milik engine (app/game/engine),
  // jadi layar lama masih utuh saat disalin.
  document.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (pending) finishPending();

      // ---- MY CARDS / SHOP -> Pick a Song ----
      var backBtn = t.closest('#cards-back-btn, .sh-back');
      if (backBtn) {
        var isCards = backBtn.id === 'cards-back-btn';
        var screen = isCards ? document.getElementById('cards-screen') : backBtn.closest('.sh-screen');
        var api = isCards ? window.Cards : window.Shop;
        if (!screen || !screen.animate || !api || !window.showSongSelect) return; // biarkan cara asli
        e.stopPropagation(); // handler asli diganti; suara klik tetap berbunyi
        if (!kit.closing) closeOverlay(screen, isCards);
        return;
      }
      if (t.closest('#my-cards-btn, #shop-btn')) {
        flushClose();
        return;
      }

      // ---- Title -> Pick a Song ----
      if (t.closest('#play-btn')) {
        if (!shown(main)) return;
        main.classList.remove('mm-first'); // intro pertama sudah lewat
        var t0 = performance.now();
        var first = needsOshiIntro();
        var pbr = null;
        if (first) {
          var pb = main.querySelector('#play-btn');
          pbr = pb ? pb.getBoundingClientRect() : null;
        }
        dropBackGhosts();
        menu.style.removeProperty('--hd');
        var gm = makeGhost(main, 'main');
        main.style.removeProperty('--mm-off');
        if (first) {
          // kertas judul jatuh DI ATAS layar oshi yang sedang mekar
          gm.style.zIndex = '1550';
          window.__oshiIntro = {
            x: pbr ? pbr.left + pbr.width / 2 : window.innerWidth / 2,
            y: pbr ? pbr.top + pbr.height / 2 : window.innerHeight / 2,
            t0: t0
          };
          clearMenuIn();
          document.body.classList.add('op-first');
          pending = { kind: 'play', ghost: gm, first: true, t0: t0 };
          setTimeout(finishPending, 0);
          return;
        }
        var id = armMenuIn(t0);
        pending = { kind: 'play', ghost: gm, id: id, t0: t0 };
        setTimeout(finishPending, 0);
        return;
      }

      // ---- Pick a Song -> Title ----
      if (t.closest('#back-to-main-btn')) {
        if (!shown(menu)) return;
        endFirst(false);
        dropBackGhosts();
        dropGhost(kit.mainGhost);
        var layout = snapshotLayout();
        var squad = snapshotSquad();
        clearMenuIn();
        var gb = makeGhost(menu, 'menu');
        pending = { kind: 'back', ghost: gb, squad: squad, layout: layout };
        setTimeout(finishPending, 0);
      }
    },
    true
  );

  // Bubble phase: jalan SETELAH handler engine (app/game/engine) (layar sudah berpindah).
  document.addEventListener('click', finishPending, false);
})();
