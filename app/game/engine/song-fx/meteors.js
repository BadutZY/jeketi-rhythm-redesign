/* ==========================================================================
   METEOR FX
   --------------------------------------------------------------------------
   Hujan meteor untuk lagu dengan fx: 'meteors'.
   ========================================================================== */

const METEOR = { MARKS: [48, 100, 200, 300, 400, 480], COUNTS: [3, 5, 8, 11, 14, 20], SPREAD: 2.4 };
const meteorFx = (() => {
  const cv = document.createElement('canvas');
  cv.id = 'meteor-fx';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none;z-index:0;';
  game.insertBefore(cv, game.firstChild);
  const c = cv.getContext('2d');
  const K = COARSE ? 0.34 : 0.42;
  const MAXM = COARSE ? 10 : 16;
  const spr = (() => {
    const k = document.createElement('canvas'); k.width = 160; k.height = 24;
    const g = k.getContext('2d');
    if ('filter' in g) g.filter = 'blur(1.6px)';
    const tail = g.createLinearGradient(0, 0, 140, 0);
    tail.addColorStop(0, 'rgba(120,170,255,0)'); tail.addColorStop(0.55, 'rgba(160,200,255,0.35)'); tail.addColorStop(1, 'rgba(235,245,255,0.95)');
    g.fillStyle = tail;
    g.beginPath(); g.moveTo(0, 12); g.lineTo(140, 7); g.quadraticCurveTo(152, 12, 140, 17); g.closePath(); g.fill();
    const head = g.createRadialGradient(140, 12, 0, 140, 12, 11);
    head.addColorStop(0, 'rgba(255,255,255,1)'); head.addColorStop(0.4, 'rgba(210,230,255,0.7)'); head.addColorStop(1, 'rgba(150,190,255,0)');
    g.fillStyle = head; g.fillRect(124, 0, 36, 24);
    return k;
  })();
  const pool = [];
  for (let i = 0; i < MAXM; i++) pool.push({ l: 0, m: 1, x: 0, y: 0, vx: 0, vy: 0, s: 1, a: 1 });
  const fired = [false, false, false, false, false, false];
  let pending = [];
  let on = false, W = 0, H = 0, sc = 1, anyAlive = false, dirty = false;

  function resize(force) {
    if (!on) return;
    const w = game.clientWidth, h = game.clientHeight;
    if (!w || !h) return;
    if (!force && w === W && h === H) return;
    W = w; H = h; sc = Math.max(0.7, Math.min(w, h) / 360);
    cv.width = Math.round(w * K); cv.height = Math.round(h * K);
  }
  function launch(i) {
    let p = null;
    for (const q of pool) if (q.l <= 0) { p = q; break; }
    if (!p) return;
    const ang = 1.95 + Math.random() * 0.3;
    const sp = H * (0.8 + Math.random() * 0.5);
    p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp;
    p.x = W * (0.2 + Math.random() * 0.95); p.y = -30 - Math.random() * H * 0.25;
    p.l = p.m = (H + 120) / p.vy;
    p.s = (0.55 + Math.random() * 0.55) * sc * (1 + i * 0.08);
    p.a = 0.55 + Math.random() * 0.3;
  }
  return {
    start() { on = true; fired.fill(false); pending.length = 0; pool.forEach(p => p.l = 0); anyAlive = false; dirty = false; cv.style.display = 'block'; resize(true); },
    clear() { on = false; pending.length = 0; cv.style.display = 'none'; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); },
    resize,
    update(dt) {
      if (!on) return;
      if (!W) { resize(true); if (!W) return; }
      const sec = Math.min(dt, 100) / 1000;
      for (let i = 0; i < METEOR.MARKS.length; i++) {
        if (combo >= METEOR.MARKS[i]) {
          if (!fired[i]) {
            fired[i] = true;
            if (!reduceMotion) { const n = Math.ceil(METEOR.COUNTS[i] * (fxLite() ? 0.5 : 1)); for (let k = 0; k < n; k++) pending.push({ t: Math.random() * METEOR.SPREAD, i }); }
          }
        } else if (fired[i]) { fired[i] = false; pending = pending.filter(q => q.i !== i); }
      }
      for (let k = pending.length - 1; k >= 0; k--) { pending[k].t -= sec; if (pending[k].t <= 0) { launch(pending[k].i); pending.splice(k, 1); } }
      anyAlive = false;
      for (const p of pool) if (p.l > 0) { p.l -= sec; if (p.l > 0) { anyAlive = true; p.x += p.vx * sec; p.y += p.vy * sec; } }
      if (!anyAlive) {
        if (dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = false; }
        return;
      }
      dirty = true;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'lighter';
      for (const p of pool) {
        if (p.l <= 0) continue;
        const u = 1 - p.l / p.m, fade = Math.min(1, u / 0.1) * Math.min(1, (1 - u) / 0.25);
        const ang = Math.atan2(p.vy, p.vx), k = p.s * K * 0.8, cs = Math.cos(ang), sn = Math.sin(ang);
        c.globalAlpha = p.a * fade;
        c.setTransform(cs * k, sn * k, -sn * k, cs * k, p.x * K, p.y * K);
        c.drawImage(spr, -140, -12);
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    },
  };
})();
