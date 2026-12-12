/* ==========================================================================
   VERSUS INPUT (MODE 2 PEMAIN)
   --------------------------------------------------------------------------
   Meneruskan tombol keyboard dan tombol controller ke pemain yang tepat.
   Tiap pemain punya tombol keyboard sendiri dan controller sendiri (boleh banyak
   controller terhubung sekaligus).
   ========================================================================== */

function vsNoteDevice(p, dev) {
  if (VS.lastDev[p] === dev) return;
  VS.lastDev[p] = dev;
  vsRefreshHints();
}

function vsLane(p, lane, down) {
  if (!VS.on || VS.failed[p]) return;
  vsAs(p, () => { if (down) laneDown(lane); else laneUp(lane); });
}

function vsKeyDown(e) {
  const t = VS.keymap[e.code];
  if (!t || (mode !== 'playing' && mode !== 'countdown')) return;
  e.preventDefault();
  vsNoteDevice(t.p, 'kb');
  vsLane(t.p, t.lane, true);
}
function vsKeyUp(e) {
  const t = VS.keymap[e.code];
  if (t) vsLane(t.p, t.lane, false);
}

// Tombol controller gi (index gamepad) berubah. Hasil true bila tombol itu milik salah satu pemain.
function vsPadButton(gi, btn, down) {
  if (!VS.on) return false;
  const p = vsAssignedPads().indexOf(gi);
  if (p < 0) return false;
  const lanes = vsPadLanes(p, btn);
  for (const lane of lanes) {
    const c = VS.padDown[p];
    if (down) { c[lane]++; vsNoteDevice(p, 'pad'); vsLane(p, lane, true); }
    else if (c[lane] > 0 && --c[lane] === 0) vsLane(p, lane, false);
  }
  return lanes.length > 0;
}

function vsReleasePads() {
  for (let p = 0; p < 2; p++) for (let l = 0; l < 4; l++) {
    if (VS.padDown[p][l] > 0) { VS.padDown[p][l] = 0; vsLane(p, l, false); }
  }
}
