/* ==========================================================================
   SCREEN TRANSITIONS - CORE
   --------------------------------------------------------------------------
   Pengaturan waktu animasi dan helper ghost (salinan layar yang dianimasikan).
   Transisi tidak mengubah logika game: hanya menumpang pada klik tombol.
   Nonaktif bila pemain memakai prefers-reduced-motion.
   State bersama antar file transisi disimpan di window.TransitionKit.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  Object.assign(kit, { shown, makeGhost, dropGhost });

  var main = document.getElementById('main-menu-screen');
  var menu = document.getElementById('menu-screen');
  if (!main || !menu) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) return;
  kit.ready = true;

  var GHOST_LIFE = 1300; // ms, sedikit lebih lama dari animasi keluar layar judul

  // ---- pengaturan waktu animasi masuk (ms, dihitung dari klik play) ----
  var HEADER_DONE = 0.52; // kartu mulai saat header sudah 52% (tumpang tindih supaya menyambung)
  var WAIT_CAP = 2400; //     batas maksimal menunggu header (ms), supaya kartu pasti tampil
  var DECODE_WAIT = 450; //   maksimal menunggu gambar sampul siap sebelum kartu muncul
  var HERO_DUR = 1000; //     lama animasi kartu tengah
  var SIDE_DUR = 1050; //     lama animasi kartu samping
  var SIDE_DELAY = 170; //    kartu samping mulai setelah kartu tengah
  var SIDE_STEP = 85; //      jeda tambahan tiap kartu yang makin jauh dari tengah
  var SQ_AFTER = 460; //      panel bawah mulai sekian ms setelah kartu terakhir mulai
  var SQ_STEP = 40; //        jeda antar kartu member di panel bawah (ms), harus sama dengan 0.04s di CSS
  var SQ_DECODE_WAIT = 260; // maksimal menunggu gambar kartu member siap
  var HARD_CAP = 6500; //     pengaman: apa pun yang terjadi, daftar lagu pasti ditampilkan

  var cardTimer = 0;
  kit.cleanTimer = 0;
  kit.squadTimer = 0;
  kit.squadLifeTimer = 0;
  kit.girlAnim = null;
  kit.sqObs = null;
  kit.capTimer = 0;
  kit.runId = 0;
  kit.cardAnims = [];
  kit.extras = []; // elemen sementara (kilau sampul)

  function shown(el) {
    return el.style.display !== 'none';
  }

  // Salin layar `src` menjadi overlay animasi. Mengembalikan elemen ghost.
  function makeGhost(src, kind) {
    var g = src.cloneNode(true);
    // id sengaja dibiarkan: CSS layar (#title-gif, #song-grid, dst) bergantung pada id.
    // Ghost ditaruh di akhir <body> sehingga getElementById tetap menemukan elemen asli lebih dulu.
    g.classList.remove('mm-in', 'mm-first', 'mn-in', 'mn-hold');
    g.classList.add('tr-ghost', kind === 'main' ? 'tr-ghost-main' : 'tr-ghost-menu');
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('inert', '');
    g.style.display = '';
    Array.prototype.forEach.call(g.querySelectorAll('.mm-sparkles, .mm-shine'), function (n) {
      n.parentNode.removeChild(n);
    });
    // sisa class animasi kartu tidak boleh ikut tersalin ke ghost
    Array.prototype.forEach.call(g.querySelectorAll('.mn-rise'), function (n) {
      n.classList.remove('mn-rise');
    });
    document.body.appendChild(g);

    // posisi scroll daftar lagu ikut disalin supaya tampilan ghost = tampilan asli
    var og = src.querySelector('#song-grid');
    var gg = g.querySelector('#song-grid');
    if (og && gg) {
      gg.style.scrollBehavior = 'auto';
      gg.style.scrollSnapType = 'none';
      gg.scrollLeft = og.scrollLeft;
      gg.scrollTop = og.scrollTop;
    }

    if (kind === 'main') {
      setTimeout(function () {
        dropGhost(g);
      }, GHOST_LIFE);
    }
    return g;
  }

  function dropGhost(g) {
    if (g && g.parentNode) g.parentNode.removeChild(g);
  }

  Object.assign(kit, {
    main, menu, HEADER_DONE, WAIT_CAP, DECODE_WAIT, HERO_DUR, SIDE_DUR, SIDE_DELAY, SIDE_STEP,
    SQ_AFTER, SQ_STEP, SQ_DECODE_WAIT, HARD_CAP, cardTimer
  });
})();
