/* ==========================================================================
   LIGHTNING FX
   --------------------------------------------------------------------------
   Efek petir untuk lagu dengan fx: 'lightning'.
   ========================================================================== */

const lightningFx = (() => {
  const cv = document.createElement('canvas');
  cv.id = 'lightning-fx';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none;z-index:0;';
  game.insertBefore(cv, game.firstChild);
  const c = cv.getContext('2d');
  const K = COARSE ? 0.3 : 0.42;
  const START_AT = 10, FULL_AT = 300;
  const NB = COARSE ? 2 : 3, NA = COARSE ? 4 : 6;
  const mk = () => ({ l: 0, m: 1, n: 0, n2: 0, p: new Float32Array(48) });
  const bolts = Array.from({ length: NB }, mk), arcs = Array.from({ length: NA }, mk);
  const GLOW = (() => {
    const k = document.createElement('canvas'); k.width = k.height = 64;
    const g = k.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(210,230,255,0.9)'); gr.addColorStop(0.35, 'rgba(110,160,255,0.35)'); gr.addColorStop(1, 'rgba(60,100,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return k;
  })();
  const PASSES = [['rgb(70,120,255)', 7, 0.28], ['rgb(165,205,255)', 3, 0.6], ['rgb(255,255,255)', 1.2, 0.95]];

  let on = false, W = 0, H = 0, sc = 1, Lv = 0, flash = 0, boltAcc = 0, arcAcc = 0, lastCombo = 0, drawAcc = 0, dirty = false, hazeShown = -1;

  function resize(force) {
    if (!on) return;
    const w = game.clientWidth, h = game.clientHeight;
    if (!w || !h) return;
    if (!force && w === W && h === H) return;
    W = w; H = h; sc = Math.max(0.7, Math.min(w, h) / 360);
    cv.width = Math.round(w * K); cv.height = Math.round(h * K);
  }
  function zig(p, o, x0, y0, x1, y1, n, jit) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), j = (i === 0 || i === n - 1) ? 0 : (Math.random() - 0.5) * 2 * jit;
      p[2 * (o + i)] = x0 + dx * t + nx * j;
      p[2 * (o + i) + 1] = y0 + dy * t + ny * j;
    }
  }
  function spawnBolt() {
    let b = null;
    for (const q of bolts) if (q.l <= 0) { b = q; break; }
    if (!b) return;
    const x0 = W * (0.08 + 0.84 * Math.random()), y1 = H * (0.4 + 0.5 * Math.random()), x1 = x0 + (Math.random() - 0.5) * W * 0.3;
    b.n = 11; zig(b.p, 0, x0, -4, x1, y1, b.n, H * 0.035);
    const bi = 4 + Math.floor(Math.random() * 3), bx = b.p[2 * bi], by = b.p[2 * bi + 1];
    b.n2 = 6; zig(b.p, b.n, bx, by, bx + (Math.random() < 0.5 ? -1 : 1) * W * (0.08 + 0.1 * Math.random()), by + H * (0.1 + 0.12 * Math.random()), b.n2, H * 0.02);
    b.l = b.m = 0.16 + 0.14 * Math.random();
    if (!reduceMotion) flash = Math.max(flash, 0.5 + 0.5 * Lv);
  }
  function spawnArc() {
    let a = null;
    for (const q of arcs) if (q.l <= 0) { a = q; break; }
    if (!a) return;
    const right = Math.random() < 0.5, x0 = right ? W * (0.98 - 0.06 * Math.random()) : W * (0.02 + 0.06 * Math.random()), y0 = H * (0.08 + 0.84 * Math.random());
    a.n = 6; a.n2 = 0;
    zig(a.p, 0, x0, y0, x0 + (right ? -1 : 1) * W * 0.05 * Math.random(), y0 + (Math.random() - 0.5) * H * 0.3, a.n, H * 0.018);
    a.l = a.m = 0.08 + 0.12 * Math.random();
  }
  function path(b, from, n) {
    c.moveTo(b.p[2 * from], b.p[2 * from + 1]);
    for (let i = 1; i < n; i++) c.lineTo(b.p[2 * (from + i)], b.p[2 * (from + i) + 1]);
  }
  function drawList(list, big) {
    for (const b of list) {
      if (b.l <= 0) continue;
      const f = b.l / b.m, a = Math.min(1, f * 1.8) * (Math.random() < 0.6 ? 1 : 0.3);
      for (const ps of PASSES) {
        c.strokeStyle = ps[0]; c.lineWidth = ps[1] * sc * (big ? 1 : 0.6); c.globalAlpha = a * ps[2] * (big ? 1 : 0.8);
        c.beginPath(); path(b, 0, b.n); if (b.n2) path(b, b.n, b.n2); c.stroke();
      }
      if (big) {
        const r = H * 0.12;
        c.globalAlpha = a * 0.6;
        c.drawImage(GLOW, b.p[2 * (b.n - 1)] - r, b.p[2 * b.n - 1] - r, 2 * r, 2 * r);
      }
    }
  }

  return {
    start() {
      on = true; Lv = 0; flash = 0; boltAcc = arcAcc = 0; lastCombo = 0; drawAcc = 0; dirty = false; hazeShown = -1;
      bolts.forEach(b => b.l = 0); arcs.forEach(b => b.l = 0);
      cv.style.display = 'block';
      resize(true);
    },
    clear() {
      on = false; cv.style.display = 'none'; cv.style.background = '';
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
    },
    resize,
    update(dt) {
      if (!on) return;
      if (!W) { resize(true); if (!W) return; }
      const sec = dt / 1000;
      const target = combo >= START_AT ? Math.min(1, (combo - START_AT) / (FULL_AT - START_AT)) : 0;
      Lv += (target - Lv) * Math.min(1, dt / (target > Lv ? 500 : 900));
      if (Math.abs(Lv - target) < 0.002) Lv = target;
      const hz = Math.round(0.3 * Lv * 50) / 50;
      if (hz !== hazeShown) { hazeShown = hz; cv.style.background = hz > 0 ? 'rgba(6,10,36,' + hz + ')' : ''; }

      const light = fxLite(), mid = fxLight(), rk = light ? 0.35 : mid ? 0.6 : 1;
      if (combo >= START_AT) {
        if (lastCombo < START_AT) boltAcc = 1;
        boltAcc += (0.22 + 1.3 * Lv) * rk * sec;
        arcAcc += (0.5 + 4.5 * Lv) * rk * sec;
        if (boltAcc >= 1) { boltAcc = 0; if (!light || !bolts.some(q => q.l > 0)) spawnBolt(); }
        if (arcAcc >= 1) { arcAcc = 0; if (!light || !arcs.some(q => q.l > 0)) spawnArc(); }
      }
      lastCombo = combo;

      let alive = 0;
      for (const b of bolts) if (b.l > 0) { b.l -= sec; if (b.l > 0) alive++; }
      for (const b of arcs) if (b.l > 0) { b.l -= sec; if (b.l > 0) alive++; }
      flash = Math.max(0, flash - sec * 3);
      if (!alive && flash <= 0) {
        if (dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); dirty = false; }
        return;
      }
      drawAcc += dt;
      if (drawAcc < (light ? 100 : mid ? 66 : 33)) return;
      drawAcc = 0; dirty = true;

      c.setTransform(K, 0, 0, K, 0, 0);
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round'; c.lineJoin = 'round';
      if (flash > 0) { c.globalAlpha = 1; c.fillStyle = 'rgba(150,185,255,' + (flash * 0.16).toFixed(3) + ')'; c.fillRect(0, 0, W, H); }
      drawList(arcs, false);
      drawList(bolts, true);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    },
  };
})();
