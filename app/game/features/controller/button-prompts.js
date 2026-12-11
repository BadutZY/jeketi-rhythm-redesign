/* ==========================================================================
   BUTTON PROMPTS
   --------------------------------------------------------------------------
   Bar petunjuk tombol, badge tombol di menu / option dan ikon di bawah lajur.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const {
    IMG, BTN_MENU, esc, img, padGlyphHTML, kbGlyphHTML, hintsEl, pauseHintEl, BADGES, badgesEl,
    badgeCells, OPT_BADGES, optBadgesEl, optBadgeCells, laneHintsEl, laneHintCells, ensureProbes,
    shown, modeNow, oshiState
  } = kit;
  Object.assign(kit, {
    menuIntroBusy, renderHints, refreshAll, updatePauseHint, updateBadges, updateOptBadges,
    updateLaneHints
  });

  /* ---------------------------------------------------------------------- *
   * 10. Bar petunjuk tombol
   * ---------------------------------------------------------------------- */
  // setiap petunjuk: [aksi, label]; aksi -> ikon sesuai perangkat
  var PAD_ACT = {
    confirm: [0], back: [1], x: [2], y: [3], tabs: [4, 5], view: [8], menu: [BTN_MENU],
    nav: [12], hnav: [14, 15], lstick: [100], jump: [6, 7]
  };
  var KB_ACT = {
    confirm: ['Enter'], back: ['Escape'], hnav: ['ArrowLeft', 'ArrowRight'], nav: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
  };
  var HINTS_PAD = {
    title: [['confirm', 'Play']],
    songs: [['hnav', 'Browse'], ['jump', 'Skip 5'], ['confirm', 'Select']],
    ui: [['nav', 'Move'], ['confirm', 'Select'], ['back', 'Back']],
    pack: [['confirm', 'Next']], // Skip (Y) = lencana yang menempel di tombol Skip, lihat BADGES
    tz: [['confirm', 'Continue']],
    oshi: [['hnav', 'Browse'], ['tabs', 'Team'], ['confirm', 'Choose']],
    oshiConfirm: [['hnav', 'Move'], ['confirm', 'Select'], ['back', 'Cancel']]
  };
  var HINTS_KB = {
    title: [['confirm', 'Play']],
    songs: [['hnav', 'Browse'], ['confirm', 'Select']],
    ui: [['back', 'Back']],
    pack: [['confirm', 'Next']],
    tz: [['confirm', 'Continue']],
    oshi: [['hnav', 'Browse'], ['confirm', 'Choose']],
    oshiConfirm: [['hnav', 'Move'], ['confirm', 'Select'], ['back', 'Cancel']]
  };
  function actGlyphs(act, set) {
    if (set === 'kb') return (KB_ACT[act] || []).map(function (c) { return kbGlyphHTML(c, 'gp-g-sm'); }).join('');
    var ids = PAD_ACT[act] || [];
    if (act === 'nav' || act === 'hnav') return img(IMG + kit.padType + '/dpad.png', 'D-pad', 'gp-g-sm');
    return ids.map(function (i) { return padGlyphHTML(i, 'gp-g-sm'); }).join('');
  }
  // Animasi masuk menu lagu (features/transitions): header turun -> kartu lagu naik -> panel member di bawah.
  // Selama itu berjalan, semua indikator controller (lencana tombol + bar petunjuk) ditahan,
  // baru muncul setelah SEMUA UI menu utama selesai tampil.
  kit.hintsPending = false;
  function menuIntroBusy() {
    var menu = document.getElementById('menu-screen');
    if (!menu || menu.style.display === 'none') return false;
    if (menu.classList.contains('mn-in') || menu.classList.contains('mn-hold')) return true;
    if (document.body.classList.contains('sq-hold')) return true;
    var bar = document.getElementById('squad-bar');
    if (bar && bar.classList.contains('sq-in')) return true;
    return false;
  }
  function renderHints(L) {
    var show = (kit.device === 'pad' || kit.device === 'kb') && L !== 'play' && L !== 'busy';
    if (show && L === 'songs' && menuIntroBusy()) { kit.hintsPending = true; hintsEl.classList.remove('on'); return; }
    kit.hintsPending = false;
    if (!show) { hintsEl.classList.remove('on'); return; }
    var set = kit.device === 'kb' ? 'kb' : kit.padType;
    var table = kit.device === 'kb' ? HINTS_KB : HINTS_PAD;
    if (L === 'oshi') {
      var ost = oshiState();
      if (ost !== 'browse' && ost !== 'confirm') { hintsEl.classList.remove('on'); return; } // tunggu animasi masuk selesai
    }
    var rows = (L === 'oshi' && oshiState() === 'confirm' ? table.oshiConfirm : table[L] || table.ui).slice();
    if (L === 'ui' && kit.device === 'pad') {
      try {
        if (optionEl && optionEl.classList.contains('show')) { rows = [['nav', 'Move'], ['confirm', 'Select'], ['back', 'Close'], ['tabs', 'Tab']]; }
        else if (modeNow() === 'paused') rows = [['nav', 'Move'], ['confirm', 'Select'], ['menu', 'Resume']];
        else if (document.querySelector('#cards-tabs') && shown(document.getElementById('cards-screen'))) rows = [['nav', 'Move'], ['confirm', 'Select'], ['back', 'Back'], ['tabs', 'Tab']];
      } catch (e) { /* abaikan */ }
    }
    if (L === 'ui' && kit.device === 'kb') {
      if (modeNow() === 'paused') rows = [['back', 'Resume']];
      else if (document.querySelector('.sh-screen.show') && !document.querySelector('#center-stage.show, .sh-modal')) rows = [];
    }
    if (!rows.length) { hintsEl.classList.remove('on'); return; }
    var html = rows.map(function (r) {
      return '<span class="gp-h"><span class="gp-gs">' + actGlyphs(r[0], set) + '</span><b>' + esc(r[1]) + '</b></span>';
    }).join('');
    hintsEl.innerHTML = html;
    hintsEl.classList.add('on');
  }
  function refreshAll() {
    kit.layerSig = '';
    kit.paintOptionBlock();
    kit.decorateKeyButtons();
  }

  function updatePauseHint(L) {
    var btn = document.getElementById('pause-btn');
    var on = L === 'play' && (kit.device === 'pad' || kit.device === 'kb') && btn && btn.offsetWidth > 0;
    if (!on) { pauseHintEl.classList.remove('on'); return; }
    var sig = kit.device + kit.padType;
    if (pauseHintEl.getAttribute('data-sig') !== sig) {
      pauseHintEl.setAttribute('data-sig', sig);
      pauseHintEl.innerHTML = kit.device === 'kb' ? kbGlyphHTML('Escape', 'gp-g-sm') : padGlyphHTML(BTN_MENU, 'gp-g-sm');
    }
    var r = btn.getBoundingClientRect();
    pauseHintEl.style.transform = 'translate(' + (r.left + r.width / 2) + 'px,' + (r.bottom + 4) + 'px) translateX(-50%)';
    pauseHintEl.classList.add('on');
  }

  function updateBadges(L) {
    var onSongs = L === 'songs' && !menuIntroBusy();
    var onPack = L === 'pack';
    var on = kit.device === 'pad' && (onSongs || onPack);
    if (!on) {
      if (badgesEl.classList.contains('on')) badgesEl.classList.remove('on');
      // reset supaya animasi pop-in lencana main lagi saat muncul setelah menu selesai
      for (var h = 0; h < badgeCells.length; h++) badgeCells[h].classList.remove('vis');
      return;
    }
    if (kit.badgeSig !== kit.padType) {
      kit.badgeSig = kit.padType;
      badgeCells.forEach(function (c, i) { c.innerHTML = padGlyphHTML(BADGES[i][1]); });
    }
    for (var i = 0; i < BADGES.length; i++) {
      var cell = badgeCells[i];
      var lay = BADGES[i][2] || 'songs';
      if ((lay === 'songs' && !onSongs) || (lay === 'pack' && !onPack)) { cell.classList.remove('vis'); continue; }
      var key = BADGES[i][0];
      var el = key.charAt(0) === '.' ? document.querySelector(key) : document.getElementById(key);
      var vis = false;
      if (el && el.offsetWidth > 0) {
        var r = el.getBoundingClientRect();
        var cs = getComputedStyle(el);
        // tombol Skip pack memudar masuk: lencana baru muncul saat tombolnya sudah terlihat jelas
        if (r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight && cs.visibility !== 'hidden' && (lay !== 'pack' || parseFloat(cs.opacity) > 0.7)) {
          var size = Math.max(26, Math.min(38, r.height * 0.5));
          var x = Math.max(3, r.left - size * 0.3);
          var y = Math.max(3, r.top - size * 0.5);
          cell.style.setProperty('--bs', size + 'px');
          cell.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
          vis = true;
        }
      }
      cell.classList.toggle('vis', vis);
    }
    badgesEl.classList.add('on');
  }

  // Menu Option: tampil hanya saat controller dipakai dan kartu Option sudah selesai animasi masuk ('ready').
  function updateOptBadges(L) {
    var ov = document.getElementById('option-overlay');
    var on = kit.device === 'pad' && L === 'ui' && !!ov && ov.classList.contains('show') && ov.classList.contains('ready');
    syncOptTip(ov, on);
    if (!on) {
      if (optBadgesEl.classList.contains('on')) optBadgesEl.classList.remove('on');
      for (var h = 0; h < optBadgeCells.length; h++) optBadgeCells[h].classList.remove('vis');
      return;
    }
    if (kit.optBadgeSig !== kit.padType) {
      kit.optBadgeSig = kit.padType;
      optBadgeCells.forEach(function (c, i) { c.innerHTML = padGlyphHTML(OPT_BADGES[i]); });
    }
    var side = ov.querySelector('.opt-side');
    var xb = ov.querySelector('.opt-x');
    var size = Math.max(26, Math.min(36, window.innerHeight * 0.055));
    var spots = [null, null, null];
    if (side && side.offsetWidth > 0) {
      var sr = side.getBoundingClientRect();
      spots[0] = [sr.left - size * 0.15, sr.top - size * 0.5];                // LB: sudut kiri atas sidebar
      spots[1] = [sr.right - size * 0.9, sr.top - size * 0.5];                // RB: sudut kanan atas sidebar
    }
    if (xb && xb.offsetWidth > 0) {
      var xr = xb.getBoundingClientRect();
      spots[2] = [xr.left - size - 8, xr.top + xr.height / 2 - size / 2];     // B: di kiri tombol X
    }
    for (var i = 0; i < optBadgeCells.length; i++) {
      var cell = optBadgeCells[i], sp = spots[i];
      if (sp) {
        cell.style.setProperty('--bs', size + 'px');
        cell.style.transform = 'translate(' + Math.max(3, sp[0]).toFixed(1) + 'px,' + Math.max(3, sp[1]).toFixed(1) + 'px)';
      }
      cell.classList.toggle('vis', !!sp);
    }
    optBadgesEl.classList.add('on');
  }

  // teks "ESC to close" di sidebar Option disembunyikan saat controller dipakai (sudah ada lencana LB/RB/B);
  // dikembalikan bila memakai keyboard / mouse
  function syncOptTip(ov, on) {
    var tip = ov && ov.querySelector('.opt-side-tip');
    if (!tip) return;
    if (tip !== kit.optTipEl) { kit.optTipEl = tip; kit.optTipOrig = tip.innerHTML; kit.optTipSig = ''; }
    var want = on ? 'pad' : '';
    if (want === kit.optTipSig) return;
    kit.optTipSig = want;
    tip.innerHTML = on ? '' : kit.optTipOrig;
  }

  /* ---------------------------------------------------------------------- *
   * 11. Ikon tombol di bawah lajur
   * ---------------------------------------------------------------------- */
  var laneSig = '', laneLayoutAt = 0, laneDimAt = 0, lastLaneMode = '';
  function updateLaneHints(now, L) {
    var wantPad = kit.device === 'pad';
    var wantKb = kit.device === 'kb' || kit.device === 'mouse';
    if (!(wantPad || wantKb) || !ensureProbes()) { laneHintsEl.classList.remove('on'); return; }
    var sig = (wantPad ? 'p' + kit.padType + kit.lanes.map(function (l) { return l[0]; }).join('.') : 'k' + (typeof OPT !== 'undefined' ? OPT.keys.join('.') : ''));
    if (sig !== laneSig) {
      laneSig = sig;
      for (var i = 0; i < 4; i++) {
        laneHintCells[i].innerHTML = wantPad ? padGlyphHTML(kit.lanes[i][0]) : kbGlyphHTML(OPT.keys[i]);
      }
    }
    if (modeNow() !== lastLaneMode) { lastLaneMode = modeNow(); laneDimAt = now; laneHintsEl.classList.remove('dim'); }
    if (now - laneDimAt > 7000) laneHintsEl.classList.add('dim');
    if (now - laneLayoutAt > 120) {
      laneLayoutAt = now;
      var F = FIELD;
      if (F && F.lw) {
        var rects = [];
        for (var k = 0; k < 4; k++) {
          kit.probes[k].style.left = (F.cx + (k - 1.5) * F.lw) + 'px';
          kit.probes[k].style.top = (F.hitY + F.recH * 1.25) + 'px';
          rects.push(kit.probes[k].getBoundingClientRect());
        }
        var w = Math.abs(rects[1].left - rects[0].left);
        var size = Math.max(34, Math.min(84, w * 0.62));
        laneHintsEl.style.setProperty('--gs', size + 'px');
        for (var q = 0; q < 4; q++) {
          laneHintCells[q].style.transform = 'translate(' + rects[q].left + 'px,' + rects[q].top + 'px) translate(-50%,0)';
        }
      }
    }
    for (var p = 0; p < 4; p++) {
      var down = false;
      try { down = pressedLanes.has(p); } catch (e) { /* abaikan */ }
      laneHintCells[p].classList.toggle('down', down);
    }
    laneHintsEl.classList.add('on');
  }
})();
