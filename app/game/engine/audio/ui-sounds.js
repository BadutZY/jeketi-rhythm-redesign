/* ==========================================================================
   UI SOUNDS
   --------------------------------------------------------------------------
   Suara antarmuka (klik tombol, pilih, tab) dan pemetaan elemen ke suara.
   ========================================================================== */

function uTone(freq, o = {}) {
  const t = audioCtx.currentTime + (o.at || 0), dur = o.dur || 0.12;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.9);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol || 0.15, t + (o.attack || 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.lp) { const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
  node.connect(g).connect(audioCtx.destination);
  osc.start(t); osc.stop(t + dur + 0.03);
}
function uNoise(o = {}) {
  const t = audioCtx.currentTime + (o.at || 0), dur = o.dur || 0.08;
  const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
  src.buffer = getNoiseBuffer(0.25, 0.35);
  f.type = o.type || 'bandpass';
  f.frequency.setValueAtTime(o.from || 2000, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  f.Q.value = o.q || 1;
  g.gain.setValueAtTime(o.vol || 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(audioCtx.destination);
  src.start(t, 0, Math.min(dur + 0.02, 0.24));
}
const PENTA = [0, 2, 4, 7, 9];
const noteAt = (i, base = 523.25) => base * Math.pow(2, (PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12);

const UI_SND = {
  start() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => uTone(f, { at: i * 0.05, dur: 0.34, vol: 0.1, type: 'triangle' }));
    uNoise({ from: 600, to: 5200, dur: 0.28, vol: 0.07, q: 0.8 });
    uTone(110, { dur: 0.22, to: 55, vol: 0.2 });
  },
  back() {
    uTone(659.25, { dur: 0.09, vol: 0.13, type: 'triangle' });
    uTone(440, { at: 0.075, dur: 0.17, vol: 0.13, type: 'triangle' });
  },
  shop() {
    uTone(1318.5, { dur: 0.35, vol: 0.1, type: 'triangle' }); uTone(2637, { dur: 0.25, vol: 0.035 });
    uTone(1975.5, { at: 0.09, dur: 0.5, vol: 0.1, type: 'triangle' }); uTone(3951, { at: 0.09, dur: 0.3, vol: 0.03 });
    uNoise({ type: 'highpass', from: 5000, dur: 0.03, vol: 0.09 });
  },
  cards() {
    for (let i = 0; i < 4; i++) uNoise({ at: i * 0.035, from: 2600 + i * 500, to: 900, dur: 0.05, vol: 0.1, q: 2 });
    uTone(220, { at: 0.13, dur: 0.09, to: 140, vol: 0.12 });
  },
  playBtn() {
    uTone(392, { dur: 0.15, to: 784, type: 'square', vol: 0.06, lp: 2600 });
    uTone(85, { dur: 0.15, to: 45, vol: 0.26 });
    uNoise({ type: 'highpass', from: 4200, dur: 0.02, vol: 0.08 });
  },
  ask() {
    uTone(659.25, { dur: 0.12, vol: 0.12 });
    uTone(987.77, { at: 0.09, dur: 0.3, vol: 0.12 }); uTone(1975.5, { at: 0.09, dur: 0.2, vol: 0.03 });
    uNoise({ from: 1500, to: 4000, dur: 0.08, vol: 0.04 });
  },
  yes() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      uTone(f, { at: i * 0.04, dur: 0.3, type: 'sawtooth', vol: 0.05, lp: 3200 });
      uTone(f * 2, { at: i * 0.04, dur: 0.22, vol: 0.04, type: 'triangle' });
    });
    uTone(100, { dur: 0.2, to: 48, vol: 0.28 });
    uNoise({ type: 'highpass', from: 5500, dur: 0.14, vol: 0.06, at: 0.16 });
  },
  no() {
    uTone(311, { dur: 0.16, to: 196, type: 'triangle', vol: 0.15 });
    uTone(233, { at: 0.1, dur: 0.24, to: 150, type: 'triangle', vol: 0.13 });
    uTone(90, { dur: 0.12, to: 55, vol: 0.18 });
  },
  pause() {
    uTone(900, { dur: 0.26, to: 220, type: 'sawtooth', vol: 0.055, lp: 1800 });
    uNoise({ type: 'lowpass', from: 3000, to: 300, dur: 0.22, vol: 0.1 });
    uTone(180, { dur: 0.05, vol: 0.14 });
  },
  resume() {
    uTone(260, { dur: 0.2, to: 880, type: 'sawtooth', vol: 0.055, lp: 2600 });
    uNoise({ type: 'lowpass', from: 300, to: 3500, dur: 0.18, vol: 0.08 });
    uTone(1046.5, { at: 0.13, dur: 0.18, vol: 0.12, type: 'triangle' });
  },
  quit() {
    uTone(130, { dur: 0.3, to: 52, vol: 0.28 });
    uNoise({ type: 'lowpass', from: 700, to: 150, dur: 0.2, vol: 0.14 });
    uTone(330, { dur: 0.12, to: 220, type: 'triangle', vol: 0.07 });
  },
  retry() {
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => uTone(f, { at: i * 0.04, dur: 0.1, type: 'square', vol: 0.045, lp: 3200 }));
    uNoise({ from: 5000, to: 1500, dur: 0.08, vol: 0.05 });
  },
  tab(i = 0) {
    const p = 640 + (i % 6) * 110;
    uTone(p, { dur: 0.08, to: p * 0.7, vol: 0.18, type: 'triangle' });
    uNoise({ type: 'highpass', from: 3500, dur: 0.012, vol: 0.06 });
  },
  chip(i = 0) {
    const f = noteAt(i, 440);
    uTone(f, { dur: 0.09, to: f * 2, vol: 0.13 });
    uTone(f * 1.5, { at: 0.05, dur: 0.07, to: f * 3, vol: 0.06 });
  },
  close() {
    uTone(740, { dur: 0.1, to: 370, type: 'triangle', vol: 0.13 });
    uNoise({ type: 'highpass', from: 3000, dur: 0.015, vol: 0.05 });
  },
  coin() {
    uTone(1568, { dur: 0.08, type: 'square', vol: 0.045, lp: 5000 });
    uTone(2093, { at: 0.07, dur: 0.38, type: 'square', vol: 0.045, lp: 5000 }); uTone(3136, { at: 0.07, dur: 0.2, vol: 0.03 });
  },
  arrowL() { uNoise({ from: 3600, to: 700, dur: 0.1, vol: 0.12, q: 1.4 }); uTone(520, { dur: 0.06, to: 400, type: 'triangle', vol: 0.07 }); },
  arrowR() { uNoise({ from: 700, to: 3600, dur: 0.1, vol: 0.12, q: 1.4 }); uTone(520, { dur: 0.06, to: 650, type: 'triangle', vol: 0.07 }); },
  rustle() {
    uNoise({ from: 1800, to: 3600, dur: 0.12, vol: 0.1, q: 0.7 }); uNoise({ at: 0.06, from: 3000, to: 1500, dur: 0.08, vol: 0.07, q: 0.7 });
    uTone(1318.5, { at: 0.1, dur: 0.2, vol: 0.07, type: 'triangle' });
  },
  daily() {
    [880, 1108.73, 1318.5, 1760].forEach((f, i) => uTone(f, { at: i * 0.045, dur: 0.24, vol: 0.09, type: 'triangle' }));
    uNoise({ type: 'highpass', from: 6000, dur: 0.18, vol: 0.05 });
  },
  checkin() {
    uTone(140, { dur: 0.18, to: 55, vol: 0.28 }); uNoise({ from: 1200, to: 300, dur: 0.07, vol: 0.12 });
    [784, 1046.5, 1318.5].forEach((f, i) => uTone(f, { at: 0.07 + i * 0.06, dur: 0.32, vol: 0.1, type: 'triangle' }));
  },
  rotate() {
    [784, 1046.5, 1568].forEach((f, i) => uTone(f, { at: i * 0.1, dur: 0.32, vol: 0.11, type: 'triangle' }));
  },
};

