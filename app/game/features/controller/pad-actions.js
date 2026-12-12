/* ==========================================================================
   PAD ACTIONS
   --------------------------------------------------------------------------
   Aksi tombol controller per lapisan: pilih lagu, pause, oshi, navigasi menu.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const {
    BTN_MENU, lanesOf, modeNow, oshiState, layer, ringShow, ringHide, usable, candidates,
    pickDefault, navSound, ringStillValid, moveFocus, sendKey, activate, goBack, tabStep
  } = kit;
  Object.assign(kit, { clickId, songStep, songBegin, onPress, oshiPress, navPress, openLineup, lineupMove });

  /* ---------------------------------------------------------------------- *
   * 8. Tombol di layar: aksi per lapisan
   * ---------------------------------------------------------------------- */
  function clickId(id) {
    var el = document.getElementById(id);
    if (el && usable(el)) { el.click(); return true; }
    return false;
  }
  function songStep(d) { try { stepCarousel(d); } catch (e) { /* abaikan */ } }
  // Menu lagu: buka EDIT LINEUP (tombol di pojok kanan atas bar kartu). Bila tombol tertutup elemen lain, klik langsung.
  function openLineup() {
    try { if (kit.menuIntroBusy && kit.menuIntroBusy()) return false; } catch (e) { /* abaikan */ }
    var b = document.getElementById('lineup-edit-btn');
    if (b && b.classList.contains('lock')) return false;   // FIXED LINEUP: tidak bisa diubah, tombol RB tidak berfungsi
    if (clickId('lineup-edit-btn')) return true;
    if (b && !b.hidden && b.offsetWidth > 0) { b.click(); return true; }
    return false;
  }
  // Layar EDIT LINEUP: LT / RT menggeser kartu yang sedang difokus ke slot sebelumnya / berikutnya
  function lineupMove(delta) {
    var P = window.LineupPick;
    if (!P || !P.open() || !kit.focusEl) return false;
    var slotEl = P.move(kit.focusEl, delta);
    if (slotEl && kit.focusEl.closest && kit.focusEl.closest('.le-slot')) { kit.lastMove = null; ringShow(slotEl); }
    return true;
  }
  function songBegin() {
    try {
      if (selectedCardEl && selectedCardEl._song) {
        var ev = new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true, cancelable: true });
        selectedCardEl.dispatchEvent(ev);
      }
    } catch (e) { /* abaikan */ }
  }
  function wakeAudio() {
    try {
      if (typeof ensureAudio === 'function') ensureAudio();
      if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if (typeof unlockMusic === 'function') unlockMusic();
    } catch (e) { /* abaikan */ }
  }

  kit.songRing = false; // di layar lagu: true bila fokus ada di tombol header (bukan carousel)

  function onPress(btn, gi) {
    if (window.VersusOptions && VersusOptions.rebinding()) { VersusOptions.finishPad(btn, gi); return; }
    if (kit.padRebind >= 0) { kit.finishPadRebind(btn); return; }
    wakeAudio();
    var L = layer();

    if (L === 'play') {
      if (btn === BTN_MENU) { try { pauseGame(); } catch (e) { /* abaikan */ } return; }
      if (window.Versus && Versus.on()) { Versus.padDown(gi, btn, true); return; }   // 2 pemain: tiap controller milik satu pemain
      var ls = lanesOf(btn);
      for (var i = 0; i < ls.length; i++) { kit.padLaneDown[ls[i]] = (kit.padLaneDown[ls[i]] || 0) + 1; try { laneDown(ls[i]); } catch (e) { /* abaikan */ } }
      return;
    }
    if (L === 'busy') return;
    if (L === 'oshi') { oshiPress(btn); return; }
    if (L === 'pack') {
      if (btn === 0 || btn === 1 || btn === BTN_MENU || btn === 15) sendKey('Enter', 'Enter');
      else if (btn === 3 || btn === 2) { var sk = document.querySelector('.pk-skip'); if (sk && usable(sk)) sk.click(); }
      return;
    }
    if (L === 'tz') { if (btn === 0 || btn === 1 || btn === BTN_MENU) sendKey('Enter', 'Enter'); return; }
    if (L === 'title') {
      if (btn === 0 || btn === BTN_MENU) clickId('play-btn');
      return;
    }

    if (L === 'songs') {
      switch (btn) {
        case 0: if (kit.songRing && kit.focusEl && ringStillValid()) activate(); else songBegin(); return;
        case 1: if (kit.songRing) { kit.songRing = false; ringHide(); } else clickId('back-to-main-btn'); return;
        case 2: clickId('shop-btn'); return;
        case 3: clickId('my-cards-btn'); return;
        case 4: clickId('daily-btn'); return;
        case 5: openLineup(); return;
        case 8: clickId('sort-btn'); return;
        case BTN_MENU: clickId('option-btn'); return;
        case 6: songStep(-5); return;
        case 7: songStep(5); return;
        default: break;
      }
    }

    // lapisan 'ui' (dan tombol arah di 'songs')
    var dir = btn === 12 ? 'up' : btn === 13 ? 'down' : btn === 14 ? 'left' : btn === 15 ? 'right'
      : btn === 100 ? 'left' : btn === 101 ? 'right' : btn === 102 ? 'up' : btn === 103 ? 'down' : null;
    if (dir) { navPress(dir, L, false); return; }

    if (L === 'ui') {
      if (btn === 0) activate();
      else if (btn === 1) goBack();
      else if (btn === BTN_MENU) {
        if (window.LineupPick && window.LineupPick.open()) window.LineupPick.save();   // EDIT LINEUP: Start = simpan & tutup
        else if (modeNow() === 'paused') goBack();
      }
      else if (btn === 4) tabStep(-1);
      else if (btn === 5) tabStep(1);
      else if (btn === 6 || btn === 7) lineupMove(btn === 6 ? -1 : 1);
      else if (btn === 3) { /* Y: cadangan */ }
    }
  }

  // PILIH OSHI: kiri/kanan = ganti kartu, LB/RB = ganti team, LT/RT = loncat 5, A = pilih, B = batal
  function oshiPress(btn) {
    var P = window.OshiPick;
    if (!P) return;
    var st = oshiState();
    if (st === 'intro' || st === 'done') return;
    var left = btn === 14 || btn === 100, right = btn === 15 || btn === 101;
    if (st === 'confirm') {
      if (left) P.move(-1);
      else if (right) P.move(1);
      else if (btn === 0 || btn === BTN_MENU) P.choose();
      else if (btn === 1) P.back();
      return;
    }
    if (left) P.step(-1);
    else if (right) P.step(1);
    else if (btn === 4) P.team(-1);
    else if (btn === 5) P.team(1);
    else if (btn === 6) P.step(-5);
    else if (btn === 7) P.step(5);
    else if (btn === 0 || btn === BTN_MENU) P.choose();
  }

  var lastNav = { axis: '', t: 0 };
  function navPress(dir, L, isRepeat) {
    if (L === 'oshi') {
      if (dir === 'left') oshiPress(14);
      else if (dir === 'right') oshiPress(15);
      return;
    }
    var axis = (dir === 'left' || dir === 'right') ? 'h' : 'v';
    var now = performance.now();
    // D-pad fisik sering menekan 2 arah sekaligus saat miring: abaikan sumbu lain yang muncul <70 ms setelahnya
    if (!isRepeat && lastNav.axis && lastNav.axis !== axis && now - lastNav.t < 70) return;
    lastNav = { axis: axis, t: now };

    if (L === 'songs') {
      if (!kit.songRing) {
        if (dir === 'left') { songStep(-1); return; }
        if (dir === 'right') { songStep(1); return; }
        if (dir === 'up') { // naik ke tombol header
          kit.songRing = true;
          kit.lastMove = null;
          var list = candidates().filter(function (c) { return !c.el.closest('#song-grid'); });
          var d = pickDefault(list);
          if (d) { ringShow(d.el); navSound(); } else kit.songRing = false;
        }
        return;
      }
      // fokus di header: kiri/kanan/atas hanya antar tombol header; bawah kembali ke carousel
      if (dir === 'down') {
        var before = kit.focusEl;
        moveFocus('down');
        if (!kit.focusEl || before === kit.focusEl || (kit.focusEl.closest && kit.focusEl.closest('#song-grid'))) { kit.songRing = false; ringHide(); kit.lastMove = null; }
        return;
      }
      moveFocus(dir, function (c) { return !c.el.closest('#song-grid'); });
      return;
    }
    // konfirmasi PICK CENTER: fokus hanya boleh berpindah antara tombol YES dan NO
    if (L === 'ui' && document.querySelector('#center-stage.show.confirm')) {
      moveFocus(dir, function (c) { return !!c.el.closest('.cs-foot-confirm'); });
      return;
    }
    moveFocus(dir);
  }
})();