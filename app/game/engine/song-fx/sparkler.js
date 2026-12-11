/* ==========================================================================
   SPARKLER FX
   --------------------------------------------------------------------------
   Efek kembang api / sparkler untuk lagu dengan fx: 'sparkler'.
   ========================================================================== */

const SPARK = {
  FIRST_AT: 48, MORE_AT: 100, FIREWORK_AT: 200, FIREWORK2_AT: 300,
  DARK: 0.5,
  SPOTS: [[0.14, 0.64], [0.86, 0.58], [0.22, 0.30], [0.78, 0.26]],
  FIREWORKS: [
    { x: 0.5, y: 0.32, size: 0.40, delay: 0,   col: 0 },
    { x: 0.5, y: 0.27, size: 0.48, delay: 1.5, col: 1 },
  ],
  FIREWORKS2: [
    { x: 0.36, y: 0.30, size: 0.38, delay: 0,   col: 0 },
    { x: 0.64, y: 0.27, size: 0.42, delay: 1.2, col: 1 },
    { x: 0.5,  y: 0.24, size: 0.55, delay: 2.6, col: 2 },
  ],
  UP_MS: 700, DOWN_MS: 500,
};
const FW_COLS = [{ hi: 'rgb(255,242,205)', lo: 'rgb(255,168,72)' }, { hi: 'rgb(255,232,215)', lo: 'rgb(255,140,115)' }, { hi: 'rgb(255,226,185)', lo: 'rgb(255,118,88)' }];

function fireworkSound(kind) {
  try {
    ensureAudio();
    if (kind === 'launch') {
      uTone(520, { dur: 0.58, to: 1900, vol: 0.05, lp: 3200 });
      uNoise({ type: 'bandpass', from: 900, to: 3600, dur: 0.5, vol: 0.05, q: 2 });
    } else {
      uTone(95, { dur: 0.4, to: 38, vol: 0.34 });
      uNoise({ type: 'lowpass', from: 2600, to: 300, dur: 0.24, vol: 0.22, q: 0.7 });
      uNoise({ type: 'highpass', from: 5000, dur: 0.06, vol: 0.1 });
      for (let k = 0; k < 6; k++) uNoise({ at: 0.1 + Math.random() * 0.95, type: 'highpass', from: 4500 + Math.random() * 3500, dur: 0.03, vol: 0.04 + Math.random() * 0.05 });
    }
  } catch (e) {  }
}

