/* ==========================================================================
   DEBUG OVERLAY
   --------------------------------------------------------------------------
   Panel statistik sinkronisasi jam lagu, aktif dengan ?debug di URL.
   ========================================================================== */

const DBG = /[?&]debug\b/.test(location.search);
const dbg = { snaps: 0, maxErr: 0, fast: 0, long: 0, worst: 0, last: 0 };
const dbgEl = document.createElement('div');
dbgEl.style.cssText = 'position:fixed;bottom:8px;left:8px;color:#0f0;font:10px/1.4 monospace;z-index:999;white-space:pre;background:rgba(0,0,0,0.7);padding:4px 8px;border-radius:6px;pointer-events:none;display:' + (DBG ? 'block' : 'none') + ';';
document.body.appendChild(dbgEl);
function dbgReset() { dbg.snaps = 0; dbg.maxErr = 0; dbg.fast = 0; dbg.long = 0; dbg.worst = 0; dbg.last = 0; }
function dbgTick(dt) {
  if (performance.now() - playBeganAt < 10000) { if (dt > 33) dbg.long++; if (dt > dbg.worst) dbg.worst = dt; }
  const t = performance.now();
  if (t - dbg.last < 400) return;
  dbg.last = t;
  dbgEl.textContent = 'first 10 s of the song\nclock jumps: ' + dbg.snaps + '   worst clock error: ' + Math.round(dbg.maxErr) + ' ms   fast-catch-up frames: ' + dbg.fast + '\nslow frames (>33 ms): ' + dbg.long + '   worst: ' + Math.round(dbg.worst) + ' ms\nnow, whole song: rung R' + qRung + (qLowRes ? ' (small canvas)' : '') + '   p95 frame (5 s): ' + qP95.toFixed(1) + ' ms';
}
