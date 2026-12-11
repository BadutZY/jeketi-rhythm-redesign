/* ==========================================================================
   MOON FX
   --------------------------------------------------------------------------
   Efek bulan untuk lagu dengan fx: 'moon'.
   ========================================================================== */

const MOON = {
  WHITE_AT: 100, RED_AT: 200,
  SIZE_W: 0.26, SIZE_H: 0.40,
  CENTER_Y: 0.40,
  SOFT: 0.5,
  BLUR: 0.03,
  UP_MS: 400, DOWN_MS: 600,
};
const moonFx = (() => {
  const cv = document.createElement('canvas');
  cv.id = 'moon-fx';
  game.insertBefore(cv, game.firstChild);
  const c = cv.getContext('2d');
  const HALO = 1.4;
  const T = [0, 0, 0];
  const STATES = [
    { rgb: '190,205,235', ha: 0.1, bloom: '215,225,245', ba: 0.1,
      tint(g, o) { o[0] = g * 0.95; o[1] = g * 0.93; o[2] = g * 0.88; } },
    { rgb: '255,250,240', ha: 0.5, bloom: '255,255,255', ba: 0.32,
      tint(g, o) { const w = Math.min(1, g * 1.18 + 0.04); o[0] = w; o[1] = w; o[2] = Math.min(1, w * 1.03 + 0.02); } },
    { rgb: '255,34,56', ha: 0.5, bloom: '255,70,50', ba: 0.3,
      tint(g, o) { o[0] = Math.min(1, g * 0.95 + 0.14); o[1] = g * g * 0.3; o[2] = g * g * 0.18; } },
  ];
  let spr = [], on = false, W = 0, H = 0, dpr = 1, R = 0, cx = 0, cy = 0, vis = 0, L = 0, lastKey = '';
  let surf = null, surfKey = 0;

  function rng(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hash(ix, iy) { let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; }
  function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c2 = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return a + (b - a) * sx + (c2 - a) * sy + (a - b - c2 + d) * sx * sy;
  }
  function fbm(x, y, oct) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= 0.5; } return s; }

  function buildSurface(d) {
    const cvs = document.createElement('canvas'); cvs.width = cvs.height = d;
    const x = cvs.getContext('2d', { willReadFrequently: true });
    const img = x.createImageData(d, d), px = img.data, r = d / 2;
    for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) {
      const dx = (i + 0.5 - r) / r, dy = (j + 0.5 - r) / r, rho2 = dx * dx + dy * dy;
      if (rho2 >= 1.02) continue;
      const rho = Math.sqrt(rho2), nz = Math.sqrt(Math.max(0, 1 - rho2));
      const a = Math.max(0, Math.min(1, (1 - rho) * r + 0.5));
      const mare = fbm(dx * 1.5 + 4.2, dy * 1.5 + 9.1, 4);
      const m = Math.max(0, Math.min(1, (mare - 0.40) / 0.36)), ms = m * m * (3 - 2 * m);
      const fine = fbm(dx * 9 + 1.7, dy * 9 + 5.3, 4) - 0.47;
      const alb = 0.82 - 0.26 * ms + fine * 0.14 * (1 - 0.5 * ms);
      const ndl = Math.max(0, dx * -0.32 + dy * -0.32 + nz * 0.89);
      let gv = Math.min(1, alb * (0.7 + 0.3 * ndl) * (0.8 + 0.2 * Math.sqrt(nz)) * 1.12);
      gv = 0.64 + (gv - 0.64) * 0.72;
      const o = (j * d + i) * 4;
      px[o] = px[o + 1] = px[o + 2] = gv * 255; px[o + 3] = a * 255;
    }
    x.putImageData(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    const rnd = rng(48);
    const crater = (ux, uy, cr) => {
      const rho = Math.hypot(ux, uy);
      if (rho > 0.97 || cr * r < 1.2) return;
      const nz = Math.sqrt(1 - rho * rho), rr = cr * r;
      x.save();
      x.translate(r + ux * r, r + uy * r);
      x.rotate(Math.atan2(uy, ux)); x.scale(Math.max(0.25, nz), 1);
      const gr = x.createRadialGradient(0, 0, 0, 0, 0, rr);
      gr.addColorStop(0, 'rgba(0,0,0,0.09)'); gr.addColorStop(0.62, 'rgba(0,0,0,0.05)');
      gr.addColorStop(0.86, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rr, 0, 6.2832); x.fill();
      x.restore();
    };
    for (let k = 0; k < 170; k++) {
      const a = rnd() * 6.2832, rad = Math.sqrt(rnd()) * 0.96;
      crater(Math.cos(a) * rad, Math.sin(a) * rad, 0.008 + 0.075 * Math.pow(rnd(), 3.2));
    }
    const rayCrater = (ux, uy, cr, rays, len) => {
      x.save();
      x.translate(r + ux * r, r + uy * r);
      const hr = len * r * 0.5, hg = x.createRadialGradient(0, 0, 0, 0, 0, hr);
      hg.addColorStop(0, 'rgba(255,255,255,0.2)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = hg; x.beginPath(); x.arc(0, 0, hr, 0, 6.2832); x.fill();
      for (let k = 0; k < rays; k++) {
        const a = rnd() * 6.2832, l = len * r * (0.45 + 0.55 * rnd()), w = 0.03 + 0.04 * rnd();
        const lg = x.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
        lg.addColorStop(0, 'rgba(255,255,255,0.12)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = lg; x.beginPath(); x.moveTo(0, 0);
        x.lineTo(Math.cos(a - w) * l, Math.sin(a - w) * l); x.lineTo(Math.cos(a + w) * l, Math.sin(a + w) * l);
        x.closePath(); x.fill();
      }
      x.restore();
      crater(ux, uy, cr);
    };
    rayCrater(-0.12, 0.62, 0.05, 22, 0.5);
    rayCrater(-0.38, -0.02, 0.035, 12, 0.28);
    return x.getImageData(0, 0, d, d);
  }

  function build() {
    const drawD = 2 * R * HALO;
    const sc = Math.min(dpr, 900 / drawD);
    const size = Math.max(8, Math.ceil(drawD * sc)), m = size / 2, r = R * sc;
    const dd = Math.max(8, Math.ceil(r * 2));
    const sd0 = Math.max(8, Math.ceil(dd * MOON.SOFT));
    if (!surf || surfKey !== sd0) { surf = buildSurface(sd0); surfKey = sd0; }
    spr = STATES.map(s => {
      const k = document.createElement('canvas');
      k.width = k.height = size;
      const g = k.getContext('2d');
      let h = g.createRadialGradient(m, m, r * 0.9, m, m, m);
      for (const [p, f] of [[0, 1], [0.2, 0.55], [0.45, 0.2], [0.75, 0.05], [1, 0]]) h.addColorStop(p, `rgba(${s.rgb},${s.ha * f})`);
      g.fillStyle = h; g.fillRect(0, 0, size, size);
      h = g.createRadialGradient(m, m, r * 0.95, m, m, r * 1.18);
      for (const [p, f] of [[0, 1], [0.4, 0.35], [1, 0]]) h.addColorStop(p, `rgba(${s.bloom},${s.ba * f})`);
      g.fillStyle = h; g.fillRect(0, 0, size, size);
      const out = new ImageData(sd0, sd0), sd = surf.data, od = out.data;
      for (let q = 0; q < sd.length; q += 4) {
        if (!sd[q + 3]) continue;
        s.tint(sd[q] / 255, T);
        od[q] = Math.min(255, T[0] * 255); od[q + 1] = Math.min(255, T[1] * 255); od[q + 2] = Math.min(255, T[2] * 255); od[q + 3] = sd[q + 3];
      }
      const dc = document.createElement('canvas'); dc.width = dc.height = sd0;
      dc.getContext('2d').putImageData(out, 0, 0);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      if ('filter' in g) g.filter = `blur(${(r * MOON.BLUR).toFixed(1)}px)`;
      g.drawImage(dc, m - dd / 2, m - dd / 2, dd, dd);
      if ('filter' in g) g.filter = 'none';
      return k;
    });
  }

  function resize(force) {
    if (!on) return;
    const w = game.clientWidth, h = game.clientHeight;
    if (!w || !h) return;
    let d = Math.min(window.devicePixelRatio || 1, 1);
    while (w * h * d * d > 1.4e6 && d > 0.75) d = Math.max(0.75, d - 0.05);
    if (!force && w === W && h === H && d === dpr) return;
    W = w; H = h; dpr = d;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    R = Math.min(w * MOON.SIZE_W, h * MOON.SIZE_H);
    cx = w / 2; cy = h * MOON.CENTER_Y;
    build();
    lastKey = '';
  }

  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    if (vis <= 0.01 || !spr.length) return;
    const dsz = 2 * R * HALO * dpr;
    const x = cx * dpr - dsz / 2, y = cy * dpr - dsz / 2;
    const i = Math.min(1, Math.floor(L)), f = L - i;
    c.globalAlpha = vis;
    c.drawImage(spr[i], x, y, dsz, dsz);
    if (f > 0.005) { c.globalAlpha = vis * f; c.drawImage(spr[i + 1], x, y, dsz, dsz); }
    c.globalAlpha = 1;
  }

  return {
    start() {
      on = true; vis = 0; L = 0; lastKey = '';
      cv.style.display = 'block';
      cv.classList.remove('lit');
      resize(true);
    },
    clear() {
      on = false;
      cv.style.display = 'none';
      cv.classList.remove('lit');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
    },
    resize,
    update(dt) {
      if (!on) return;
      if (!W) { resize(true); if (!W) return; }
      const target = combo >= MOON.RED_AT ? 2 : combo >= MOON.WHITE_AT ? 1 : 0;
      if (L !== target) {
        const step = dt / (target > L ? MOON.UP_MS : MOON.DOWN_MS);
        L = target > L ? Math.min(target, L + step) : Math.max(target, L - step);
      }
      if (vis < 1) vis = Math.min(1, vis + dt / 900);
      const key = vis.toFixed(2) + '|' + L.toFixed(2);
      if (key === lastKey) return;
      lastKey = key;
      draw();
      cv.classList.toggle('lit', L > 0.5);
    },
  };
})();
