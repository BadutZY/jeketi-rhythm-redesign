// Transisi layar: Title <-> Pick a Song.
// Tidak mengubah game.js. Script ini hanya "menumpang" pada klik tombol play / back:
//   - sebelum handler game jalan, layar yang akan hilang disalin jadi "ghost"
//     (diletakkan di atas) lalu dianimasikan keluar lewat CSS (intro-transitions.css)
//   - layar baru yang tampil di bawahnya ikut beranimasi masuk, jadi terasa menyambung.
// Animasi intro saat website baru dibuka 100% CSS (lihat class mm-in di GameShell.tsx).
//
// Masuk ke Pick a Song dibuat BERTAHAP supaya render kartu yang banyak tidak membuat patah:
//   1) header (BACK, OPTION, SORT, SHOP, judul, MY CARDS, DAILY, poin, CREDITS) turun dari atas
//   2) daftar lagu ditahan (visibility hidden) selama tahap 1
//   3) kartu tengah naik dengan pegas, lalu kartu lain keluar dari belakangnya (kipas)
//
// Pemain baru (belum punya oshi): PLAY -> kertas judul jatuh di atas layar PILIH OSHI yang mekar
// dari tombol play; menu lagu baru masuk setelah oshi dipilih + starter pack selesai.
(function () {
  'use strict';

  var main = document.getElementById('main-menu-screen');
  var menu = document.getElementById('menu-screen');
  if (!main || !menu) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) return;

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
  var cleanTimer = 0;
  var squadTimer = 0;
  var squadLifeTimer = 0;
  var girlAnim = null;
  var sqObs = null;
  var capTimer = 0;
  var runId = 0;
  var cardAnims = [];
  var extras = []; // elemen sementara (kilau sampul)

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

  // ------------------------------------------------------------------
  // Tahap masuk layar Pick a Song
  // ------------------------------------------------------------------

  // Lepas class animasi kartu lagu + header (kartu lagu sudah selesai naik).
  function cleanCards() {
    menu.classList.remove('mn-in', 'mn-hold');
    var rising = menu.querySelectorAll('.mn-rise');
    for (var i = 0; i < rising.length; i++) {
      rising[i].classList.remove('mn-rise');
    }
    cardAnims.forEach(function (a) {
      a.cancel();
    });
    cardAnims = [];
    extras.forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    extras = [];
    var hs = menu.querySelectorAll('.menu-header > *, #menu-left-btns > *');
    for (var j = 0; j < hs.length; j++) hs[j].style.removeProperty('--hi');
  }

  // Lepas class animasi panel kartu member di bawah (Squad Bar).
  // NOTE: class .sq-rise di #squad-bar TIDAK dilepas di sini (lihat catatan di intro-transitions.css),
  // supaya animasi bawaan `sq-up` tidak aktif lagi dan panel tidak hilang lalu naik ulang.
  function cleanSquad() {
    clearTimeout(squadTimer);
    clearTimeout(squadLifeTimer);
    document.body.classList.remove('sq-hold');
    if (sqObs) {
      sqObs.disconnect();
      sqObs = null;
    }
    var bar = document.getElementById('squad-bar');
    if (bar) {
      bar.classList.remove('sq-in');
      var cells = bar.querySelectorAll('.sq-cell');
      for (var i = 0; i < cells.length; i++) cells[i].style.removeProperty('--ci');
    }
    if (girlAnim) {
      try {
        girlAnim.cancel();
      } catch (err) {}
      girlAnim = null;
    }
  }

  // Bersihkan semua class/timer animasi masuk (dipanggil saat dibatalkan).
  function clearMenuIn() {
    runId++;
    clearTimeout(cardTimer);
    clearTimeout(cleanTimer);
    clearTimeout(capTimer);
    cleanCards();
    cleanSquad();
  }

  // Urutan tombol header: dari kiri ke kanan (BACK -> OPTION -> SORT -> SHOP -> judul -> ... -> CREDITS).
  // Elemen header ada yang dibuat script lain (poin, credits, sort), jadi urutan dibaca dari posisi layar.
  function orderHeader() {
    var items = [];
    var kids = menu.querySelectorAll('.menu-header > *');
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.id === 'menu-left-btns') {
        var sub = k.children;
        for (var s = 0; s < sub.length; s++) items.push(sub[s]);
      } else {
        items.push(k);
      }
    }
    var rows = [];
    for (var n = 0; n < items.length; n++) {
      var r = items[n].getBoundingClientRect();
      rows.push({ el: items[n], x: r.left + r.width / 2, y: r.top });
    }
    // dibaca semua dulu baru ditulis (satu kali layout saja)
    rows.sort(function (a, b) {
      return a.x - b.x;
    });
    for (var m = 0; m < rows.length; m++) rows[m].el.style.setProperty('--hi', String(m));
  }

  // Kurva pegas (0 -> 1). z = redaman: makin kecil makin memantul.
  function spring(z) {
    var w = 7 / z;
    var wd = w * Math.sqrt(1 - z * z);
    var out = [];
    for (var i = 0; i <= 48; i++) {
      var t = i / 48;
      var p = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
      out.push(i === 48 ? 1 : p);
    }
    return out;
  }

  // Buat animasi dalam keadaan pause; dijalankan serentak setelah browser selesai melukis.
  function prep(el, frames, opts) {
    if (!el) return;
    var a = el.animate(frames, opts);
    a.pause();
    cardAnims.push(a);
  }

  function fly(el, from, z, duration, delay) {
    var frames = spring(z).map(function (p) {
      var q = 1 - p;
      return {
        translate: from.x * q + 'px ' + from.y * q + 'px',
        scale: String(1 + (from.s - 1) * q),
        rotate: from.r * q + 'deg'
      };
    });
    prep(el, frames, { duration: duration, delay: delay, easing: 'linear', fill: 'backwards' });
    prep(el, [{ opacity: 0.001 }, { opacity: getComputedStyle(el).opacity }], {
      duration: 380,
      delay: delay,
      easing: 'cubic-bezier(0.33, 0, 0.2, 1)',
      fill: 'backwards'
    });
  }

  // Sentuhan akhir di kartu tengah: judul naik, tombol play "pop", satu kilau di sampul.
  function heroDetails(card) {
    prep(card.querySelector('.song-info'), [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], {
      duration: 560,
      delay: 240,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'backwards'
    });
    prep(card.querySelector('.card-play-btn'), [{ opacity: 0, scale: '0.3' }, { opacity: 1, scale: '1' }], {
      duration: 520,
      delay: 460,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fill: 'backwards'
    });
    var cover = card.querySelector('.song-cover');
    if (!cover) return;
    var glint = document.createElement('span');
    glint.className = 'mn-glint';
    glint.appendChild(document.createElement('i'));
    cover.appendChild(glint);
    extras.push(glint);
    prep(glint.firstChild, [{ translate: '-160% 0' }, { translate: '420% 0' }], {
      duration: 780,
      delay: 520,
      easing: 'cubic-bezier(0.45, 0, 0.25, 1)',
      fill: 'both'
    });
  }

  // Tunggu sampul selesai dimuat + di-decode supaya tidak "pop-in" di tengah animasi.
  function imageReady(img) {
    var loaded = img.complete
      ? Promise.resolve()
      : new Promise(function (res) {
          img.addEventListener('load', res, { once: true });
          img.addEventListener('error', res, { once: true });
        });
    return loaded.then(function () {
      return img.decode ? img.decode().catch(function () {}) : null;
    });
  }

  // Tahap 3: kartu tengah naik, kartu lain mengipas keluar dari belakangnya.
  function revealCards(id) {
    if (id !== runId) return;
    var grid = menu.querySelector('#song-grid');
    if (!grid || !shown(menu)) {
      clearMenuIn();
      return;
    }
    var cards = grid.querySelectorAll('.song-card');
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vis = [];
    var hero = null;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].getBoundingClientRect();
      if (r.right < -60 || r.left > vw + 60 || r.width < 4) continue;
      var item = { el: cards[i], x: r.left + r.width / 2, h: r.height };
      vis.push(item);
      if (!hero || Math.abs(item.x - vw / 2) < Math.abs(hero.x - vw / 2)) hero = item;
    }

    var fired = false;
    var go = function () {
      if (fired || id !== runId) return;
      fired = true;
      if (!shown(menu) || !hero || !hero.el.animate) {
        clearMenuIn();
        return;
      }
      var heroAt = vis.indexOf(hero);
      var last = 0;
      vis.forEach(function (c, n) {
        var k = n - heroAt;
        c.el.classList.add('mn-rise');
        if (!k) {
          fly(c.el, { x: 0, y: Math.min(90, c.h * 0.2), s: 0.82, r: 0 }, 0.74, HERO_DUR, 0);
          return;
        }
        var delay = SIDE_DELAY + (Math.abs(k) - 1) * SIDE_STEP;
        last = Math.max(last, delay);
        // mulai dari belakang kartu tengah, lalu meluncur ke tempatnya
        fly(c.el, { x: (hero.x - c.x) * 0.82, y: 26, s: 0.86, r: k > 0 ? -5 : 5 }, 0.86, SIDE_DUR, delay);
      });
      heroDetails(hero.el);
      menu.classList.remove('mn-hold'); // kartu masih transparan: dilukis dulu, belum bergerak

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (id !== runId) return;
          cardAnims.forEach(function (a) {
            a.play();
          });
          cleanTimer = setTimeout(function () {
            if (id === runId) cleanCards();
          }, last + SIDE_DUR + 300);
          // Tahap 4: panel kartu member di bawah menyusul
          squadTimer = setTimeout(function () {
            startSquad(id);
          }, last + SQ_AFTER);
        });
      });
    };

    var waits = [];
    vis.forEach(function (c) {
      var img = c.el.querySelector('.song-cover img');
      if (img) waits.push(imageReady(img));
    });
    Promise.all(waits).then(go, go);
    setTimeout(go, DECODE_WAIT);
  }

  // Tahap 4: panel bawah (BEST SCORE + kartu member) naik, kartu member masuk satu per satu.
  function startSquad(id) {
    if (id !== runId) return;
    var bar = document.getElementById('squad-bar');
    if (!bar || !bar.classList.contains('show') || !shown(menu)) {
      cleanSquad(); // panel tidak tampil (mis. ada overlay): cukup lepas penahan
      return;
    }
    // gambar kartu member di-decode dulu supaya tidak "pop-in"
    var imgs = bar.querySelectorAll('.sq-cell img');
    var waits = [];
    for (var i = 0; i < imgs.length && i < 40; i++) {
      if (imgs[i].complete && imgs[i].decode) waits.push(imgs[i].decode().catch(function () {}));
    }
    var fired = false;
    var go = function () {
      if (fired) return;
      fired = true;
      if (id !== runId) return;
      var cells = bar.querySelectorAll('.sq-cell');
      for (var c = 0; c < cells.length; c++) cells[c].style.setProperty('--ci', String(c));
      document.body.classList.remove('sq-hold'); // tampil di frame yang sama dengan mulai animasi
      // Kalau kartu member dibuat ulang saat animasi (mis. ganti lagu terpilih), kartu baru langsung
      // tampil biasa -> animasi tidak terulang / tidak "patah".
      var sqGrid = bar.querySelector('.sq-grid');
      if (sqGrid && window.MutationObserver) {
        if (sqObs) sqObs.disconnect();
        sqObs = new MutationObserver(function (muts) {
          for (var m = 0; m < muts.length; m++) {
            var added = muts[m].addedNodes;
            for (var n = 0; n < added.length; n++) {
              if (added[n].nodeType === 1) added[n].style.animation = 'none';
            }
          }
        });
        sqObs.observe(sqGrid, { childList: true });
      }
      bar.classList.add('sq-rise', 'sq-in');
      var girl = document.getElementById('squad-girl');
      if (girl && girl.animate && girl.style.display !== 'none') {
        try {
          girlAnim = girl.animate(
            [{ transform: 'translateY(100%)' }, { transform: 'none' }],
            { duration: 700, delay: 220, easing: 'cubic-bezier(0.22, 1.15, 0.36, 1)', fill: 'backwards' }
          );
        } catch (err) {}
      }
      clearTimeout(squadLifeTimer);
      squadLifeTimer = setTimeout(function () {
        if (id !== runId) return;
        cleanSquad();
      }, 160 + cells.length * SQ_STEP + 700);
    };
    if (!waits.length) {
      go();
      return;
    }
    Promise.all(waits).then(go, go);
    setTimeout(go, SQ_DECODE_WAIT);
  }

  function armMenuIn(t0) {
    clearMenuIn();
    var id = runId;
    menu.classList.add('mn-in', 'mn-hold');
    document.body.classList.add('sq-hold'); // panel kartu bawah ditahan sampai kartu lagu selesai
    var oldBar = document.getElementById('squad-bar');
    if (oldBar) oldBar.classList.remove('sq-rise'); // aman: panel sedang tidak tampil (layar judul)

    // pengaman mutlak: daftar lagu tidak boleh tertahan selamanya
    capTimer = setTimeout(function () {
      if (id !== runId) return;
      clearMenuIn();
    }, HARD_CAP);

    // Class .mn-in dilepas bersama class kartu di clearMenuIn() (setelah kartu terakhir selesai),
    // bukan dengan timer dari klik: kalau layar sedang berat animasi header bisa mulai terlambat.

    return id;
  }

  // Animasi header yang sedang berjalan (BACK, OPTION, SORT, SHOP, judul, ... CREDITS).
  function headerAnims() {
    if (!menu.getAnimations) return null;
    var all = menu.getAnimations({ subtree: true });
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var n = all[i].animationName;
      if (n === 'mn-drop' || n === 'mn-pick-in') out.push(all[i]);
    }
    return out;
  }

  // true bila semua animasi header sudah melewati HEADER_DONE dari total waktunya.
  function headerFinished(anims) {
    for (var i = 0; i < anims.length; i++) {
      var a = anims[i];
      if (a.playState === 'finished') continue;
      var end = a.effect.getComputedTiming().endTime;
      var cur = a.currentTime;
      if (cur === null || cur < end * HEADER_DONE) return false;
    }
    return true;
  }

  function scheduleCards(id, t0) {
    // Kartu menunggu animasi header BENAR-BENAR hampir selesai (bukan sekadar timer dari klik).
    // Saat layar berpindah, game mengerjakan banyak hal sehingga animasi header bisa mulai terlambat;
    // dengan memantau animasinya langsung, kartu selalu muncul paling akhir.
    var begun = performance.now();
    function tick() {
      if (id !== runId) return;
      var anims = headerAnims();
      var elapsed = performance.now() - begun;
      var ready;
      if (anims === null) {
        ready = elapsed > 1100; // browser lama tanpa getAnimations: pakai waktu saja
      } else if (!anims.length) {
        ready = elapsed > 120; // animasi header belum terdaftar / tidak ada
      } else {
        ready = headerFinished(anims);
      }
      if (ready || elapsed > WAIT_CAP) {
        revealCards(id);
        return;
      }
      requestAnimationFrame(tick);
    }
    // 2 frame dulu supaya layout + initCarousel (memusatkan kartu terpilih) milik game.js selesai
    requestAnimationFrame(function () {
      requestAnimationFrame(tick);
    });
  }

  // ------------------------------------------------------------------
  // Keluar (BACK): kartu member -> kotak panel -> daftar lagu + header
  // Semua digerakkan pada salinan (ghost), karena layar asli langsung disembunyikan game.
  // ------------------------------------------------------------------
  var backGhosts = [];
  var backTimer = 0;

  function dropBackGhosts() {
    clearTimeout(backTimer);
    backGhosts.forEach(dropGhost);
    backGhosts = [];
  }

  function out(el, frames, delay, duration, easing) {
    if (el && el.animate) el.animate(frames, { delay: delay, duration: duration, easing: easing || 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' });
  }

  // Dipanggil SEBELUM game.js menyembunyikan menu, jadi posisi masih utuh.
  function snapshotSquad() {
    var bar = document.getElementById('squad-bar');
    if (!bar || !bar.classList.contains('show') || document.body.classList.contains('sq-hold')) return null;
    var b = bar.cloneNode(true);
    b.classList.remove('sq-rise', 'sq-in');
    b.classList.add('sq-ghost');
    var girl = document.getElementById('squad-girl');
    var g = null;
    if (girl && girl.style.display !== 'none') {
      var cs = getComputedStyle(girl);
      g = girl.cloneNode(true);
      g.classList.add('sq-ghost');
      g.style.left = cs.left;
      g.style.bottom = cs.bottom;
      g.style.height = cs.height;
      g.style.zIndex = '91';
    }
    return { bar: b, girl: g };
  }

  // Posisi yang bergantung pada body.squad-on dibekukan supaya ghost menu tidak bergeser.
  function snapshotLayout() {
    var shop = document.getElementById('shop-btn');
    var mine = document.getElementById('my-cards-btn');
    return {
      pad: getComputedStyle(menu).paddingBottom,
      sqh: getComputedStyle(document.documentElement).getPropertyValue('--sq-h'),
      shop: shop ? getComputedStyle(shop).bottom : '',
      mine: mine ? getComputedStyle(mine).bottom : ''
    };
  }

  // Menjalankan urutan keluar. Mengembalikan lama total (ms) dan waktu daftar lagu mulai keluar.
  function playBack(ghost, squad, layout) {
    ghost.style.boxSizing = 'border-box';
    ghost.style.paddingBottom = layout.pad;
    ghost.style.setProperty('--sq-h', layout.sqh);
    var shop = ghost.querySelector('#shop-btn');
    var mine = ghost.querySelector('#my-cards-btn');
    if (shop) shop.style.bottom = layout.shop;
    if (mine) mine.style.bottom = layout.mine;

    var listAt = 0;
    if (squad) {
      if (squad.girl) document.body.appendChild(squad.girl);
      document.body.appendChild(squad.bar);
      backGhosts.push(squad.bar);
      if (squad.girl) backGhosts.push(squad.girl);

      // 1) kartu member jatuh satu per satu, KANAN -> KIRI (diurutkan dari posisi di layar)
      var cells = Array.prototype.slice.call(squad.bar.querySelectorAll('.sq-cell')).sort(function (a, b) {
        return b.getBoundingClientRect().left - a.getBoundingClientRect().left;
      });
      var step = Math.min(45, 360 / Math.max(1, cells.length - 1));
      for (var i = 0; i < cells.length; i++) {
        out(cells[i], [
          { translate: '0 0', rotate: '0deg', opacity: 1 },
          { translate: '0 -12px', rotate: '2deg', opacity: 1, offset: 0.28 },
          { translate: '0 130%', rotate: '-6deg', opacity: 0 }
        ], i * step, 340, 'cubic-bezier(0.45, 0, 0.7, 0.4)');
      }
      var cellsEnd = Math.max(0, cells.length - 1) * step + 340;
      Array.prototype.forEach.call(squad.bar.querySelectorAll('.sq-best, .sq-cap, .sq-tag'), function (n) {
        out(n, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '0.9' }], cellsEnd - 220, 220);
      });

      // 2) kotak penampung turun setelah kartu habis
      var boxAt = cellsEnd - 60;
      out(squad.girl, [{ translate: '0 0' }, { translate: '0 130%' }], boxAt - 80, 380, 'cubic-bezier(0.5, -0.35, 0.75, 0)');
      out(squad.bar, [{ translate: '0 0' }, { translate: '0 125%' }], boxAt, 400, 'cubic-bezier(0.5, -0.3, 0.75, 0)');
      listAt = boxAt + 250;
    }

    // 3) daftar lagu: kartu samping berkumpul ke belakang kartu tengah, lalu kartu tengah turun
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vis = [];
    var hero = null;
    Array.prototype.forEach.call(ghost.querySelectorAll('.song-card'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.right < -60 || r.left > vw + 60 || r.width < 4) return;
      var item = { el: el, x: r.left + r.width / 2, o: getComputedStyle(el).opacity };
      vis.push(item);
      if (!hero || Math.abs(item.x - vw / 2) < Math.abs(hero.x - vw / 2)) hero = item;
    });
    var heroAt = vis.indexOf(hero);
    var far = 1;
    vis.forEach(function (c, n) {
      far = Math.max(far, Math.abs(n - heroAt));
    });
    vis.forEach(function (c, n) {
      var k = n - heroAt;
      if (!k) return;
      var delay = listAt + (far - Math.abs(k)) * 70;
      out(c.el, [
        { translate: '0 0', scale: '1', rotate: '0deg' },
        { translate: (hero.x - c.x) * 0.82 + 'px 24px', scale: '0.84', rotate: (k > 0 ? -5 : 5) + 'deg' }
      ], delay, 420, 'cubic-bezier(0.55, 0, 0.7, 0.3)');
      out(c.el, [{ opacity: c.o }, { opacity: 0 }], delay + 140, 280);
    });
    var heroDelay = listAt + (far - 1) * 70 + 230;
    if (hero) {
      out(hero.el, [{ translate: '0 0', scale: '1' }, { translate: '0 90px', scale: '0.8' }], heroDelay, 420, 'cubic-bezier(0.5, -0.5, 0.75, 0)');
      out(hero.el, [{ opacity: hero.o }, { opacity: 0 }], heroDelay + 180, 240);
    }

    // header naik bersamaan dengan kartu tengah
    var heads = ghost.querySelectorAll('.menu-header > :not(#menu-left-btns), #menu-left-btns > *');
    for (var h = 0; h < heads.length; h++) {
      out(heads[h], [{ translate: '0 0', opacity: 1 }, { translate: '0 -60px', opacity: 0 }], listAt + 160 + h * 25, 340, 'cubic-bezier(0.5, -0.4, 0.75, 0)');
    }

    return { listAt: listAt, total: Math.max(heroDelay + 420, listAt + 160 + heads.length * 25 + 340) };
  }

  // ------------------------------------------------------------------
  // Keluar layar judul (PLAY): kebalikan dari intro.
  // tombol ditekan + confetti -> judul meloncat -> pin kiri lepas, kertas berayun
  // di pin kanan -> pin kanan lepas, kertas jatuh.
  // ------------------------------------------------------------------
  var mainGhost = null;

  function playTitleExit(ghost) {
    var paper = ghost.querySelector('.desk-paper');
    if (!paper || !paper.animate) return;
    var btn = ghost.querySelector('#play-btn');
    var left = ghost.querySelector('.pin-tl');
    var right = ghost.querySelector('.pin-tr');
    // ukur semua dulu sebelum ada yang bergerak
    var pr = paper.getBoundingClientRect();
    var br = btn ? btn.getBoundingClientRect() : pr;
    var nr = right ? right.getBoundingClientRect() : pr;
    var dx = nr.left + nr.width / 2 - (pr.left + pr.width / 2);
    var dy = nr.top + nr.height / 2 - (pr.top + pr.height / 2);

    function run(el, frames, delay, duration, easing) {
      if (el) el.animate(frames, { delay: delay, duration: duration, easing: easing || 'ease-in-out', fill: 'both' });
    }

    run(btn, [
      { scale: '1', opacity: 1 },
      { scale: '0.8', opacity: 1, offset: 0.25 },
      { scale: '1.22', opacity: 1, offset: 0.6 },
      { scale: '0.2', opacity: 0 }
    ], 0, 440);
    run(ghost.querySelector('#title-gif'), [
      { translate: '0 0', scale: '1', rotate: '0deg', opacity: 1 },
      { translate: '0 14px', scale: '1.06 0.92', rotate: '0deg', opacity: 1, offset: 0.28 },
      { translate: '0 -110px', scale: '0.9 1.1', rotate: '3deg', opacity: 0 }
    ], 80, 480);
    run(ghost.querySelector('.credit'), [{ translate: '0 0', opacity: 1 }, { translate: '0 18px', opacity: 0 }], 60, 260, 'ease-in');

    function popPin(pin, side, delay) {
      run(pin, [
        { translate: '0 0', scale: '1', rotate: '0deg', opacity: 1 },
        { translate: side * 16 + 'px -38px', scale: '1.35', rotate: side * 60 + 'deg', opacity: 1, offset: 0.4 },
        { translate: side * 55 + 'px 120px', scale: '0.8', rotate: side * 200 + 'deg', opacity: 0 }
      ], delay, 520, 'cubic-bezier(0.35, 0, 0.65, 1)');
    }
    popPin(left, -1, 250);
    popPin(right, 1, 700);

    // Kertas: berayun dengan poros di pin kanan, lalu jatuh.
    // Poros dihitung lewat translate supaya transform bawaan kertas tidak melompat.
    var T = 1230;
    var vh = window.innerHeight;
    function pose(ms, deg, fall, opacity) {
      var a = (deg * Math.PI) / 180;
      var x = dx - (dx * Math.cos(a) - dy * Math.sin(a));
      var y = dy - (dx * Math.sin(a) + dy * Math.cos(a)) + fall;
      return { offset: ms / T, translate: x + 'px ' + y + 'px', rotate: deg + 'deg', opacity: opacity };
    }
    var frames = [pose(0, 0, 0, 1), pose(270, 0, 0, 1)];
    // ayunan: dipercepat gravitasi, lewat sedikit, lalu memantul balik
    [[360, -2.5], [450, -8], [540, -13.5], [630, -11], [700, -10]].forEach(function (k) {
      frames.push(pose(k[0], k[1], 0, 1));
    });
    // jatuh bebas
    for (var i = 1; i <= 6; i++) {
      var t = i / 6;
      frames.push(pose(700 + t * 530, -10 - 14 * t, vh * 1.15 * t * t, i < 5 ? 1 : i === 5 ? 0.7 : 0));
    }
    run(paper, frames, 0, T, 'linear');

    // confetti dari tombol play, warna mengikuti huruf judul
    var colors = ['#ff5cb8', '#ff8a14', '#ffdc14', '#14b45a', '#2b9bea', '#d58be6'];
    var cx = br.left + br.width / 2;
    var cy = br.top + br.height / 2;
    for (var n = 0; n < 22; n++) {
      var bit = document.createElement('i');
      var ang = (n / 22) * Math.PI * 2;
      var dist = 110 + (n % 4) * 45;
      var x = Math.cos(ang) * dist * 1.5;
      var y = Math.sin(ang) * dist;
      bit.className = 'tr-bit' + (n % 3 === 0 ? ' tr-star' : '');
      bit.style.left = cx + 'px';
      bit.style.top = cy + 'px';
      bit.style.background = colors[n % colors.length];
      ghost.appendChild(bit);
      run(bit, [
        { translate: '0 0', scale: '0.3', rotate: '0deg', opacity: 1 },
        { translate: x + 'px ' + (y - 30) + 'px', scale: '1.15', rotate: 180 + n * 20 + 'deg', opacity: 1, offset: 0.55 },
        { translate: x * 1.15 + 'px ' + (y + 90) + 'px', scale: '0.5', rotate: 360 + n * 30 + 'deg', opacity: 0 }
      ], 100, 760 + (n % 3) * 90, 'cubic-bezier(0.2, 0.7, 0.4, 1)');
    }
  }

  // ------------------------------------------------------------------
  // Tutup MY CARDS / CARD SHOP.
  // Supaya tidak lag: (1) isi layar dianimasikan keluar dulu (hanya beberapa wadah besar),
  // (2) BARU kerja berat (render kartu member) dijalankan saat tidak ada yang bergerak,
  // (3) menu lagu masuk bertahap seperti biasa.
  // ------------------------------------------------------------------
  var closing = false;
  var closeCleanup = null;

  function flushClose() {
    if (closeCleanup) closeCleanup();
  }

  function closeOverlay(screen, isCards) {
    flushClose();
    closing = true;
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
      if (!closing) return;
      closing = false;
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

  // ------------------------------------------------------------------
  // DAILY + CREDITS: layar membuka melingkar dari tombolnya, isi jatuh bertahap;
  // saat ditutup isi keluar dulu lalu lingkaran menyusut kembali ke tombol.
  // ------------------------------------------------------------------
  var OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var POP = 'cubic-bezier(0.34, 1.5, 0.64, 1)';
  var OV = {
    daily: {
      id: 'daily-screen',
      btn: 'daily-btn',
      // [selector, dari, jeda, durasi, jeda antar elemen, easing]
      parts: [
        ['.dy-head', { t: '0 -80px' }, 120, 520, 0, OUT],
        ['.dy-left', { t: '-60px -45vh', r: '-9deg' }, 160, 760, 0, POP],
        ['.dy-right', { t: '60px -45vh', r: '9deg' }, 250, 760, 0, POP],
        ['.dy-day', { s: '0.3', r: '-14deg' }, 440, 460, 55, POP],
        ['.dy-feat, .dy-m, .dy-bonus', { t: '70px 0', s: '0.94' }, 470, 520, 75, OUT],
        ['.dy-streak, .dy-checkin-btn', { t: '0 26px' }, 560, 480, 160, POP],
        ['.dy-bar i', { s: '0 1' }, 800, 700, 60, OUT]
      ]
    },
    credits: {
      id: 'credits-screen',
      btn: 'credits-btn',
      parts: [
        ['.cr-head', { t: '0 -80px' }, 120, 520, 0, OUT],
        ['.cr-paper', { t: '0 -75vh', r: '-10deg' }, 150, 820, 0, POP],
        ['.cr-gif', { s: '0.4', r: '8deg' }, 480, 600, 0, POP],
        ['.cr-neru', { t: '-120px 60px', r: '-10deg' }, 420, 700, 0, POP],
        ['.cr-nata', { t: '0 110%' }, 560, 650, 0, POP],
        ['.cr-ent-wrap, .cr-orig-wrap, .cr-neru-top, .cr-nata-wrap', { s: '0.3', t: '0 20px' }, 640, 500, 90, POP]
      ]
    }
  };
  var ovBusy = false;
  var ovAnims = [];
  // Pengaturan animasi TUTUP (ms). Naikkan angkanya kalau mau lebih lambat lagi, turunkan kalau mau lebih cepat.
  var OV_LAST = 640; // jeda mulai bagian yang paling akhir muncul (dipakai untuk membalik urutan keluar)
  var OV_SHRINK_DELAY = 640; // lingkaran mulai menyusut setelah isi hampir semua keluar
  var OV_SHRINK_DUR = 820; // lama lingkaran menyusut kembali ke tombol

  function ovStop() {
    ovAnims.forEach(function (a) {
      a.cancel();
    });
    ovAnims = [];
  }

  function ovCircle(o, screen) {
    var b = document.getElementById(o.btn);
    var r = b ? b.getBoundingClientRect() : { left: window.innerWidth, top: 0, width: 0, height: 0 };
    var x = r.left + r.width / 2;
    var y = r.top + r.height / 2;
    var max = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 20;
    var at = ' at ' + x + 'px ' + y + 'px)';
    return { small: 'circle(0px' + at, big: 'circle(' + max + 'px' + at };
  }

  // Jalankan setiap bagian; opening = masuk, selain itu keluar (urutan dibalik, lebih cepat).
  function ovParts(o, screen, opening) {
    o.parts.forEach(function (p) {
      var from = p[1];
      Array.prototype.forEach.call(screen.querySelectorAll(p[0]), function (el, i) {
        var rest = { translate: '0 0', scale: '1', rotate: '0deg', opacity: getComputedStyle(el).opacity };
        var away = { translate: from.t || '0 0', scale: from.s || '1', rotate: from.r || '0deg', opacity: 0 };
        if (opening) {
          ovAnims.push(el.animate([away, rest], { delay: p[2] + i * p[4], duration: p[3], easing: p[5], fill: 'backwards' }));
        } else if (p[0] !== '.dy-bar i') {
          // Keluar PELAN & berurutan: bagian yang muncul paling akhir pergi lebih dulu (urutan dibalik),
          // tiap elemen diberi jeda, durasi lebih panjang. Header pergi paling akhir sebelum lingkaran menyusut.
          ovAnims.push(
            el.animate([rest, away], {
              delay: Math.max(0, OV_LAST - p[2]) * 0.5 + i * (p[0] === '.dy-day' ? 38 : 48),
              duration: 480,
              easing: 'cubic-bezier(0.5, -0.3, 0.75, 0.3)',
              fill: 'forwards'
            })
          );
        }
      });
    });
  }

  function ovOpen(o) {
    var screen = document.getElementById(o.id);
    if (!screen || !screen.animate || !screen.classList.contains('show')) return;
    ovStop();
    ovBusy = false;
    screen.classList.remove('tr-ov-closing');
    var c = ovCircle(o, screen);
    ovAnims.push(screen.animate([{ clipPath: c.small }, { clipPath: c.big }], { duration: 560, easing: 'cubic-bezier(0.6, 0, 0.25, 1)', fill: 'backwards' }));
    ovParts(o, screen, true);
  }

  function ovClose(o, done) {
    var screen = document.getElementById(o.id);
    if (ovBusy) return;
    ovBusy = true;
    ovStop();
    screen.classList.add('tr-ov-closing');
    ovParts(o, screen, false);
    var c = ovCircle(o, screen);
    var shrink = screen.animate([{ clipPath: c.big }, { clipPath: c.small }], { delay: OV_SHRINK_DELAY, duration: OV_SHRINK_DUR, easing: 'cubic-bezier(0.65, 0, 0.3, 1)', fill: 'both' });
    ovAnims.push(shrink);
    var finished = false;
    var end = function () {
      if (finished || !ovBusy) return;
      finished = true;
      done(screen);
      screen.classList.remove('tr-ov-closing');
      ovStop();
      ovBusy = false;
    };
    shrink.finished.then(end, end);
    setTimeout(end, OV_SHRINK_DELAY + OV_SHRINK_DUR + 500);
  }

  function hideDaily() {
    window.Daily.hide();
  }
  function hideCredits(screen) {
    screen.classList.remove('show');
  }

  window.addEventListener(
    'click',
    function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var go = t.closest('.dy-go');
      if (t.closest('.dy-back') || go) {
        if (!window.Daily) return;
        e.stopPropagation();
        var song = go && go.dataset.id;
        ovClose(OV.daily, function () {
          hideDaily();
          if (song) window.dispatchEvent(new CustomEvent('daily:goto', { detail: { id: song } }));
        });
        // suara klik tetap dibunyikan walau handler asli diganti
        if (window.playUiFor) window.playUiFor(t);
      } else if (t.closest('.cr-back')) {
        e.stopPropagation();
        ovClose(OV.credits, hideCredits);
        if (window.playUiFor) window.playUiFor(t);
      }
    },
    true
  );

  window.addEventListener(
    'keydown',
    function (e) {
      if (e.code !== 'Escape' || document.getElementById('pack-overlay')) return;
      ['daily', 'credits'].forEach(function (name) {
        var screen = document.getElementById(OV[name].id);
        if (!screen || !screen.classList.contains('show')) return;
        e.preventDefault();
        e.stopPropagation();
        ovClose(OV[name], name === 'daily' ? hideDaily : hideCredits);
      });
    },
    true
  );

  // bubble: jalan setelah daily.js / credits.js menampilkan layarnya
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#daily-btn')) ovOpen(OV.daily);
    else if (t.closest('#credits-btn')) ovOpen(OV.credits);
  });

  // ------------------------------------------------------------------
  // Pemasangan ke klik tombol
  // ------------------------------------------------------------------
  // PENTING: pengecekan "layar sudah pindah atau belum" TIDAK BOLEH memakai Promise/microtask.
  // Microtask berjalan tepat setelah listener capture ini selesai, yaitu SEBELUM handler click
  // milik game.js dipanggil -> layar belum pindah -> animasi langsung dibatalkan (bug sebelumnya).
  // Karena itu pengecekan dilakukan di listener fase bubble (jalan SETELAH handler game.js,
  // masih di event yang sama sehingga tidak ada frame yang terlewat), dengan setTimeout sebagai cadangan.
  // ------------------------------------------------------------------
  // Pemain baru: PLAY -> layar PILIH OSHI (bukan langsung Pick a Song)
  // Kertas judul tetap jatuh seperti biasa, tetapi menu lagu DITAHAN (body.op-first) dan
  // layar oshi mekar dari tombol play (lihat pickOshi di shop.js). Menu lagu baru masuk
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
      window.__oshiIntro = null; // sudah dipakai (atau tidak dipakai) oleh packs.js
      // layar belum pindah (game menolak / ada overlay) -> batalkan supaya tidak ada "kedip"
      if (shown(main) || !shown(menu)) {
        dropGhost(p.ghost);
        clearMenuIn();
        if (p.first) endFirst(false);
        return;
      }
      mainGhost = p.ghost;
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
      backGhosts.push(p.ghost);
      // intro layar judul menunggu sampai daftar lagu hampir hilang
      main.style.setProperty('--mm-off', (timing.listAt + 420) / 1000 + 's');
      backTimer = setTimeout(dropBackGhosts, timing.total + 80);
    }
  }

  // Capture phase: jalan SEBELUM handler click milik game.js,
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
        if (!closing) closeOverlay(screen, isCards);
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
        dropGhost(mainGhost);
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

  // Bubble phase: jalan SETELAH handler game.js (layar sudah berpindah).
  document.addEventListener('click', finishPending, false);
})();