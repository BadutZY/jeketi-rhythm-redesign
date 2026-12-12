/* ==========================================================================
   FIELD RENDERER
   --------------------------------------------------------------------------
   Tata letak dan gambar lintasan: note, hold, tanda treasure dan efek flashlight
   di canvas, serta ukur ulang saat ukuran layar berubah.
   ========================================================================== */

function measureLane() { layoutField(); if (songFx && songFx.resize) songFx.resize(); }
if ('ResizeObserver' in window) new ResizeObserver(measureLane).observe(playfieldEl);
window.addEventListener('resize', measureLane);

function rgbaOf(hex, a) {
  let c = _rgbCache[hex];
  if (!c) {
    const h = hex.replace('#', '');
    const f = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
    c = _rgbCache[hex] = [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  }
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

const sAt = (y) => (y - FIELD.yH) / (FIELD.hitY - FIELD.yH);
const yAt = (s) => FIELD.yH + (FIELD.hitY - FIELD.yH) * s;
const laneX = (lane, s) => FIELD.cx + (lane - 1.5) * FIELD.lw * s;
const edgeX = (k, s) => FIELD.cx + (k - 2) * FIELD.lw * s;
function timeToScale(t) {
  if (t > 1.3) t = 1.3;
  return 1 / (Z_FAR - (Z_FAR - 1) * t);
}
function tierVariant() {
  if (currentSong && currentSong.noteJump && combo >= currentSong.noteJump) return 3;
  const t = getTier(combo); return t >= 4 ? 3 : t >= 3 ? 2 : t >= 2 ? 1 : 0;
}

function cardStripBottom() {
  const c = document.querySelector('.card-cheer .pos-c') || document.querySelector('.card-cheer .cc-card');
  if (!c) return 0;
  const r = c.getBoundingClientRect();
  return r.height > 0 ? r.bottom - FIELD.top : 0;
}

function layoutField() {
  const W = playfieldEl.clientWidth, H = playfieldEl.clientHeight;
  if (!W || !H) return;
  const F = FIELD;
  const dprCap = qLowRes ? LITE_DPR : OPT.gfx ? (COARSE ? 1.25 : 1.5) : 1;
  const pxCap = qLowRes ? 0.55e6 : OPT.gfx ? (COARSE ? 0.8e6 : 1.0e6) : (COARSE ? 0.8e6 : 1.0e6), dprMin = qLowRes ? 0.5 : COARSE ? 0.6 : 1;
  let dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  while (W * H * dpr * dpr > pxCap && dpr > dprMin) dpr = Math.max(dprMin, dpr - 0.25);
  layoutVer++;
  const r = playfieldEl.getBoundingClientRect();
  const strip = cardStripBottom();
  const topY = strip > 0 ? Math.min(Math.round(strip + 6), Math.round(H * 0.34)) : 0;
  if (F.lw && W === F.W && H === F.H && dpr === F.dpr && Math.abs(topY - F.topY) < 2) return;
  F.left = r.left; F.top = r.top; F.topY = topY;
  F.W = W; F.H = H; F.dpr = dpr; F.cx = W / 2;
  // mode 2 pemain: lintasan mengisi hampir seluruh panelnya (panel kiri dan kanan sama lebar)
  const fieldW = Math.min(W * (VS.on ? 0.94 : 0.58), H * 1.15, 820);
  F.lw = fieldW / 4;
  F.hitY = Math.round(H * 0.78);
  F.yH = (F.topY - F.hitY * S_FAR) / (1 - S_FAR);
  F.recH = F.lw * 0.42;
  F.noteW = F.lw * 0.88;
  F.noteH = F.lw * 0.34;
  for (const cv of fieldCanvases()) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  buildSprites();
  drawStatic();
  vsEach(() => drawField(getSongTime(), 16));
  if (VS.on) vsLayoutHints();
}
// semua canvas lintasan (dua pemain di mode versus)
function fieldCanvases() {
  return VS.on ? VS.slots.flatMap((s) => [s.fieldCv, s.fieldBgCv]) : [fieldCv, fieldBgCv];
}

function buildSprites() {
  const F = FIELD;
  const COLS = noteCols();
  const pad = Math.ceil(F.lw * 0.14), w = F.noteW, h = F.noteH, k = F.dpr * 1.15;
  COLS.forEach((c, i) => {
    c.h0 = rgbaOf(c.hex, 0.25); c.h1 = rgbaOf(c.hex, 0.7); c.h2 = rgbaOf(c.hex, 0.9); c.hk = rgbaOf(c.hex, 0.95); c._ug = null;
    const cv = (NOTE_SPR[i] && NOTE_SPR[i].cv) || document.createElement('canvas');
    cv.width = Math.ceil((w + 2 * pad) * k);
    cv.height = Math.ceil((h + 2 * pad) * k);
    const g = cv.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w + 2 * pad, h + 2 * pad);
    const rad = h * 0.42;
    g.shadowColor = c.glow; g.shadowBlur = pad * 0.9;
    g.fillStyle = c.bot; rr(g, pad, pad, w, h, rad); g.fill();
    g.shadowBlur = 0;
    const gr = g.createLinearGradient(0, pad, 0, pad + h);
    gr.addColorStop(0, c.top); gr.addColorStop(1, c.bot);
    g.fillStyle = gr; rr(g, pad, pad, w, h, rad); g.fill();
    g.save(); rr(g, pad, pad, w, h, rad); g.clip();
    g.fillStyle = c.lo; g.fillRect(pad, pad + h * 0.86, w, h * 0.14);
    g.restore();
    g.fillStyle = c.hi; g.globalAlpha = 0.9;
    rr(g, pad + h * 0.3, pad + h * 0.1, w - h * 0.6, h * 0.15, h * 0.075); g.fill();
    g.globalAlpha = 1;
    if (c.rim) { g.strokeStyle = c.rim; g.lineWidth = 1.6; rr(g, pad, pad, w, h, rad); g.stroke(); }
    NOTE_SPR[i] = { cv, w: w + 2 * pad, h: h + 2 * pad };
  });
  buildFlares();
}

function buildFlares() {
  const glow = (hex) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 96;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, rgbaOf(hex, 0.55));
    gr.addColorStop(0.25, rgbaOf(hex, 0.32));
    gr.addColorStop(0.6, rgbaOf(hex, 0.1));
    gr.addColorStop(1, rgbaOf(hex, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
    return cv;
  };
  FLARE_SPR.perfect = glow(fxColor('perfect'));
  FLARE_SPR.great = glow(fxColor('great'));
  FLARE_SPR.core = glow('#ffffff');
  const col = document.createElement('canvas'); col.width = 48; col.height = 192;
  const g = col.getContext('2d');
  const v = g.createLinearGradient(0, 192, 0, 0);
  v.addColorStop(0, rgbaOf(fxColor('perfect'), 0.5)); v.addColorStop(0.4, rgbaOf(fxColor('perfect'), 0.2)); v.addColorStop(1, rgbaOf(fxColor('perfect'), 0));
  g.fillStyle = v; g.fillRect(0, 0, 48, 192);
  g.globalCompositeOperation = 'destination-in';
  const hz = g.createLinearGradient(0, 0, 48, 0);
  hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(0.5, 'rgba(0,0,0,1)'); hz.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hz; g.fillRect(0, 0, 48, 192);
  FLARE_SPR.col = col;
}

function spawnFlare(lane, name) {
  const big = name === 'PERFECT';
  if (!big && name !== 'GREAT') return;
  if (fxFlares.length >= 10) fxFlares.shift();
  fxFlares.push({ lane, t0: performance.now(), big });
}

function drawStatic() { vsEach(drawStaticOne); }
function drawStaticOne() {
  const F = FIELD, c = bgCtx;
  c.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
  c.clearRect(0, 0, F.W, F.H);
  const y0 = F.topY, s0 = sAt(y0), s1 = sAt(F.H);
  c.beginPath();
  c.moveTo(edgeX(0, s0), y0); c.lineTo(edgeX(4, s0), y0);
  c.lineTo(edgeX(4, s1), F.H); c.lineTo(edgeX(0, s1), F.H);
  c.closePath();
  const g = c.createLinearGradient(0, y0, 0, F.H);
  g.addColorStop(0, TH ? TH.track[0] : 'rgba(20,8,40,0)');
  g.addColorStop(0.4, TH ? TH.track[1] : 'rgba(34,12,60,0.55)');
  g.addColorStop(1, TH ? TH.track[2] : 'rgba(70,18,80,0.78)');
  c.fillStyle = g; c.fill();
  c.lineWidth = 1.5; c.strokeStyle = TH ? TH.edge : 'rgba(255,170,215,0.16)';
  for (let k = 1; k <= 3; k++) { c.beginPath(); c.moveTo(edgeX(k, s0), y0); c.lineTo(edgeX(k, s1), F.H); c.stroke(); }
  const rg = c.createLinearGradient(0, y0, 0, y0 + (F.H - y0) * 0.3);
  rg.addColorStop(0, TH ? 'rgba(255,170,185,0)' : 'rgba(255,196,228,0)'); rg.addColorStop(1, TH ? TH.rail : 'rgba(255,196,228,0.9)');
  c.lineWidth = 3; c.strokeStyle = rg;
  c.shadowColor = TH ? TH.railGlow : 'rgba(255,107,166,0.9)'; c.shadowBlur = 12;
  for (const k of [0, 4]) { c.beginPath(); c.moveTo(edgeX(k, s0), y0); c.lineTo(edgeX(k, s1), F.H); c.stroke(); }
  c.shadowBlur = 0;

  const padTop = F.hitY - F.recH / 2, sA = sAt(padTop), sB = sAt(F.H);
  for (let i = 0; i < 4; i++) {
    c.globalAlpha = 0.10; c.fillStyle = TH ? TH.lane : '#ff6ba6';
    c.beginPath();
    c.moveTo(edgeX(i, sA) + 1, padTop); c.lineTo(edgeX(i + 1, sA) - 1, padTop);
    c.lineTo(edgeX(i + 1, sB) - 1, F.H); c.lineTo(edgeX(i, sB) + 1, F.H);
    c.closePath(); c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = TH ? TH.padLine : 'rgba(255,205,230,0.85)';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(edgeX(i, sA) + 1, padTop); c.lineTo(edgeX(i + 1, sA) - 1, padTop); c.stroke();
    c.strokeStyle = TH ? TH.recStroke : 'rgba(255,107,166,0.65)';
    c.lineWidth = 2.5;
    rr(c, laneX(i, 1) - F.noteW * 0.52, F.hitY - F.recH / 2, F.noteW * 1.04, F.recH, F.recH * 0.4);
    c.stroke();
  }
}

function holdUnitGradient(c, colr, holding) {
  const g = colr._ug || (colr._ug = [null, null]), k = holding ? 1 : 0;
  if (!g[k]) {
    const gr = c.createLinearGradient(0, 0, 0, 1);
    gr.addColorStop(0, colr.h0);
    gr.addColorStop(1, holding ? colr.h2 : colr.h1);
    g[k] = gr;
  }
  return g[k];
}
function holdPath(c, cxT, bwT, yT, cxH, bwH, yH) {
  c.beginPath();
  c.moveTo(cxT - bwT / 2, yT); c.lineTo(cxT + bwT / 2, yT);
  c.lineTo(cxH + bwH / 2, yH); c.lineTo(cxH - bwH / 2, yH);
  c.closePath();
}

let TZ_SPR = null;
function treasureSprite(spr) {
  const F = FIELD, k = F.dpr;
  if (TZ_SPR && TZ_SPR.w === spr.w && TZ_SPR.h === spr.h && TZ_SPR.k === k) return TZ_SPR;
  const cv = (TZ_SPR && TZ_SPR.cv) || document.createElement('canvas');
  cv.width = Math.ceil(spr.w * k); cv.height = Math.ceil(spr.h * k);
  const g = cv.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  const W = spr.w, H = spr.h, pad = Math.ceil(F.lw * 0.14), bw = F.noteW, bh = F.noteH;
  g.shadowColor = 'rgba(255,214,70,1)'; g.shadowBlur = pad * 1.5;
  g.lineWidth = Math.max(3, bh * 0.1); g.strokeStyle = '#ffe27a';
  rr(g, pad, pad, bw, bh, bh * 0.42); g.stroke(); g.stroke();
  g.shadowBlur = 0;
  const cw = Math.min(bw * 0.34, bh * 0.95), ch = cw * 0.72, x0 = W / 2 - cw / 2, y0 = H / 2 - ch / 2;
  g.lineWidth = 1.5; g.strokeStyle = '#3a1c08';
  g.fillStyle = '#7a3d14'; rr(g, x0, y0 + ch * 0.38, cw, ch * 0.62, cw * 0.08); g.fill(); g.stroke();
  g.fillStyle = '#b4652a'; rr(g, x0, y0, cw, ch * 0.46, cw * 0.2); g.fill(); g.stroke();
  g.fillStyle = '#ffd23f';
  g.fillRect(W / 2 - cw * 0.07, y0, cw * 0.14, ch);
  g.fillRect(x0, y0 + ch * 0.38, cw, ch * 0.07);
  g.fillStyle = '#3a1c08'; g.fillRect(W / 2 - cw * 0.035, y0 + ch * 0.46, cw * 0.07, ch * 0.14);
  TZ_SPR = { cv, w: spr.w, h: spr.h, k };
  return TZ_SPR;
}
function drawTreasureMark(c, spr, x, y, s, na, wall) {
  const t = treasureSprite(spr);
  const pulse = 0.5 + 0.5 * Math.sin(wall / 160);
  const hr = Math.max(spr.w, spr.h) * s * (0.95 + 0.15 * pulse);
  const hg = c.createRadialGradient(x, y, 0, x, y, hr);
  hg.addColorStop(0, 'rgba(255,230,110,0.75)');
  hg.addColorStop(0.45, 'rgba(255,205,50,0.38)');
  hg.addColorStop(1, 'rgba(255,200,40,0)');
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = na * (0.65 + 0.35 * pulse);
  c.fillStyle = hg;
  c.fillRect(x - hr, y - hr, hr * 2, hr * 2);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = na * (0.85 + 0.15 * pulse);
  c.drawImage(t.cv, x - spr.w * s / 2, y - spr.h * s / 2, spr.w * s, spr.h * s);
  c.globalAlpha = na;
}

function drawField(now, dt) {
  const F = FIELD;
  if (!F.W) return;
  const c = ctx, wall = performance.now();
  c.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
  c.clearRect(0, 0, F.W, F.H);

  const padTop = F.hitY - F.recH / 2;
  const sA = sAt(padTop), sB = sAt(F.H);

  for (let i = 0; i < 4; i++) {
    const down = lanePressedState[i];
    const target = down ? 0.32 : 0;
    if (beamA[i] > target) beamA[i] = Math.max(target, beamA[i] - dt * 0.004);
    else if (beamA[i] < target) beamA[i] = target;
    if (beamA[i] > 0.02) {
      const yTop = yAt(0.5);
      let gr = beamG[i];
      if (!gr || beamGC[i] !== beamColor[i] || beamGV[i] !== layoutVer) {
        gr = c.createLinearGradient(0, F.hitY, 0, yTop);
        gr.addColorStop(0, rgbaOf(beamColor[i], 0.85));
        gr.addColorStop(1, rgbaOf(beamColor[i], 0));
        beamG[i] = gr; beamGC[i] = beamColor[i]; beamGV[i] = layoutVer;
      }
      c.globalAlpha = Math.min(1, beamA[i]);
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(edgeX(i, 1), F.hitY); c.lineTo(edgeX(i + 1, 1), F.hitY);
      c.lineTo(edgeX(i + 1, 0.5), yTop); c.lineTo(edgeX(i, 0.5), yTop);
      c.closePath(); c.fill();
    }
    let col = TH ? TH.lane : '#ff6ba6', a = 0;
    if (wall < laneHitUntil[i]) { col = laneHitColor[i]; a = 0.5; }
    else if (down) a = 0.38;
    else if (wall < laneFlashUntil[i]) a = 0.22;
    if (a > 0) {
      c.globalAlpha = (a - 0.10) / 0.90; c.fillStyle = col;
      c.beginPath();
      c.moveTo(edgeX(i, sA) + 1, padTop); c.lineTo(edgeX(i + 1, sA) - 1, padTop);
      c.lineTo(edgeX(i + 1, sB) - 1, F.H); c.lineTo(edgeX(i, sB) + 1, F.H);
      c.closePath(); c.fill();
      c.globalAlpha = 1;
    }
    if (down) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(edgeX(i, sA) + 1, padTop); c.lineTo(edgeX(i + 1, sA) - 1, padTop); c.stroke();
      c.lineWidth = 3;
      rr(c, laneX(i, 1) - F.noteW * 0.52, F.hitY - F.recH / 2, F.noteW * 1.04, F.recH, F.recH * 0.4);
      c.stroke();
    }
  }
  c.globalAlpha = 1;

  const LM = !!(TH && TH.byLane);
  const v = LM ? 0 : tierVariant();
  const spr0 = NOTE_SPR[v];
  const MT = window.Mods && Mods.TUNE;
  const hdOn = !!(RUN_MODS.hd && MT), flOn = !!(RUN_MODS.fl && MT);
  // Hidden: setelah MISS, note terlihat normal lagi (hdK = 1), lalu memudar kembali di 500 ms terakhir.
  const hdK = hdOn && hdRevealUntil > wall ? Math.min(1, (hdRevealUntil - wall) / 500) : 0;
  if (flOn) drawFlashlightDim(c, MT);
  if (spr0) {
    const cols = noteCols(), colr0 = cols[v];
    for (let i = 0; i < active.length; i++) {
      const n = active[i];
      if (n.judged) continue;
      const spr = LM ? NOTE_SPR[n.lane] : spr0, colr = LM ? cols[n.lane] : colr0;
      const tHead = (now - (n.time - APPROACH_TIME)) / APPROACH_TIME;
      if (tHead < 0) continue;
      let na = (tHead < 0.12 ? tHead / 0.12 : 1) * introNoteK;
      if (!n.holding) {                      // note yang sedang ditahan (hold) selalu terlihat penuh
        if (hdOn) {                          // HIDDEN: memudar sebelum garis
          const f = (tHead - MT.HD_FADE_START) / (MT.HD_FADE_END - MT.HD_FADE_START);
          const ma = 1 - (f < 0 ? 0 : f > 1 ? 1 : f);
          na *= ma + (1 - ma) * hdK;
        } else if (flOn) {                   // FLASHLIGHT: baru tampak saat sudah dekat garis
          const f = (tHead - MT.FL_FADE_START) / (MT.FL_FADE_END - MT.FL_FADE_START);
          na *= f < 0 ? 0 : f > 1 ? 1 : f;
        }
        if (na < 0.012) continue;
      }
      if (na !== c.globalAlpha) c.globalAlpha = na;
      if (n.dur > 0) {
        const tTail = Math.max(0, (now - (n.time + n.dur - APPROACH_TIME)) / APPROACH_TIME);
        const th = n.holding ? Math.min(tHead, 1) : tHead;
        const sH = timeToScale(th), sT = timeToScale(tTail);
        const yH = yAt(sH), yT = yAt(sT);
        if (yH > yT) {
          const cxH = laneX(n.lane, sH), cxT = laneX(n.lane, sT);
          const bwH = F.noteW * 0.78 * sH, bwT = F.noteW * 0.78 * sT;
          if (FLAT_HOLD || fxLight()) {
            c.fillStyle = n.holding ? colr.h2 : colr.h1;
            holdPath(c, cxT, bwT, yT, cxH, bwH, yH); c.fill();
          } else {
            c.translate(0, yT); c.scale(1, yH - yT);
            c.fillStyle = holdUnitGradient(c, colr, n.holding);
            holdPath(c, cxT, bwT, 0, cxH, bwH, 1); c.fill();
            c.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
            holdPath(c, cxT, bwT, yT, cxH, bwH, yH);
          }
          c.strokeStyle = colr.hk; c.lineWidth = 2;
          c.stroke();
        }
        const w = spr.w * sH, h = spr.h * sH;
        c.drawImage(spr.cv, laneX(n.lane, sH) - w / 2, yH - h / 2, w, h);
      } else {
        const s = timeToScale(tHead), y = yAt(s);
        if (y - 40 > F.H) continue;
        const w = spr.w * s, h = spr.h * s;
        c.drawImage(spr.cv, laneX(n.lane, s) - w / 2, y - h / 2, w, h);
        if (n.treasure) drawTreasureMark(c, spr, laneX(n.lane, s), y, s, na, wall);
      }
    }
    c.globalAlpha = 1;
  }

  for (let i = fxPops.length - 1; i >= 0; i--) {
    const p = fxPops[i], age = (wall - p.t0) / 280;
    if (age >= 1) { fxPops[i] = fxPops[fxPops.length - 1]; fxPops.pop(); continue; }
    const sp = NOTE_SPR[p.v];
    if (!sp) continue;
    const k = 1 + 0.8 * age, w = sp.w * k, h = sp.h * k;
    c.globalAlpha = 1 - age;
    c.drawImage(sp.cv, laneX(p.lane, 1) - w / 2, F.hitY - h / 2, w, h);
  }
  c.globalAlpha = 1;

  if (fxFlares.length && FLARE_SPR.perfect) {
    c.globalCompositeOperation = 'lighter';
    for (let i = fxFlares.length - 1; i >= 0; i--) {
      const f = fxFlares[i], age = (wall - f.t0) / (f.big ? 470 : 260);
      if (age >= 1) { fxFlares[i] = fxFlares[fxFlares.length - 1]; fxFlares.pop(); continue; }
      const x = laneX(f.lane, 1), inv = 1 - age;
      if (f.big && qRung < 2 && !PHONE_FX) {
        const ch = F.hitY * 0.46 * (0.5 + 0.5 * age), cw = F.noteW * 0.68 * (1 - 0.3 * age);
        c.globalAlpha = inv * inv * 0.55;
        c.drawImage(FLARE_SPR.col, x - cw / 2, F.hitY - ch, cw, ch);
      }
      const sz = F.noteW * (f.big ? 1.2 + 0.9 * age : 0.95 + 0.5 * age);
      c.globalAlpha = (f.big ? 0.7 : 0.32) * inv * inv;
      c.drawImage(f.big ? FLARE_SPR.perfect : FLARE_SPR.great, x - sz / 2, F.hitY - sz * 0.35, sz, sz * 0.7);
      if (f.big && FLARE_SPR.core && qRung < 2 && !PHONE_FX) {
        const cz = F.noteW * (0.7 + 0.5 * age), ci = 1 - age;
        c.globalAlpha = 0.6 * ci * ci * ci;
        c.drawImage(FLARE_SPR.core, x - cz / 2, F.hitY - cz * 0.35, cz, cz * 0.7);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  for (let i = fxRings.length - 1; i >= 0; i--) {
    const r = fxRings[i], age = (wall - r.t0) / 500;
    if (age >= 1) { ringFree.push(r); fxRings[i] = fxRings[fxRings.length - 1]; fxRings.pop(); continue; }
    if (age < 0) continue;
    const k = (1 + 1.4 * age) * (r.m || 1);
    const w = F.noteW * 1.04 * k, h = F.recH * k;
    c.globalAlpha = age < 0.4 ? 1 - age * 0.75 : 0.7 * (1 - (age - 0.4) / 0.6);
    c.strokeStyle = r.col; c.lineWidth = r.lw || 2.5;
    rr(c, laneX(r.lane, 1) - w / 2, F.hitY - h / 2, w, h, h * 0.4);
    c.stroke();
  }
  for (let i = fxParts.length - 1; i >= 0; i--) {
    const p = fxParts[i], age = (wall - p.t0) / 550;
    if (age >= 1) { partFree.push(p); fxParts[i] = fxParts[fxParts.length - 1]; fxParts.pop(); continue; }
    const e = 1 - (1 - age) * (1 - age);
    c.globalAlpha = 1 - age;
    const px = p.x + Math.cos(p.a) * p.d * e, py = p.y + Math.sin(p.a) * p.d * e;
    const spr = particleSprite(p.col, !!p.star);
    const sz = p.star ? p.r * 1.9 * (1 - 0.65 * age) * 2 : p.r * (1 - 0.7 * age) * 2 * (16 / 14);
    c.drawImage(spr, px - sz / 2, py - sz / 2, sz, sz);
  }
  c.globalAlpha = 1;
}

// Flashlight: bagian atas lintasan digelapkan (cache gradient per layout).
let flGrad = null, flGradVer = -1, flGradDark = -1;
function drawFlashlightDim(c, T) {
  const F = FIELD;
  const yEnd = yAt(timeToScale(T.FL_FADE_START));
  if (!(yEnd > 2)) return;
  if (!flGrad || flGradVer !== layoutVer || flGradDark !== T.FL_DARK) {
    const y0 = Math.min(F.yH, yEnd - 1);
    flGrad = c.createLinearGradient(0, y0, 0, yEnd);
    flGrad.addColorStop(0, 'rgba(6, 3, 16, ' + T.FL_DARK + ')');
    flGrad.addColorStop(1, 'rgba(6, 3, 16, 0)');
    flGradVer = layoutVer; flGradDark = T.FL_DARK;
  }
  c.globalAlpha = 1;
  c.fillStyle = flGrad;
  c.fillRect(0, 0, F.W, yEnd);
}
