// Transisi layar: Title <-> Pick a Song.
// Tidak mengubah game.js. Script ini hanya "menumpang" pada klik tombol play / back:
//   - sebelum handler game jalan, layar yang akan hilang disalin jadi "ghost"
//     (diletakkan di atas) lalu dianimasikan keluar lewat CSS (intro-transitions.css)
//   - layar baru yang tampil di bawahnya ikut beranimasi masuk, jadi terasa menyambung.
// Animasi intro saat website baru dibuka 100% CSS (lihat class mm-in di GameShell.tsx).
(function () {
  'use strict';

  var main = document.getElementById('main-menu-screen');
  var menu = document.getElementById('menu-screen');
  if (!main || !menu) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) return;

  var GHOST_LIFE = 950; // ms, sedikit lebih lama dari animasi terpanjang
  var MENU_IN_LIFE = 1900; // ms, class .mn-in dilepas setelah animasi masuk selesai
  var menuInTimer = 0;

  function shown(el) {
    return el.style.display !== 'none';
  }

  // Salin layar `src` menjadi overlay animasi. Mengembalikan elemen ghost.
  function makeGhost(src, kind) {
    var g = src.cloneNode(true);
    // id sengaja dibiarkan: CSS layar (#title-gif, #song-grid, dst) bergantung pada id.
    // Ghost ditaruh di akhir <body> sehingga getElementById tetap menemukan elemen asli lebih dulu.
    g.classList.remove('mm-in', 'mm-first', 'mn-in');
    g.classList.add('tr-ghost', kind === 'main' ? 'tr-ghost-main' : 'tr-ghost-menu');
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('inert', '');
    g.style.display = '';
    Array.prototype.forEach.call(g.querySelectorAll('.mm-sparkles, .mm-shine'), function (n) {
      n.parentNode.removeChild(n);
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

    setTimeout(function () {
      if (g.parentNode) g.parentNode.removeChild(g);
    }, GHOST_LIFE);
    return g;
  }

  function dropGhost(g) {
    if (g && g.parentNode) g.parentNode.removeChild(g);
  }

  function armMenuIn() {
    menu.classList.add('mn-in');
    clearTimeout(menuInTimer);
    menuInTimer = setTimeout(function () {
      menu.classList.remove('mn-in');
    }, MENU_IN_LIFE);
  }

  function disarmMenuIn() {
    clearTimeout(menuInTimer);
    menu.classList.remove('mn-in');
  }

  // Capture phase: jalan SEBELUM handler click milik game.js,
  // jadi layar lama masih utuh saat disalin.
  document.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      // ---- Title -> Pick a Song ----
      if (t.closest('#play-btn')) {
        if (!shown(main)) return;
        main.classList.remove('mm-first'); // intro pertama sudah lewat
        var gm = makeGhost(main, 'main');
        armMenuIn();
        // Jika ternyata game tidak pindah layar, batalkan supaya tidak ada "kedip".
        Promise.resolve().then(function () {
          if (shown(main) || !shown(menu)) {
            dropGhost(gm);
            disarmMenuIn();
          }
        });
        return;
      }

      // ---- Pick a Song -> Title ----
      if (t.closest('#back-to-main-btn')) {
        if (!shown(menu)) return;
        disarmMenuIn();
        var gb = makeGhost(menu, 'menu');
        // Layar judul tampil via display:'' (game.js) -> animasi CSS-nya otomatis mulai dari awal.
        Promise.resolve().then(function () {
          if (shown(menu) || !shown(main)) dropGhost(gb);
        });
      }
    },
    true
  );
})();