function uiAuto(el) {
  const s = (el.id || '') + (el.className && el.className.baseVal === undefined ? el.className : '') + (el.getAttribute('aria-label') || '') + (el.textContent || '').slice(0, 24);
  let hsh = 0;
  for (let i = 0; i < s.length; i++) hsh = (hsh * 31 + s.charCodeAt(i)) >>> 0;
  const f = [392, 440, 494, 523.25, 587.33, 659.25, 740, 784][hsh % 8];
  switch ((hsh >> 3) % 5) {
    case 0: uTone(f, { dur: 0.1, to: f * 0.8, type: 'triangle', vol: 0.15 }); break;
    case 1: uTone(f, { dur: 0.09, to: f * 2, vol: 0.13 }); break;
    case 2: uTone(f * 2, { dur: 0.07, type: 'square', vol: 0.05, lp: 3000 }); break;
    case 3: uTone(f * 2, { dur: 0.22, vol: 0.12 }); uTone(f * 4, { dur: 0.14, vol: 0.035 }); break;
    default: uNoise({ type: 'highpass', from: 4000, dur: 0.015, vol: 0.08 }); uTone(f, { dur: 0.06, vol: 0.12, type: 'triangle' });
  }
}
function playEmptyTap(lane) {
  ensureAudio();
  const f = [262, 311, 370, 440][lane % 4];
  uTone(f, { dur: 0.05, to: f * 0.75, type: 'triangle', vol: 0.05 });
  uNoise({ type: 'highpass', from: 4500, dur: 0.01, vol: 0.03 });
}

