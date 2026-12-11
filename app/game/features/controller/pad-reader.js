/* ==========================================================================
   PAD READER
   --------------------------------------------------------------------------
   Pengikatan tombol controller ke lajur dan pembaca Gamepad API
   (jenis controller, nama, status tombol dan stik).
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const { PAD_KEY, DEFAULT_LANES } = kit;
  Object.assign(kit, {
    saveLanes, lanesOf, bindLane, typeOfPad, niceName, readPad, getPads, activePad, anyPad
  });

  /* ---------------------------------------------------------------------- *
   * 3. Pengikatan tombol controller -> lajur
   * ---------------------------------------------------------------------- */
  kit.lanes = loadLanes();
  function loadLanes() {
    try {
      var o = JSON.parse(localStorage.getItem(PAD_KEY) || 'null');
      if (Array.isArray(o) && o.length === 4 && o.every(function (l) { return Array.isArray(l) && l.length && l.every(function (n) { return typeof n === 'number'; }); })) return o;
    } catch (e) { /* abaikan */ }
    return DEFAULT_LANES.map(function (l) { return l.slice(); });
  }
  function saveLanes() { try { localStorage.setItem(PAD_KEY, JSON.stringify(kit.lanes)); } catch (e) { /* abaikan */ } }
  function lanesOf(btn) {
    var r = [];
    for (var i = 0; i < 4; i++) if (kit.lanes[i].indexOf(btn) >= 0) r.push(i);
    return r;
  }
  function bindLane(lane, btn) {
    var old = kit.lanes[lane].slice();
    for (var i = 0; i < 4; i++) {
      if (i === lane) continue;
      var k = kit.lanes[i].indexOf(btn);
      if (k >= 0) {
        kit.lanes[i].splice(k, 1);
        if (!kit.lanes[i].length) kit.lanes[i] = old.filter(function (b) { return b !== btn; }).slice(0, 1);
        if (!kit.lanes[i].length) kit.lanes[i] = DEFAULT_LANES[i].filter(function (b) { return b !== btn; }).slice(0, 1);
      }
    }
    kit.lanes[lane] = [btn];
    saveLanes();
  }

  /* ---------------------------------------------------------------------- *
   * 4. Pembaca Gamepad API
   * ---------------------------------------------------------------------- */
  var NB = 108;
  var states = {};                // index -> { cur:[], prev:[], hat:..., type }
  kit.activeIdx = -1;
  kit.lastPadName = '';

  function typeOfPad(gp) {
    var id = (gp.id || '').toLowerCase();
    if (/054c|playstation|dualshock|dualsense|sony|wireless controller/.test(id)) return 'ps';
    return 'xbox';
  }
  function niceName(gp) {
    var id = gp.id || '';
    var m = /^(.*?)\s*\((?:STANDARD GAMEPAD )?Vendor/i.exec(id);
    var s = (m ? m[1] : id).replace(/\s+/g, ' ').trim();
    return s.length > 38 ? s.slice(0, 36) + '…' : (s || 'Controller');
  }

  function readPad(gp, st) {
    var out = st.cur, prev = st.prev, i;
    for (i = 0; i < NB; i++) out[i] = false;
    var std = gp.mapping === 'standard';
    var ps = typeOfPad(gp) === 'ps';
    var B = gp.buttons, n = Math.min(B.length, 18);
    if (std || !ps) {
      for (i = 0; i < n; i++) out[i] = !!(B[i].pressed || B[i].value > 0.5);
    } else {
      // DualShock/DualSense tanpa mapping standar (mis. sebagian Firefox): urutan Sony asli
      var SONY = [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17]; // indeks mentah -> indeks standar
      for (i = 0; i < n && i < SONY.length; i++) out[SONY[i]] = !!(B[i].pressed || B[i].value > 0.5);
    }
    var A = gp.axes || [];
    var lx = A[0] || 0, ly = A[1] || 0;
    var rx = A[2] || 0, ry = (std || !ps) ? (A[3] || 0) : (A[5] || 0);
    if (!std && ps && A.length > 9) { // D-pad sebagai "hat" di axes[9]
      var h = A[9];
      if (h < 1.1) {
        var k = Math.round((h + 1) * 3.5); // 0=atas 1=atas-kanan 2=kanan 3=bawah-kanan 4=bawah 5=bawah-kiri 6=kiri 7=atas-kiri
        out[12] = k === 0 || k === 1 || k === 7; out[15] = k >= 1 && k <= 3; out[13] = k >= 3 && k <= 5; out[14] = k >= 5 && k <= 7;
      }
    }
    var on = 0.55, off = 0.35;
    function dirs(x, y, base) {
      var ax = Math.abs(x), ay = Math.abs(y);
      var wasH = prev[base] || prev[base + 1], wasV = prev[base + 2] || prev[base + 3];
      var horiz;
      if (wasH && ax > off) horiz = true;            // tetap di sumbu yang sedang dipakai
      else if (wasV && ay > off) horiz = false;
      else if (ax >= ay * 1.15) horiz = true;        // butuh dominan jelas untuk memilih sumbu
      else if (ay >= ax * 1.15) horiz = false;
      else horiz = ax >= ay;
      out[base] = horiz && (x < -(prev[base] ? off : on));
      out[base + 1] = horiz && (x > (prev[base + 1] ? off : on));
      out[base + 2] = !horiz && (y < -(prev[base + 2] ? off : on));
      out[base + 3] = !horiz && (y > (prev[base + 3] ? off : on));
    }
    dirs(lx, ly, 100);
    dirs(rx, ry, 104);
    st.lx = lx; st.ly = ly; st.rx = rx; st.ry = ry;
  }

  function getPads() {
    try { return (navigator.getGamepads && navigator.getGamepads()) || []; } catch (e) { return []; }
  }
  function activePad() {
    var ps = getPads();
    var gp = ps[kit.activeIdx];
    if (gp && gp.connected) return gp;
    for (var i = 0; i < ps.length; i++) if (ps[i] && ps[i].connected) return ps[i];
    return null;
  }
  function anyPad() { return !!activePad(); }

  Object.assign(kit, { NB, states });
})();
