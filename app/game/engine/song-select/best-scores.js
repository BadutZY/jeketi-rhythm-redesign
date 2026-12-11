/* ==========================================================================
   BEST SCORES
   --------------------------------------------------------------------------
   Simpan dan baca rekor terbaik per lagu.
   ========================================================================== */

function loadBest(id) {
  try {
    const raw = localStorage.getItem(STORE_PREFIX + id);
    const o = raw ? JSON.parse(raw) : null;
    if (o && o.run) { o.score = o.run.score; o.combo = o.run.combo; o.acc = o.run.acc; o.grade = o.run.grade; o.fc = !!o.run.fc; }
    return o;
  } catch (e) { return null; }
}
function saveBest(id, obj) {
  try { localStorage.setItem(STORE_PREFIX + id, JSON.stringify(obj)); } catch (e) {  }
}
