/* ==========================================================================
   SONG SELECT - EXIT
   --------------------------------------------------------------------------
   Animasi BACK dari Pick a Song ke layar judul (memakai ghost).
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  if (!kit.ready) return;
  const { menu, dropGhost } = kit;
  Object.assign(kit, { dropBackGhosts, snapshotSquad, snapshotLayout, playBack });

  // ------------------------------------------------------------------
  // Keluar (BACK): kartu member -> kotak panel -> daftar lagu + header
  // Semua digerakkan pada salinan (ghost), karena layar asli langsung disembunyikan game.
  // ------------------------------------------------------------------
  kit.backGhosts = [];
  kit.backTimer = 0;

  function dropBackGhosts() {
    clearTimeout(kit.backTimer);
    kit.backGhosts.forEach(dropGhost);
    kit.backGhosts = [];
  }

  function out(el, frames, delay, duration, easing) {
    if (el && el.animate) el.animate(frames, { delay: delay, duration: duration, easing: easing || 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' });
  }

  // Dipanggil SEBELUM engine (app/game/engine) menyembunyikan menu, jadi posisi masih utuh.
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
      kit.backGhosts.push(squad.bar);
      if (squad.girl) kit.backGhosts.push(squad.girl);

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
})();
