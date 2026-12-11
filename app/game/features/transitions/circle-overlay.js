/* ==========================================================================
   CIRCLE OVERLAY (DAILY / CREDITS)
   --------------------------------------------------------------------------
   Layar Daily dan Credits membuka melingkar dari tombolnya dan menutup kembali.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  if (!kit.ready) return;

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

  // bubble: jalan setelah features/daily / features/credits menampilkan layarnya
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#daily-btn')) ovOpen(OV.daily);
    else if (t.closest('#credits-btn')) ovOpen(OV.credits);
  });
})();
