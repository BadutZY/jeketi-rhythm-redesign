/* ==========================================================================
   GRAPHICS QUALITY
   --------------------------------------------------------------------------
   Kualitas grafis adaptif (turun / naik otomatis sesuai FPS) dan opsi GRAFIS.
   ========================================================================== */

let frameEma = 16.7;
let qRung = 0, qLowRes = false;
const WEAK_DEVICE = COARSE && ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4));

const LITE_DPR = 0.75;
const FLAT_HOLD = true;
function fxLite() { return qRung >= 3; }
function fxLight() { return !OPT.gfx || qRung >= 2; }
function fxMid() { return !OPT.gfx || qRung >= 2; }

function refreshGfx() {
  try {
    if (FIELD.W) { buildSprites(); drawStatic(); }
  } catch (e) {  }
}

const Q_MAX = 3, Q_KEY = 'jeketi.q';
const Q_WINDOW_MS = 5000, Q_EVAL_MS = 500, Q_MIN_SAMPLES = 60;
const Q_DOWN_P95 = 20, Q_UP_P95 = 18.5;
const Q_UNEVEN = 1.3, Q_SLOW_MEDIAN = 40;
const Q_UP_AFTER_MS = 20000, Q_RELAPSE_MS = 30000, Q_SAVE_AFTER_MS = 15000;
const Q_BUF = 720;
const qT = new Float64Array(Q_BUF), qD = new Float32Array(Q_BUF), qScratch = new Float32Array(Q_BUF);
let qN = 0, qHead = 0, qLastEval = 0, qP95 = 0;
let qRungSince = 0, qGoodSince = 0, qUpWait = Q_UP_AFTER_MS, qLastUpAt = 0, qRelapse = 0, qUpBlocked = false, qSaved = -1;

function qLoad() {
  try { const v = parseInt(localStorage.getItem(Q_KEY), 10); return v >= 0 && v <= Q_MAX ? v : -1; } catch (e) { return -1; }
}
function qSave() {
  qSaved = qRung;
  try { localStorage.setItem(Q_KEY, String(qRung)); } catch (e) {  }
}

function qApply() {
  const b = document.body;
  b.classList.toggle('low-fx', !OPT.gfx || qRung >= 3);
  b.classList.toggle('lite-fx', qRung >= 3);
  b.classList.toggle('q1', qRung >= 1);
  b.classList.toggle('q2', qRung >= 2);
  const rq = [1, 0.7, 0.4, 0][qRung];
  petals.setQuality(OPT.gfx ? rq : Math.min(0.3, rq));
  if (qRung >= 2) { beatPulse.style.opacity = 0; lastBeatOpacity = 0; }
}

function qBegin() {
  const saved = qLoad();
  qRung = OPT.gfx ? 0 : (saved >= 0 ? saved : WEAK_DEVICE ? 2 : 0);
  qSaved = saved;
  qLowRes = qRung >= 3;
  qN = 0; qHead = 0; qLastEval = 0; qP95 = 0;
  qRungSince = performance.now(); qGoodSince = 0;
  qUpWait = Q_UP_AFTER_MS; qLastUpAt = 0; qRelapse = 0; qUpBlocked = false;
  qApply();
}

function qSetRung(r, now) {
  r = Math.max(0, Math.min(Q_MAX, r));
  if (OPT.gfx || r === qRung) return;
  if (r > qRung) {
    if (qLastUpAt && now - qLastUpAt < Q_RELAPSE_MS) {
      qUpWait = Math.min(qUpWait * 2, 120000);
      if (++qRelapse >= 2) qUpBlocked = true;
    }
  } else qLastUpAt = now;
  qRung = r; qRungSince = now; qGoodSince = 0;
  qN = 0; qHead = 0;
  qApply();
  setStatus(status.textContent.split('\n')[0] + (qRung >= 3 ? '\nlite-fx mode' : ''));
}

function qEvaluate(now) {
  let n = 0, oldest = now;
  for (let i = 0; i < qN; i++) {
    if (qT[i] >= now - Q_WINDOW_MS) { qScratch[n++] = qD[i]; if (qT[i] < oldest) oldest = qT[i]; }
  }
  if (n < Q_MIN_SAMPLES || now - oldest < Q_WINDOW_MS * 0.8) return;
  const s = qScratch.subarray(0, n); s.sort();
  const p95 = qP95 = s[Math.floor(0.95 * (n - 1))];
  const p50 = s[Math.floor(0.5 * (n - 1))];
  const steady = p50 <= Q_SLOW_MEDIAN && p95 <= p50 * Q_UNEVEN;
  if (p95 > Q_DOWN_P95 && !steady) { qGoodSince = 0; if (qRung < Q_MAX) { qSetRung(qRung + 1, now); return; } }
  else if (qRung > 0 && !qUpBlocked && (p95 <= Q_UP_P95 || steady)) {
    if (!qGoodSince) qGoodSince = now;
    else if (now - qGoodSince >= qUpWait) { qSetRung(qRung - 1, now); return; }
  } else qGoodSince = 0;
  if (qRung !== qSaved && now - qRungSince >= Q_SAVE_AFTER_MS) qSave();
}

function trackPerformance(dt) {
  const now = performance.now();
  frameEma += (Math.min(dt, 80) - frameEma) * 0.05;
  if (now - playBeganAt < WARMUP_MS || document.hidden) return;
  qT[qHead] = now; qD[qHead] = dt; qHead = (qHead + 1) % Q_BUF; if (qN < Q_BUF) qN++;
  if (now - qLastEval < Q_EVAL_MS) return;
  qLastEval = now;
  qEvaluate(now);
}

function applyGfx() {
  qApply();
  if (!OPT.gfx) { beatPulse.style.opacity = 0; lastBeatOpacity = 0; releaseFx(); }
  measureLane();
}
applyGfx();
// Gaya mode ringan (body.lite-fx, body.q1-q3) ada di app/styles/gameplay/playfield.css dan shop/cheer-hud.css

function autoPickQuality() {
  if (introFrames > 30 && frameEma > Q_SLOW_MEDIAN && qRung < Q_MAX) qSetRung(qRung + 1, performance.now());
}
