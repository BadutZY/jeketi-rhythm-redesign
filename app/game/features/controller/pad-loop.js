/* ==========================================================================
   PAD LOOP
   --------------------------------------------------------------------------
   Loop polling controller: tekan / lepas lajur, ulang navigasi dan pergantian lapisan.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const {
    setDevice, lanesOf, NB, states, typeOfPad, niceName, readPad, getPads, laneHintsEl, overlaySig,
    modeNow, oshiState, layer, ringPlace, ringShow, ringHide, candidates, pickDefault,
    ringStillValid, scrollRegion, songStep, onPress, oshiPress, navPress
  } = kit;
  Object.assign(kit, { releaseAllPad, loop });

  /* ---------------------------------------------------------------------- *
   * 9. Loop utama (polling)
   * ---------------------------------------------------------------------- */
  var padLaneDown = [0, 0, 0, 0];
  var held = {};                       // arah -> { t0, tl }
  var DIRS = [['up', 12, 102], ['down', 13, 103], ['left', 14, 100], ['right', 15, 101]];
  var TRIG = [[6, -1], [7, 1]];        // LT / RT di layar EDIT LINEUP: geser kartu ke slot sebelumnya / berikutnya
  kit.padRebind = -1;
  kit.layerSig = '';

  function onRelease(btn, gi) {
    if (window.Versus && Versus.on()) { Versus.padDown(gi, btn, false); return; }
    var ls = lanesOf(btn);
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      if (padLaneDown[l] > 0) {
        padLaneDown[l]--;
        if (padLaneDown[l] === 0) { try { laneUp(l); } catch (e) { /* abaikan */ } }
      }
    }
  }
  function releaseAllPad() {
    if (window.Versus) Versus.releasePads();
    for (var l = 0; l < 4; l++) {
      if (padLaneDown[l] > 0) { padLaneDown[l] = 0; try { laneUp(l); } catch (e) { /* abaikan */ } }
    }
  }

  function repeatNav(now, L, st) {
    if (L === 'play' || L === 'busy' || L === 'pack' || L === 'tz' || L === 'title') { held = {}; return; }
    var i, newest = null, newestT = -1;
    for (i = 0; i < DIRS.length; i++) {
      var d = DIRS[i], on = st.cur[d[1]] || st.cur[d[2]];
      if (!on) { delete held[d[0]]; continue; }
      var h = held[d[0]];
      if (!h) { held[d[0]] = { t0: now, tl: now }; h = held[d[0]]; }
      if (h.t0 > newestT) { newestT = h.t0; newest = d[0]; }
    }
    if (newest) {
      var hn = held[newest];
      var delay = hn.rep ? (L === 'oshi' ? (oshiState() === 'confirm' ? 260 : 135) : L === 'songs' && !kit.songRing ? 120 : 105) : (L === 'oshi' ? 340 : 380);
      if (now - hn.tl >= delay) { hn.tl = now; hn.rep = true; navPress(newest, L, true); }
    }
    // EDIT LINEUP: tahan LT / RT = kartu terus bergeser ke slot berikutnya
    if (L === 'ui' && window.LineupPick && window.LineupPick.open()) {
      for (var ti = 0; ti < TRIG.length; ti++) {
        var tk = 'trig' + TRIG[ti][0];
        if (st.cur[TRIG[ti][0]]) {
          var th = held[tk];
          if (!th) held[tk] = { t0: now, tl: now };
          else if (now - th.tl >= (th.rep ? 170 : 420)) { th.tl = now; th.rep = true; kit.lineupMove(TRIG[ti][1]); }
        } else delete held[tk];
      }
    } else { delete held.trig6; delete held.trig7; }
    // stik kanan: gulir wadah yang bisa digulir
    var ry = st.ry || 0;
    if (Math.abs(ry) > 0.35 && (L === 'ui')) {
      var sc = scrollRegion(kit.focusEl);
      if (sc) sc.scrollTop += ry * 18;
    }
    // stik kanan kiri/kanan di layar oshi = geser cepat
    if (L === 'oshi' && oshiState() === 'browse') {
      var orx = st.rx || 0;
      if (Math.abs(orx) > 0.6) {
        var oh = held.ors;
        if (!oh) { held.ors = { t0: now, tl: now }; oshiPress(orx > 0 ? 15 : 14); }
        else if (now - oh.tl > 95) { oh.tl = now; oshiPress(orx > 0 ? 15 : 14); }
      } else delete held.ors;
    } else delete held.ors;
    // stik kanan kiri/kanan di layar lagu = loncat cepat
    if (L === 'songs' && !kit.songRing) {
      var rx = st.rx || 0;
      if (Math.abs(rx) > 0.7) {
        var key = 'rs';
        var hh = held[key];
        if (!hh) { held[key] = { t0: now, tl: now }; songStep(rx > 0 ? 1 : -1); }
        else if (now - hh.tl > 90) { hh.tl = now; songStep(rx > 0 ? 1 : -1); }
      } else delete held.rs;
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    var gps = getPads();
    var any = false;
    for (var gi = 0; gi < gps.length; gi++) {
      var gp = gps[gi];
      if (!gp || !gp.connected) { if (states[gi]) { delete states[gi]; } continue; }
      any = true;
      var st = states[gi];
      if (!st) { st = states[gi] = { cur: new Array(NB), prev: new Array(NB) }; for (var z = 0; z < NB; z++) { st.cur[z] = false; st.prev[z] = false; } }
      var t = st.prev; st.prev = st.cur; st.cur = t;
      readPad(gp, st);
      var changed = false;
      for (var b = 0; b < NB; b++) {
        if (st.cur[b] === st.prev[b]) continue;
        changed = true;
        if (st.cur[b]) {
          if (kit.activeIdx !== gi || kit.padType !== typeOfPad(gp)) { kit.activeIdx = gi; kit.padType = typeOfPad(gp); kit.lastPadName = niceName(gp); kit.layerSig = ''; }
          if (kit.device !== 'pad') setDevice('pad');
          onPress(b, gi);
        } else onRelease(b, gi);
      }
      if (gi === kit.activeIdx || kit.activeIdx < 0) repeatNav(now, layer(), st);
    }
    if (!any && (padLaneDown[0] || padLaneDown[1] || padLaneDown[2] || padLaneDown[3])) releaseAllPad();

    // sinkronkan layer + petunjuk
    var L = layer();
    var osig = overlaySig();
    var sig = L + '|' + osig + '|' + kit.device + '|' + kit.padType + '|' + (any ? 1 : 0) + (L === 'oshi' ? '|' + oshiState() : '');
    if (sig !== kit.layerSig) {
      var structural = (L + '|' + osig) !== lastStruct;   // lapisan/overlay berubah (bukan sekadar ganti perangkat)
      lastStruct = L + '|' + osig;
      kit.layerSig = sig;
      onLayerChange(L, structural);
    }
    if (kit.focusEl) {
      if (kit.device !== 'pad') ringHide();
      else if (!kit.focusEl.isConnected || !ringStillValid()) { ringHide(); autoTries = 0; }
      else ringPlace();
    }
    if (L === 'ui' && kit.device === 'pad' && !kit.focusEl && autoTries < 14 && now - autoT > 220) { autoT = now; autoTries++; autoFocus(); }
    if (L === 'play' || modeNow() === 'starting') kit.updateLaneHints(now, L);
    else if (laneHintsEl.classList.contains('on')) laneHintsEl.classList.remove('on');
    if (kit.hintsPending && L === 'songs' && !kit.menuIntroBusy()) kit.renderHints(L);
    kit.updatePauseHint(L);
    kit.updateBadges(L);
    kit.updateOptBadges(L);
    kit.updateLineupBadges(L);
    kit.updateConfirmBadges(L);
    kit.refreshOptStatus(now);
  }
  var autoT = 0, autoTries = 0, lastStruct = '';
  function autoFocus() {
    if (kit.padRebind >= 0) return;
    var list = candidates();
    // konfirmasi PICK CENTER: cincin hanya boleh ke tombol YES / NO (tunggu sampai tombolnya muncul, jangan ke elemen di belakangnya)
    if (document.querySelector('#center-stage.show.confirm')) list = list.filter(function (c) { return !!c.el.closest('.cs-foot-confirm'); });
    var d = pickDefault(list);
    if (d) ringShow(d.el);
  }

  function onLayerChange(L, structural) {
    kit.renderHints(L);
    if (!structural) return;          // hanya ganti ikon/perangkat: jangan reset fokus
    if (L !== 'ui') { if (!(L === 'songs' && kit.songRing)) ringHide(); }
    if (L !== 'songs') kit.songRing = false;
    kit.lastMove = null;
    autoTries = 0;
    if (L === 'ui' && kit.device === 'pad') { ringHide(); autoT = performance.now(); }
  }

  Object.assign(kit, { padLaneDown });
})();