/* ==========================================================================
   VERSUS STAGE (MODE 2 PEMAIN)
   --------------------------------------------------------------------------
   Panggung 2 pemain: lintasan kiri dan kanan, kolom skor di tengah, HUD pemain 2,
   petunjuk tombol di bawah lajur, label GAGAL, masuk / keluar mode.
   Susunan: [lintasan P1] [skor + combo P1 | skor + combo P2] [lintasan P2]
   ========================================================================== */

function vsAvailable() {
  const fine = !!(window.matchMedia && window.matchMedia('(any-pointer: fine)').matches);
  return fine && !PHONE_FX && window.innerWidth >= 900;
}

function vsEl(tag, attrs, html, parent) {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (html != null) e.innerHTML = html;
  (parent || document.body).appendChild(e);
  return e;
}

// Meteran tier di kotak combo (sama dengan components/ComboMeter.tsx, yang hanya melayani combo pemain 1).
function vsPaintMeter(el, n) {
  let prev = 0, nextIdx = -1;
  TIER_STEPS.forEach((s, i) => {
    const p = Math.max(0, Math.min(1, (n - prev) / (s - prev)));
    el.style.setProperty('--m' + (i + 1), (p * 100).toFixed(1) + '%');
    if (nextIdx < 0 && n < s) nextIdx = i;
    prev = s;
  });
  el.dataset.next = nextIdx < 0 ? 'MAX TIER' : 'NEXT ' + TIER_STEPS[nextIdx];
  el.dataset.nt = nextIdx < 0 ? 'max' : String(nextIdx + 1);
}

function vsBuildStage() {
  const pane = vsEl('div', { id: 'playfield-p2', class: 'vs-pane' }, '<canvas class="vs-cv"></canvas><canvas class="vs-cv"></canvas>', game);
  const cvs = pane.querySelectorAll('canvas');
  const side = { left: 'auto', right: '-8px', width: 'calc(var(--vs-pw) + 8px)' };
  const place = (el, css) => { Object.assign(el.style, css); return el; };
  const mid = vsEl('div', { id: 'vs-mid', 'aria-hidden': 'true' },
    '<i class="vs-tag vs-t1">P1</i><i class="vs-tag vs-t2">P2</i><i class="vs-div"></i>');
  const score = vsEl('div', { 'data-vs': 'score' }, 'Score: 0');
  const combo = vsEl('div', { 'data-vs': 'combo', class: 'off' }, '<span class="combo-num"></span><span class="combo-label">COMBO</span>');
  const judge = vsEl('div', { 'data-vs': 'judgement' });
  const timing = vsEl('div', { 'data-vs': 'timing' });
  const banner = vsEl('div', { 'data-vs': 'banner' }, '<div class="tb-title"></div><div class="tb-sub"></div>');
  const life = vsEl('div', { 'data-vs': 'life' }, '<div data-vs="lifefill"></div>');
  const flash = place(vsEl('div', { 'data-vs': 'miss' }), side);
  // posisi pemain 2: sumbu X mengikuti pusat panel kanan dan kolom skor kanan
  score.style.setProperty('--gp-rx', 'var(--vs-x2)');
  combo.style.setProperty('--gp-rx', 'var(--vs-x2)');
  life.style.setProperty('--gp-rx', 'var(--vs-x2)');
  for (const el of [judge, timing, banner]) { el.style.left = 'calc(100% - var(--vs-pw) / 2)'; el.style.width = 'min(calc(var(--vs-pw) * .92), 360px)'; }
  const keys = [playfieldEl, pane].map((host, p) => vsEl('div', { class: 'vs-keys vs-k' + (p + 1) }, '<i></i><i></i><i></i><i></i>', host));
  const fails = [playfieldEl, pane].map((host, p) => vsEl('div', { class: 'vs-fail' }, '<b>FAILED</b><span>Player ' + (p + 1) + '</span>', host));
  VS.pane2 = pane;
  VS.dom = { pane, mid, score, combo, judge, timing, banner, life, flash, keys, fails };
  return {
    scoreEl: score, comboEl: combo, comboNumEl: combo.querySelector('.combo-num'), judgementEl: judge, timingEl: timing,
    tierBanner: banner, tbTitle: banner.querySelector('.tb-title'), tbSub: banner.querySelector('.tb-sub'),
    lifeEl: life, lifeFill: life.firstChild, missFlash: flash,
    fieldBgCv: cvs[0], fieldCv: cvs[1], bgCtx: cvs[0].getContext('2d'), ctx: cvs[1].getContext('2d'),
  };
}

