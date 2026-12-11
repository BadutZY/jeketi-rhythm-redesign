/* ==========================================================================
   TITLE EXIT
   --------------------------------------------------------------------------
   Animasi keluar layar judul saat PLAY ditekan: confetti, kertas berayun lalu jatuh.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.TransitionKit || (window.TransitionKit = {});
  if (!kit.ready) return;
  Object.assign(kit, { playTitleExit });

  // ------------------------------------------------------------------
  // Keluar layar judul (PLAY): kebalikan dari intro.
  // tombol ditekan + confetti -> judul meloncat -> pin kiri lepas, kertas berayun
  // di pin kanan -> pin kanan lepas, kertas jatuh.
  // ------------------------------------------------------------------
  kit.mainGhost = null;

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
})();