const UI_MAP = [
  ['#play-btn', 'start'],
  ['#back-to-main-btn, #cards-back-btn, .sh-back, .dy-back, #btn-back, #btn-go-back, .opt-done, .cs-back', 'back'],
  ['#option-btn, #sort-btn, .opt-toggle', 'chip'],
  ['#daily-btn', 'daily'],
  ['.dy-checkin-btn', 'checkin'],
  ['.dy-claim, .dy-bonus-btn', 'coin'],
  ['.dy-go', 'playBtn'],
  ['#shop-btn', 'shop'],
  ['#my-cards-btn', 'cards'],
  ['.card-play-btn', 'playBtn'],
  ['.cp-yes, .cs-yes', 'yes'],
  ['.cp-no, .cp-x, .cs-no, .cs-x', 'no'],
  ['#pause-btn', 'pause'],
  ['#btn-resume', 'resume'],
  ['#btn-quit', 'quit'],
  ['#btn-play-again, #btn-go-play-again, #btn-restart', 'retry'],
  ['.cards-tab, .opt-tab', 'tab'],
  ['.cards-chip', 'chip'],
  ['.cv-close, .sh-mx, .hs-close, .hs-done, .opt-x', 'close'],
  ['.op-arrow.l', 'arrowL'],
  ['.op-arrow.r', 'arrowR'],
  ['.op-ok', null],
  ['.cv-btn.pink, .cv-btn.gold', null],
  ['.cv-btn', 'chip'],
  ['.sh-odds', 'rustle'],
  ['.sh-btn.alt', 'chip'],
  ['.sh-btn', 'coin'],
  ['.sh-pm, .op-filters button', 'chip'],
  ['#rotate-hint', 'rotate'],
];
function playUiFor(target) {
  ensureAudio();
  for (const [sel, name] of UI_MAP) {
    const el = target.closest(sel);
    if (!el) continue;
    if (!name) return;
    let idx = 0;
    if (name === 'tab' || name === 'chip') idx = Array.prototype.indexOf.call(el.parentNode ? el.parentNode.children : [], el);
    UI_SND[name](Math.max(0, idx));
    return;
  }
  const b = target.closest('button, [role="button"]');
  if (b) uiAuto(b);
}

document.addEventListener('click', (e) => {
  if (mode === 'paused' && e.target.closest('#pause-btn')) return;
  if (e.target.closest('.song-card') && !e.target.closest('.card-play-btn')) return;
  if (e.target.closest('button, [role="button"], #rotate-hint')) {
    try { playUiFor(e.target); } catch (err) {  }
  }
}, true);