const sparklerFx = (() => {
  const cv = document.createElement('canvas');
  cv.id = 'sparkler-fx';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none;z-index:0;';
  game.insertBefore(cv, game.firstChild);
  const c = cv.getContext('2d');
  const K = COARSE ? 0.32 : 0.4;
  const MAXP = COARSE ? 46 : 74, MAXF = COARSE ? 100 : 150;
  const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

  function sprite(size, stops) {
    const k = document.createElement('canvas');
    k.width = k.height = size;
    const g = k.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(s => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return k;
  }
  const GLOW = sprite(128, [[0, 'rgba(255,215,150,0.55)'], [0.3, 'rgba(255,170,80,0.2)'], [1, 'rgba(255,120,40,0)']]);
  const SGLOW = sprite(128, [[0, 'rgba(255,196,120,0.34)'], [0.25, 'rgba(255,150,70,0.17)'], [0.6, 'rgba(230,100,45,0.06)'], [1, 'rgba(200,80,30,0)']]);
  const CORE = sprite(64, [[0, 'rgba(255,244,222,0.85)'], [0.2, 'rgba(255,224,170,0.6)'], [0.5, 'rgba(255,175,95,0.2)'], [1, 'rgba(255,140,60,0)']]);
  const DOT = sprite(32, [[0, 'rgba(255,250,235,1)'], [0.25, 'rgba(255,225,160,0.7)'], [0.6, 'rgba(255,170,70,0.18)'], [1, 'rgba(255,140,40,0)']]);
  function pool(n) {
    const a = [];
    for (let i = 0; i < n; i++) a.push({ x: 0, y: 0, vx: 0, vy: 0, l: 0, m: 1, w: 1, g: 0, d: 1, o: 1, st: -1, c: 0 });
    let i = 0;
    return {
      a,
      add(x, y, vx, vy, life, w, grav, drag, op, st, col) {
        let p = null;
        for (let t = 0; t < n; t++) { const q = a[i]; i = (i + 1) % n; if (q.l <= 0) { p = q; break; } }
        if (!p) { p = a[i]; i = (i + 1) % n; }
        p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.l = p.m = life; p.w = w; p.g = grav; p.d = drag; p.o = op; p.st = st; p.c = col;
      },
      step(sec) {
        let alive = 0;
        for (let k = 0; k < n; k++) {
          const p = a[k];
          if (p.l <= 0) continue;
          p.l -= sec;
          if (p.l <= 0) continue;
          alive++;
          const e = Math.exp(-p.d * sec);
          p.vx *= e; p.vy = p.vy * e + p.g * sec;
          p.x += p.vx * sec; p.y += p.vy * sec;
        }
        return alive;
      },
      reset() { for (let k = 0; k < n; k++) a[k].l = 0; },
    };
  }
  const S = pool(MAXP), FWP = pool(MAXF);

  let on = false, W = 0, H = 0, sc = 1, vis = 0, Lv = 0, fired = [false, false], lastKey = '', tms = 0, drawAcc = 0;
  const fwList = [];
  const act = [0, 0, 0, 0], acc = [0, 0, 0, 0], accS = [0, 0, 0, 0], tipX = [0, 0, 0, 0], tipY = [0, 0, 0, 0];
  const TL = 0.065, TLF = 0.05;

  function resize(force) {
    if (!on) return;
    const w = game.clientWidth, h = game.clientHeight;
    if (!w || !h) return;
    if (!force && w === W && h === H) return;
    W = w; H = h; sc = Math.max(0.7, Math.min(w, h) / 360);
    cv.width = Math.round(w * K); cv.height = Math.round(h * K);
    lastKey = '';
  }

  function burstFw(f) {
    const R = f.spec.size * H, d = 2.1;
    const n = fxLite() ? 12 : fxLight() ? 22 : COARSE ? 30 : 44;
    for (let k = 0; k < n; k++) {
      const a = (6.2832 * k) / n + (Math.random() - 0.5) * 0.12, r = Math.random();
      let v, life, grav, w;
      if (r < 0.25) { v = R * d * (0.4 + 0.12 * Math.random()); life = 1.0 + 0.5 * Math.random(); grav = 40 * sc; w = 1.5 * sc; }
      else if (r < 0.65) { v = R * d * (0.8 + 0.25 * Math.random()); life = 1.3 + 0.6 * Math.random(); grav = 50 * sc; w = 2.2 * sc; }
      else { v = R * d * (0.7 + 0.2 * Math.random()); life = 1.8 + 0.8 * Math.random(); grav = 150 * sc; w = 1.6 * sc; }
      FWP.add(f.x, f.cy, Math.cos(a) * v, Math.sin(a) * v, life, w, grav, d, 0.9, -1, f.spec.col);
    }
    f.burst = true; f.flash = 1;
    fireworkSound('burst');
  }

  return {
    start() {
      on = true; vis = 0; Lv = 0; fired[0] = fired[1] = false; lastKey = ''; tms = 0;
      act.fill(0); acc.fill(0); accS.fill(0);
      S.reset(); FWP.reset(); fwList.length = 0;
      cv.style.display = 'block';
      resize(true);
    },
    clear() {
      on = false; fwList.length = 0;
      cv.style.display = 'none';
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
    },
    resize,
    update(dt) {
      if (!on) return;
      if (!W) { resize(true); if (!W) return; }
      const sec = dt / 1000;
      tms += dt;

      const target = combo >= SPARK.MORE_AT ? 2 : combo >= SPARK.FIRST_AT ? 1 : 0;
      if (Lv !== target) {
        const st = dt / (target > Lv ? SPARK.UP_MS : SPARK.DOWN_MS);
        Lv = target > Lv ? Math.min(target, Lv + st) : Math.max(target, Lv - st);
      }
      if (vis < 1) vis = Math.min(1, vis + dt / 900);
      let anyAct = false;
      for (let i = 0; i < 4; i++) {
        const th = i === 0 ? 0 : 1 + (i - 1) * 0.15, span = i === 0 ? 0.6 : 0.45;
        act[i] = clamp01((Lv - th) / span);
        if (act[i] > 0.001) anyAct = true;
        tipX[i] = SPARK.SPOTS[i][0] * W + Math.sin(tms / 310 + i * 2.1) * 3 * sc;
        tipY[i] = SPARK.SPOTS[i][1] * H + Math.cos(tms / 270 + i) * 3 * sc;
      }

      for (let ti = 0; ti < 2; ti++) {
        const at = ti ? SPARK.FIREWORK2_AT : SPARK.FIREWORK_AT, list = ti ? SPARK.FIREWORKS2 : SPARK.FIREWORKS;
        if (combo >= at) {
          if (!fired[ti]) {
            fired[ti] = true;
            for (const spec of list) fwList.push({ tier: ti, spec, x: spec.x * W, y0: H * 0.92, ty: spec.y * H, cy: H * 0.92, wait: spec.delay, t: 0, launched: false, burst: false, flash: 0, acc: 0 });
          }
        } else {
          fired[ti] = false;
          for (let i = fwList.length - 1; i >= 0; i--) if (!fwList[i].launched && fwList[i].tier === ti) fwList.splice(i, 1);
        }
      }

      const light = fxLite();
      const rateK = light ? 0.25 : fxLight() ? 0.5 : 1;
      const rate = (COARSE ? 14 : 22) * rateK, srate = (COARSE ? 2.5 : 4) * rateK;
      for (let i = 0; i < 4; i++) {
        if (act[i] <= 0.001) { acc[i] = 0; accS[i] = 0; continue; }
        acc[i] += rate * act[i] * sec;
        while (acc[i] >= 1) {
          acc[i]--;
          const a = Math.random() * 6.2832, sp = (60 + Math.random() * 170) * sc;
          S.add(tipX[i], tipY[i], Math.cos(a) * sp, Math.sin(a) * sp - 20 * sc, 0.3 + Math.random() * 0.5, (0.6 + Math.random() * 0.5) * sc, 230 * sc, 1.8, 0.8, -1, 0);
        }
        accS[i] += srate * act[i] * sec;
        while (accS[i] >= 1) {
          accS[i]--;
          const a = Math.random() * 6.2832, sp = (20 + Math.random() * 90) * sc;
          S.add(tipX[i], tipY[i], Math.cos(a) * sp, Math.sin(a) * sp - 10 * sc, 0.12 + Math.random() * 0.22, (1.2 + Math.random() * 1.2) * sc, 120 * sc, 2.4, 0.8, 0, 0);
        }
      }

      for (let i = fwList.length - 1; i >= 0; i--) {
        const f = fwList[i];
        f.wait -= sec;
        if (f.wait > 0) continue;
        if (!f.launched) { f.launched = true; fireworkSound('launch'); }
        if (!f.burst) {
          f.t += sec;
          const p = Math.min(1, f.t / 0.6);
          f.cy = f.y0 + (f.ty - f.y0) * (1 - (1 - p) * (1 - p));
          f.acc += 40 * sec;
          while (f.acc >= 1) { f.acc--; S.add(f.x + (Math.random() - 0.5) * 3 * sc, f.cy, (Math.random() - 0.5) * 20 * sc, 30 * sc, 0.25 + Math.random() * 0.2, 1.4 * sc, 80 * sc, 1.5, 0.7, -1, 0); }
          if (p >= 1) burstFw(f);
        } else {
          f.flash -= sec * 2.4;
          if (f.flash <= 0) fwList.splice(i, 1);
        }
      }

      const alive = S.step(sec) + FWP.step(sec);
      const key = vis.toFixed(2) + '|' + Lv.toFixed(2);
      if (!alive && !anyAct && !fwList.length && key === lastKey) return;
      drawAcc += dt;
      if (drawAcc < (fxLite() ? 100 : fxLight() ? 66 : 40)) return;
      drawAcc = 0;
      lastKey = key;

      c.setTransform(K, 0, 0, K, 0, 0);
      c.clearRect(0, 0, W, H);
      const D = SPARK.DARK * (1 - 0.36 * Math.min(Lv, 1) - 0.42 * Math.max(0, Lv - 1));
      c.fillStyle = `rgba(16,5,4,${(D * vis).toFixed(3)})`;
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      const boost = 0.6 + 0.4 * clamp01(Lv - 1);
      for (let i = 0; i < 4; i++) {
        if (act[i] <= 0.001) continue;
        const tx = tipX[i], ty = tipY[i], a0 = act[i] * vis;
        const flick = 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(tms / 61 + i * 1.7) * Math.sin(tms / 37 + i * 2.9) + 0.5 * Math.sin(tms / 23 + i));
        const r = H * (i === 0 ? 0.42 : 0.37);
        c.globalAlpha = a0 * flick * boost;
        c.drawImage(SGLOW, tx - r, ty - r, 2 * r, 2 * r);
        const cr = 8 * sc * (0.9 + 0.2 * flick);
        c.globalAlpha = a0 * 0.7;
        c.drawImage(CORE, tx - cr, ty - cr, 2 * cr, 2 * cr);
      }
      for (let pass = 0; pass < 3; pass++) {
        c.strokeStyle = pass === 0 ? 'rgb(255,228,175)' : pass === 1 ? 'rgb(255,172,82)' : 'rgb(232,104,46)';
        for (let k = 0; k < MAXP; k++) {
          const p = S.a[k];
          if (p.l <= 0 || p.st >= 0) continue;
          const f = p.l / p.m;
          if ((f > 0.6 ? 0 : f > 0.28 ? 1 : 2) !== pass) continue;
          c.globalAlpha = Math.min(1, f * 2) * p.o * vis * 0.5;
          c.lineWidth = p.w * (0.6 + 0.4 * f);
          c.beginPath(); c.moveTo(p.x - p.vx * TL, p.y - p.vy * TL); c.lineTo(p.x, p.y); c.stroke();
        }
      }
      for (let k = 0; k < MAXP; k++) {
        const p = S.a[k];
        if (p.l <= 0) continue;
        const f = p.l / p.m;
        if (p.st < 0) {
          if (k % 3) continue;
          const s = 2.6 * sc * (0.6 + 0.4 * f);
          c.globalAlpha = Math.min(1, f * 2) * vis * 0.5;
          c.drawImage(DOT, p.x - s, p.y - s, 2 * s, 2 * s);
        } else {
          const s = p.w * (0.5 + 0.5 * f);
          c.globalAlpha = Math.min(1, f * 2) * (0.4 + 0.6 * Math.abs(Math.sin(tms / 16 + k * 2.3))) * vis * 0.5;
          c.drawImage(DOT, p.x - s, p.y - s, 2 * s, 2 * s);
        }
      }
      for (const f of fwList) {
        if (f.wait > 0) continue;
        if (!f.burst) {
          const s = 6 * sc;
          c.globalAlpha = 0.85 * vis;
          c.drawImage(DOT, f.x - s, f.cy - s, 2 * s, 2 * s);
        } else {
          const r = H * 0.42 * (1 + (1 - f.flash) * 0.3);
          c.globalAlpha = Math.max(0, f.flash) * 0.5 * vis;
          c.drawImage(GLOW, f.x - r, f.cy - r, 2 * r, 2 * r);
        }
      }
      for (let k = 0; k < MAXF; k++) {
        const p = FWP.a[k];
        if (p.l <= 0) continue;
        const f = p.l / p.m, col = FW_COLS[p.c];
        c.strokeStyle = f > 0.45 ? col.hi : col.lo;
        c.globalAlpha = Math.min(1, f * 1.5) * p.o * vis * 0.9;
        c.lineWidth = p.w * (0.6 + 0.4 * f);
        c.beginPath(); c.moveTo(p.x - p.vx * TLF, p.y - p.vy * TLF); c.lineTo(p.x, p.y); c.stroke();
        if (k % 6 === 0) { const s = 3 * sc * (0.5 + 0.5 * f); c.drawImage(DOT, p.x - s, p.y - s, 2 * s, 2 * s); }
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    },
  };
})();