function vsDestroyStage() {
  const d = VS.dom;
  if (!d) return;
  [d.pane, d.mid, d.score, d.combo, d.judge, d.timing, d.banner, d.life, d.flash].forEach((e) => e && e.remove());
  d.keys[0].remove(); d.fails[0].remove();
  VS.dom = null; VS.pane2 = null;
}

function vsEnter(centers) {
  if (VS.on) return;
  VS.centers = centers || [null, null];
  VS.runs = [null, null];
  VS.failed = [false, false];
  VS.lastDev = ['kb', 'kb'];
  VS.padDown = [[0, 0, 0, 0], [0, 0, 0, 0]];
  window.ShopKit && (window.ShopKit.vsCenters = VS.centers);
  const dom = vsBuildStage();
  const s0 = {};
  VS_KEYS.forEach((k) => { s0[k] = VS_ACC[k][0](); });
  VS.slots = [s0, Object.assign(vsFreshState(), dom)];
  VS.n = 2; VS.cur = 0; VS.on = true;
  document.documentElement.classList.add('vs-on');
  document.body.classList.add('vs-on');
  vsRebuildKeymap();
  vsRefreshHints();
  FIELD.lw = 0;
}

function vsExit() {
  if (!VS.on) return;
  vsUse(0);
  VS.on = false; VS.n = 1; VS.slots = [];
  document.documentElement.classList.remove('vs-on');
  document.body.classList.remove('vs-on');
  vsHideResults();
  vsDestroyStage();
  if (window.ShopKit) window.ShopKit.vsCenters = null;
  playfieldEl.classList.remove('vs-failed');
  FIELD.lw = 0;
  try { measureLane(); } catch (e) {  }
}

function vsHudVisible(v) {
  const d = VS.dom;
  if (!d) return;
  d.score.style.display = v ? '' : 'none';
  d.life.classList.toggle('show', v);
  d.mid.classList.toggle('show', v);
}

/* ---------------------------- petunjuk tombol di bawah lajur ---------------------------- */
function vsRefreshHints() {
  const d = VS.dom;
  if (!d) return;
  const kit = window.PadKit;
  for (let p = 0; p < 2; p++) {
    const cells = d.keys[p].children;
    const pad = VS.lastDev[p] === 'pad' && vsPadOf(p);
    for (let l = 0; l < 4; l++) {
      const code = VS.cfg.keys[p][l];
      cells[l].innerHTML = pad && kit ? kit.padGlyphHTML(VS.cfg.pad[p][l][0]) :
        (kit ? kit.kbGlyphHTML(code) : '<span class="gp-cap">' + keyLabel(code) + '</span>');
      cells[l].style.setProperty('--lc', ['#ff6ba6', '#4da8ff', '#ffcc33', '#c040a8'][l]);
    }
  }
}
function vsLayoutHints() {
  const d = VS.dom, F = FIELD;
  if (!d || !F.lw) return;
  const size = Math.max(34, Math.min(80, F.lw * 0.62));
  for (let p = 0; p < 2; p++) {
    const el = d.keys[p];
    el.style.setProperty('--gs', size + 'px');
    for (let l = 0; l < 4; l++) {
      el.children[l].style.left = (F.cx + (l - 1.5) * F.lw) + 'px';
      el.children[l].style.top = Math.min(F.H - size - 6, F.hitY + F.recH * 0.5 + size * 0.2) + 'px';
    }
  }
}
// Tampil sama seperti satu pemain: selalu bila "Show Key In Game" ON, atau saat hitung mundur 3-2-1.
function vsHintsTick() {
  const d = VS.dom;
  if (!d) return;
  const counting = countdownEl.classList.contains('show');
  const on = !!(OPT.showKeys || counting);
  for (let p = 0; p < 2; p++) {
    d.keys[p].classList.toggle('on', on);
    const s = VS.slots[p], pl = p === VS.cur ? pressedLanes : s.pressedLanes;
    for (let l = 0; l < 4; l++) d.keys[p].children[l].classList.toggle('down', pl.has(l));
  }
}

/* ---------------------------- pemain gagal ---------------------------- */
// Nyawa pemain aktif habis: lintasannya diredupkan dan dibekukan, pemain lain terus bermain.
function vsFail() {
  const p = VS.cur;
  if (VS.failed[p]) return;
  VS.failed[p] = true;
  clearNotes();
  pressedLanes.clear(); lanePressedState.fill(false);
  playGameOverSound();
  VS.dom.fails[p].classList.add('show');
  if (VS.failed[0] && VS.failed[1]) setTimeout(() => { if (mode === 'playing') vsFinishRun(); }, 900);
}
