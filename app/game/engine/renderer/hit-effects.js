/* ==========================================================================
   HIT EFFECTS
   --------------------------------------------------------------------------
   Partikel, gelombang, kilatan lajur, kilatan layar dan getar layar saat menekan note.
   ========================================================================== */

const partSprCache = {};
function particleSprite(col, star) {
  const k = (star ? 's' : 'd') + col;
  let s = partSprCache[k];
  if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 32;
  const g = s.getContext('2d');
  g.fillStyle = col; g.beginPath();
  if (star) {
    const sr = 15, m = 16;
    g.moveTo(m, m - sr);
    g.quadraticCurveTo(m, m, m + sr, m);
    g.quadraticCurveTo(m, m, m, m + sr);
    g.quadraticCurveTo(m, m, m - sr, m);
    g.quadraticCurveTo(m, m, m, m - sr);
  } else g.arc(16, 16, 14, 0, 6.2832);
  g.fill();
  return (partSprCache[k] = s);
}

function fxColor(j) { const k = String(j).toLowerCase(); return (TH && TH.fx[k]) || FX_COL[k] || ACCENT(); }

function addRing(lane, col, t0, m, lw) {
  const r = fxRings.length >= 12 ? fxRings.shift() : (ringFree.pop() || {});
  r.lane = lane; r.col = col; r.t0 = t0; r.m = m; r.lw = lw;
  fxRings.push(r);
}
function releaseFx() {
  while (fxRings.length) ringFree.push(fxRings.pop());
  while (fxParts.length) partFree.push(fxParts.pop());
  fxPops.length = 0; fxFlares.length = 0;
}

function spawnShockwave(laneIndex, judgement, count) {
  const isP = String(judgement).toLowerCase() === 'perfect';
  let n = fxLite() ? 0 : fxLight() ? (isP ? 2 : 1) : Math.min(count, 2);
  if (PHONE_FX && n > 1) n = 1;
  const col = fxColor(judgement), t = performance.now();
  for (let i = 0; i < n; i++) addRing(laneIndex, col, t + i * 70, 0, 0);
  if (isP && n > 0) addRing(laneIndex, '#ffffff', t, 1.7, 3.5);
}

function spawnParticles(laneIndex, judgement, count) {
  const isP = String(judgement).toLowerCase() === 'perfect';
  const pk = qRung >= 2 ? 0.5 : !OPT.gfx ? (isP ? 0.8 : 0.4) : qRung >= 1 ? 0.75 : 1;
  let n = fxLite() ? 0 : Math.round(count * pk * (COARSE ? 0.6 : 1));
  if (PHONE_FX && n > 4) n = 4;
  const col = fxColor(judgement), t = performance.now();
  const x = laneX(laneIndex, 1), y = FIELD.hitY, sc = Math.max(0.6, FIELD.lw / 110);
  for (let i = 0; i < n && fxParts.length < 64; i++) {
    const p = partFree.pop() || {};
    p.x = x; p.y = y; p.t0 = t;
    p.col = isP && (i & 1) ? '#ffffff' : col;
    p.a = (Math.PI * 2 * i / n) + Math.random() * 0.4;
    p.d = (60 + Math.random() * (isP ? 100 : 70)) * sc * (isP ? 1.25 : 1);
    p.r = isP ? 5.5 : 4.5;
    p.star = isP;
    fxParts.push(p);
  }
}

function flashLane(i) { laneFlashUntil[i] = performance.now() + 160; }

function flashJudgementLine(laneIndex, judgement) {
  const j = String(judgement).toLowerCase();
  if (j === 'miss') return;
  laneHitColor[laneIndex] = fxColor(j);
  laneHitUntil[laneIndex] = performance.now() + 180;
}

function beamHit(laneIndex, judgementName) {
  const j = JUDGE[judgementName];
  beamColor[laneIndex] = TH ? TH.hex : (j ? j.beam : '#ff5252');
  if (fxLight()) return;
  beamA[laneIndex] = judgementName === 'PERFECT' ? 1 : 0.85;
}

function setLanePressed(laneIndex, pressed) { lanePressedState[laneIndex] = pressed; }

function triggerScreenFlash() {
  if (!SCREEN_FLASH) return;
  screenFlash.classList.add('active');
  setTimeout(() => screenFlash.classList.remove('active'), 80);
}

function triggerMissFlash(kind) {
  missFlash.classList.toggle('bad', kind === 'bad');
  missFlash.classList.add('active');
  setTimeout(() => missFlash.classList.remove('active'), kind === 'bad' ? 100 : 130);
}

let shakeAnim = null;
function shakeScreen(intensity) {
  if (fxMid() || PHONE_FX) return;
  if (mode === 'playing' || mode === 'countdown') return;
  const s = Math.min(SHAKE_MAX, intensity * SHAKE_SCALE);
  if (s < 0.2) return;
  if (shakeAnim) shakeAnim.cancel();
  const shakeTarget = game;
  shakeAnim = shakeTarget.animate([
    { transform: 'translate3d(0, 0, 0)' },
    { transform: `translate3d(${-s}px, ${0.6 * s}px, 0)`, offset: 0.25 },
    { transform: `translate3d(${0.9 * s}px, ${-0.7 * s}px, 0)`, offset: 0.5 },
    { transform: `translate3d(${-0.5 * s}px, ${-0.4 * s}px, 0)`, offset: 0.75 },
    { transform: 'translate3d(0, 0, 0)' },
  ], { duration: 110, easing: 'ease-out' });
}
