/* ==========================================================================
   SONG SELECT - ENTER
   --------------------------------------------------------------------------
   Animasi masuk Pick a Song bertahap: header, kartu lagu tengah lalu samping,
   kemudian bar kartu member.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  if (!kit.ready) return;
  const {
    menu, HEADER_DONE, WAIT_CAP, DECODE_WAIT, HERO_DUR, SIDE_DUR, SIDE_DELAY, SIDE_STEP, SQ_AFTER,
    SQ_STEP, SQ_DECODE_WAIT, HARD_CAP, cardTimer, shown
  } = kit;
  Object.assign(kit, { clearMenuIn, orderHeader, armMenuIn, scheduleCards });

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
    kit.cardAnims.forEach(function (a) {
      a.cancel();
    });
    kit.cardAnims = [];
    kit.extras.forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    kit.extras = [];
    var hs = menu.querySelectorAll('.menu-header > *, #menu-left-btns > *');
    for (var j = 0; j < hs.length; j++) hs[j].style.removeProperty('--hi');
  }

  // Lepas class animasi panel kartu member di bawah (Squad Bar).
  // NOTE: class .sq-rise di #squad-bar TIDAK dilepas di sini (lihat catatan di app/styles/transitions/screen-transitions.css),
  // supaya animasi bawaan `sq-up` tidak aktif lagi dan panel tidak hilang lalu naik ulang.
  function cleanSquad() {
    clearTimeout(kit.squadTimer);
    clearTimeout(kit.squadLifeTimer);
    document.body.classList.remove('sq-hold');
    if (kit.sqObs) {
      kit.sqObs.disconnect();
      kit.sqObs = null;
    }
    var bar = document.getElementById('squad-bar');
    if (bar) {
      bar.classList.remove('sq-in');
      var cells = bar.querySelectorAll('.sq-cell');
      for (var i = 0; i < cells.length; i++) cells[i].style.removeProperty('--ci');
    }
    if (kit.girlAnim) {
      try {
        kit.girlAnim.cancel();
      } catch (err) {}
      kit.girlAnim = null;
    }
  }

  // Bersihkan semua class/timer animasi masuk (dipanggil saat dibatalkan).
  function clearMenuIn() {
    kit.runId++;
    clearTimeout(cardTimer);
    clearTimeout(kit.cleanTimer);
    clearTimeout(kit.capTimer);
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
    kit.cardAnims.push(a);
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
    kit.extras.push(glint);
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
    if (id !== kit.runId) return;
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
      if (fired || id !== kit.runId) return;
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
          if (id !== kit.runId) return;
          kit.cardAnims.forEach(function (a) {
            a.play();
          });
          kit.cleanTimer = setTimeout(function () {
            if (id === kit.runId) cleanCards();
          }, last + SIDE_DUR + 300);
          // Tahap 4: panel kartu member di bawah menyusul
          kit.squadTimer = setTimeout(function () {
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
    if (id !== kit.runId) return;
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
      if (id !== kit.runId) return;
      var cells = bar.querySelectorAll('.sq-cell');
      for (var c = 0; c < cells.length; c++) cells[c].style.setProperty('--ci', String(c));
      document.body.classList.remove('sq-hold'); // tampil di frame yang sama dengan mulai animasi
      // Kalau kartu member dibuat ulang saat animasi (mis. ganti lagu terpilih), kartu baru langsung
      // tampil biasa -> animasi tidak terulang / tidak "patah".
      var sqGrid = bar.querySelector('.sq-grid');
      if (sqGrid && window.MutationObserver) {
        if (kit.sqObs) kit.sqObs.disconnect();
        kit.sqObs = new MutationObserver(function (muts) {
          for (var m = 0; m < muts.length; m++) {
            var added = muts[m].addedNodes;
            for (var n = 0; n < added.length; n++) {
              if (added[n].nodeType === 1) added[n].style.animation = 'none';
            }
          }
        });
        kit.sqObs.observe(sqGrid, { childList: true });
      }
      bar.classList.add('sq-rise', 'sq-in');
      var girl = document.getElementById('squad-girl');
      if (girl && girl.animate && girl.style.display !== 'none') {
        try {
          kit.girlAnim = girl.animate(
            [{ transform: 'translateY(100%)' }, { transform: 'none' }],
            { duration: 700, delay: 220, easing: 'cubic-bezier(0.22, 1.15, 0.36, 1)', fill: 'backwards' }
          );
        } catch (err) {}
      }
      clearTimeout(kit.squadLifeTimer);
      kit.squadLifeTimer = setTimeout(function () {
        if (id !== kit.runId) return;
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
    var id = kit.runId;
    menu.classList.add('mn-in', 'mn-hold');
    document.body.classList.add('sq-hold'); // panel kartu bawah ditahan sampai kartu lagu selesai
    var oldBar = document.getElementById('squad-bar');
    if (oldBar) oldBar.classList.remove('sq-rise'); // aman: panel sedang tidak tampil (layar judul)

    // pengaman mutlak: daftar lagu tidak boleh tertahan selamanya
    kit.capTimer = setTimeout(function () {
      if (id !== kit.runId) return;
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
      if (id !== kit.runId) return;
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
    // 2 frame dulu supaya layout + initCarousel (memusatkan kartu terpilih) milik engine (app/game/engine) selesai
    requestAnimationFrame(function () {
      requestAnimationFrame(tick);
    });
  }
})();
