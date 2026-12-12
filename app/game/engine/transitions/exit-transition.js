/* ==========================================================================
   EXIT TRANSITION
   --------------------------------------------------------------------------
   Transisi keluar dari permainan / hasil kembali ke Pick a Song.
   ========================================================================== */

/* ==========================================================================
   TRANSISI KELUAR GAME  (EXIT dari PAUSE / FINISH / GAME OVER  ->  pilih lagu)
   --------------------------------------------------------------------------
   Satu alur yang nyambung dari awal sampai akhir:
     1. kartu pause/finish naik & memudar, COVER lagu "terbang" ke tengah layar
     2. tirai pink turun dari atas (dari tengah ke tepi) + sinar & gelombang
     3. saat layar tertutup penuh, menu pilih lagu disiapkan di belakang tirai
     4. tirai turun melewati layar, COVER terbang & mendarat tepat di kartu lagu
        yang tadi dimainkan (posisinya dibaca langsung tiap frame -> selalu pas)
     5. header menu turun masuk, kartu-kartu lagu naik berurutan dari kartu terpilih
   Kartu lagu tujuan diperlakukan sama seperti saat modal PLAY dibuka: sejak menu muncul
   di belakang tirai, cover di kartu KOSONG dan semua labelnya (tombol play, stamp rating,
   treasure, daily, durasi) tersembunyi. Setelah cover terbang mendarat, cover asli
   langsung menggantikan klon (tanpa tumpang tindih), lalu label muncul satu per satu.
   Semua pakai Web Animations API / rAF; reduced-motion -> crossfade sederhana.
   ========================================================================== */
const EX_N = 6;
const exitFx = document.createElement('div');
exitFx.id = 'exit-fx';
exitFx.setAttribute('aria-hidden', 'true');
let exPanelsHtml = '';
for (let i = 0; i < EX_N; i++) {
  exPanelsHtml += '<i style="left:' + (i * 100 / EX_N).toFixed(3) + '%;width:' + (100 / EX_N + 0.5).toFixed(3) + '%"></i>';
}
exitFx.innerHTML = `
  <div class="ex-fade"></div>
  <div class="ex-panels">${exPanelsHtml}</div>
  <div class="ex-glow"><div class="ex-rays"></div></div>
  <div class="ex-ring"></div>
  <div class="ex-cover"></div>
  <div class="ex-title"><span>${Icon.svg('note')}<b></b></span></div>`;
document.body.appendChild(exitFx);
const exFade = exitFx.querySelector('.ex-fade');
const exGlow = exitFx.querySelector('.ex-glow');
const exRing = exitFx.querySelector('.ex-ring');
const exCover = exitFx.querySelector('.ex-cover');
const exTitle = exitFx.querySelector('.ex-title');
const exTitleTxt = exitFx.querySelector('.ex-title b');
const exPanelEls = Array.from(exitFx.querySelectorAll('.ex-panels i'));
const exAnims = [], exCoverAnims = [], exCardAnims = [], exInAnims = [], exLblOut = [], exLblIn = [];
let exitBusy = false, exToken = 0, exHiddenCover = null, exHeldCard = null;

/* Label kartu lagu (sama dengan CP_LBL_SEL di confirm-play.js) + badge durasi. */
const EX_LBL_SEL = '.daily-badge, .song-treasure, .song-stamp, .song-best, .card-play-btn, .song-duration';
const exLabelEls = (card) => (card ? Array.prototype.slice.call(card.querySelectorAll(EX_LBL_SEL)) : []);
// Kartu tujuan: cover dikosongkan + label disembunyikan (sudah tak terlihat sebelum cover mendarat).
function exRelease() {
  mdlCancel(exLblOut);
  if (exHiddenCover) { exHiddenCover.classList.remove('cp-src-empty'); exHiddenCover = null; }
  exHeldCard = null;
}
function exHoldCard(card) {
  if (!card) { exRelease(); return; }
  if (exHeldCard === card && exHiddenCover) return;
  exRelease();
  const cv = card.querySelector('.song-cover');
  if (cv) { cv.classList.add('cp-src-empty'); exHiddenCover = cv; }
  exHeldCard = card;
  exLabelEls(card).forEach((el) => mdlAnimate(exLblOut, el, [
    { opacity: 0, scale: '.55', translate: '0px 8px' },
    { opacity: 0, scale: '.55', translate: '0px 8px' },
  ], { duration: 1, fill: 'forwards' }));
}
// Label muncul satu per satu setelah cover mendarat (jeda sama dengan cpLabelsShow di modal PLAY).
function exLabelsShow(card) {
  const els = exLabelEls(card);
  mdlCancel(exLblOut);
  if (mdlReduced()) return;
  els.forEach((el, i) => mdlAnimate(exLblIn, el, [
    { opacity: 0, scale: '.5', translate: '0px 10px' },
    { opacity: 1, scale: '1', translate: '0px 0px' },
  ], { duration: 520, delay: 60 + i * 85, easing: 'cubic-bezier(.34, 1.35, .5, 1)', fill: 'backwards' }));
}

const exWait = (ms) => new Promise(r => setTimeout(r, ms));
function exFrames(n) {
  return new Promise(r => {
    let left = n, done = false;
    const fin = () => { if (!done) { done = true; r(); } };
    const step = () => { if (--left <= 0) fin(); else requestAnimationFrame(step); };
    requestAnimationFrame(step);
    setTimeout(fin, 60 * n + 120);
  });
}
function exSettle(list, maxMs) {
  const all = Promise.all(list.map(a => (a && a.finished ? a.finished.catch(() => {}) : null)));
  return Promise.race([all, exWait(maxMs)]);
}
const exInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const exAt = (i) => Math.abs(i - (EX_N - 1) / 2); // jarak panel dari tengah layar

function exSound(step) {
  try {
    ensureAudio();
    if (step === 'close') {
      uNoise({ at: 0.12, from: 500, to: 4200, dur: 0.34, vol: 0.085, q: 0.8 });
      uTone(98, { at: 0.6, dur: 0.22, to: 52, vol: 0.2 });
    } else {
      uNoise({ from: 3800, to: 600, dur: 0.3, vol: 0.06, q: 0.8 });
      [659.25, 880, 1318.5].forEach((f, i) => uTone(f, { at: 0.55 + i * 0.05, dur: 0.22, vol: 0.06, type: 'triangle' }));
    }
  } catch (e) {  }
}

// Kartu lagu yang tadi dimainkan (terpilih; cadangan: dicari lewat id lagu terakhir).
function exFindTarget() {
  let t = (selectedCardEl && selectedCardEl.isConnected) ? selectedCardEl : null;
  if (!t) t = carouselCards().find(c => c.dataset.songId === lastPlayedId) || null;
  return t;
}
function exitSourceFor(kind) {
  if (kind === 'pause') return psCoverEl;
  if (kind === 'gameover') return goCoverEl;
  if (kind === 'versus') return vsResultsCover();
  return finalCoverEl;
}
function exitCardFor(kind) {
  if (kind === 'pause') return psCard;
  if (kind === 'gameover') return gameOver.querySelector('.gameover-card');
  if (kind === 'versus') return vsResultsCard();
  return results.querySelector('.results-card');
}

function exCleanup() {
  mdlCancel(exAnims); mdlCancel(exCoverAnims); mdlCancel(exCardAnims);
  exitFx.classList.remove('on');
  exitFx.style.pointerEvents = '';
  exCover.style.cssText = '';
  exCover.textContent = '';
  exRelease();
  exCover.style.visibility = '';
  exitBusy = false;
}

// Animasi masuk menu lagu: header turun, kartu naik berurutan dari kartu terpilih.
function exMenuIn(tCard) {
  mdlCancel(exInAnims);
  if (mdlReduced()) return;
  const head = Array.prototype.slice.call(menuScreen.querySelectorAll('.menu-header > *'));
  head.forEach((el, i) => {
    const delay = 240 + i * 60;
    if (HAS_TRANSLATE) mdlAnimate(exInAnims, el, [{ translate: '0 -56px' }, { translate: '0 0' }], { duration: 640, delay, easing: mdlEaseOut, fill: 'backwards' });
    mdlAnimate(exInAnims, el, [{ opacity: 0, offset: 0 }], { duration: 420, delay, easing: 'ease-out', fill: 'backwards' });
  });
  const cards = carouselCards();
  const sel = Math.max(0, cards.indexOf(tCard));
  cards.forEach((c, i) => {
    const r = c.getBoundingClientRect();
    if (r.right < -40 || r.left > window.innerWidth + 40) return;
    const isSel = c === tCard;
    const delay = isSel ? 120 : 300 + Math.abs(i - sel) * 85;
    if (HAS_TRANSLATE) mdlAnimate(exInAnims, c, [{ translate: isSel ? '0 40px' : '0 96px' }, { translate: '0 0' }], { duration: 660, delay, easing: mdlEaseOut, fill: 'backwards' });
    mdlAnimate(exInAnims, c, [{ opacity: 0, offset: 0 }], { duration: 440, delay, easing: 'ease-out', fill: 'backwards' });
  });
}

async function exRun(kind) {
  const token = ++exToken;
  let swapped = false;
  try {
    const reduced = mdlReduced();
    const vw = window.innerWidth, vh = window.innerHeight;
    const srcEl = exitSourceFor(kind);
    const srcRect = srcEl ? srcEl.getBoundingClientRect() : null;
    const card = exitCardFor(kind);
    const songTitle = currentSong ? (currentSong.title || '') : '';
    mdlCancel(exAnims); mdlCancel(exCoverAnims); mdlCancel(exCardAnims); mdlCancel(exInAnims); mdlCancel(exLblIn);
    exRelease();
    exCover.style.visibility = '';
    exitFx.classList.add('on');

    // ---------- cover klon (dibuat sebesar ukuran TUJUAN supaya tetap tajam) ----------
    const haveCover = !reduced && !!srcEl && mdlRectOk(srcRect) && srcEl.offsetWidth > 8;
    const cx = vw / 2, cy = vh * 0.45;
    const T = Math.max(130, Math.min(340, Math.min(vw, vh) * 0.36));
    if (haveCover) {
      const B = srcEl.offsetWidth;
      const c0x = srcRect.left + srcRect.width / 2, c0y = srcRect.top + srcRect.height / 2;
      exCover.textContent = '';
      exCover.innerHTML = srcEl.innerHTML;
      Object.assign(exCover.style, {
        display: 'block', width: T + 'px', height: T + 'px',
        left: (cx - T / 2) + 'px', top: (cy - T / 2) + 'px', padding: Math.max(4, T * 0.05) + 'px',
      });
      exCover.style.setProperty('--ex-b', T + 'px');
      srcEl.style.visibility = 'hidden';
      mdlAnimate(exCoverAnims, exCover, [
        { transform: `translate(${c0x - cx}px, ${c0y - cy}px) rotate(-3deg) scale(${B / T})` },
        { transform: 'translate(0px, 0px) rotate(0deg) scale(1)' },
      ], { duration: 640, easing: 'cubic-bezier(.2, 1.12, .35, 1)', fill: 'forwards' });

      exRing.style.cssText = `left:${cx - T / 2}px;top:${cy - T / 2}px;width:${T}px;height:${T}px`;
      mdlAnimate(exAnims, exRing, [
        { transform: 'scale(.9)', opacity: 0.85 },
        { transform: 'scale(1.9)', opacity: 0 },
      ], { duration: 720, delay: 470, easing: mdlEaseOut, fill: 'both' });
      exTitleTxt.textContent = songTitle;
      exTitle.style.top = (cy + T / 2 + 16) + 'px';
      mdlAnimate(exAnims, exTitle, [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 380, delay: 560, easing: mdlEaseOut, fill: 'both' });
    }

    // ---------- kartu keluar + tirai turun ----------
    if (reduced) {
      mdlAnimate(exAnims, exFade, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
      await exWait(180);
    } else {
      if (card) mdlAnimate(exCardAnims, card, [
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(-22px) scale(.94)' },
      ], { duration: 340, easing: mdlEaseIn, fill: 'forwards' });
      exPanelEls.forEach((p, i) => mdlAnimate(exAnims, p, [
        { transform: 'translateY(-110%)' }, { transform: 'translateY(0%)' },
      ], { duration: 480, delay: 150 + exAt(i) * 70, easing: 'cubic-bezier(.62, 0, .22, 1)', fill: 'forwards' }));
      mdlAnimate(exAnims, exGlow, [{ opacity: 0 }, { opacity: 1 }], { duration: 460, delay: 360, easing: 'ease-out', fill: 'forwards' });
      exSound('close');
      await exWait(150 + exAt(0) * 70 + 480 + 30);
    }
    if (token !== exToken) return;

    // ---------- layar tertutup penuh: ganti ke menu lagu di belakang tirai ----------
    backToSongSelect();
    swapped = true;
    mdlCancel(exCardAnims);
    if (srcEl) srcEl.style.visibility = '';
    // menu lagu sudah ada di belakang tirai: kosongkan cover + sembunyikan label kartu tujuan sedini mungkin
    if (haveCover) exHoldCard(exFindTarget());
    await exFrames(3);
    await exWait(reduced ? 40 : 90);
    if (token !== exToken) return;

    const tCard = exFindTarget();
    const tCover = tCard && tCard.querySelector('.song-cover');
    const flies = haveCover && !!tCover;
    if (flies) exHoldCard(tCard); else exRelease();

    // ---------- reveal ----------
    const t0 = performance.now();
    if (reduced) {
      mdlAnimate(exAnims, exFade, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
      await exWait(240);
      return;
    }
    exSound('open');
    exMenuIn(tCard);
    mdlAnimate(exAnims, exTitle, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-10px)' }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' });
    mdlAnimate(exAnims, exGlow, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
    exPanelEls.forEach((p, i) => mdlAnimate(exAnims, p, [
      { transform: 'translateY(0%)' }, { transform: 'translateY(110%)' },
    ], { duration: 520, delay: 80 + exAt(i) * 70, easing: 'cubic-bezier(.6, 0, .25, 1)', fill: 'forwards' }));

    let flight = Promise.resolve();
    if (haveCover && !flies) {
      mdlAnimate(exAnims, exCover, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    }
    if (flies) {
      // lepas animasi bawaan, pegang posisi akhirnya lalu terbang mengikuti posisi kartu (dibaca tiap frame)
      exCover.style.transform = 'translate(0px, 0px) rotate(0deg) scale(1)';
      mdlCancel(exCoverAnims);
      flight = new Promise((resolve) => {
        const start = t0 + 120, DUR = 780;
        const hop = Math.min(60, vh * 0.08);
        const step = (now) => {
          const k = Math.max(0, Math.min(1, (now - start) / DUR));
          const e = exInOut(k);
          const tr = tCover.getBoundingClientRect();
          const ok = tr.width > 4;
          const tx = ok ? tr.left + tr.width / 2 : cx, ty = ok ? tr.top + tr.height / 2 : cy;
          const ts = ok ? tr.width / T : 1;
          const x = cx + (tx - cx) * e;
          const y = cy + (ty - cy) * e - Math.sin(Math.PI * k) * hop;
          exCover.style.transform = `translate(${x - cx}px, ${y - cy}px) rotate(${(-2.5 * e).toFixed(2)}deg) scale(${1 + (ts - 1) * e})`;
          if (k < 1) requestAnimationFrame(step); else resolve();
        };
        requestAnimationFrame(step);
      });
      await Promise.race([flight, exWait(1800)]);
      if (token !== exToken) return;
      // mendarat: cover asli muncul, klon memudar, gelombang kecil + "pop"
      const lr = tCover.getBoundingClientRect();
      // serah-terima dalam SATU frame: klon hilang seketika, cover asli muncul di posisi yang sama
      // (tidak ada crossfade, jadi cover tidak tampak dobel), lalu label menyusul satu per satu
      exCover.style.visibility = 'hidden';
      if (exHiddenCover) { exHiddenCover.classList.remove('cp-src-empty'); exHiddenCover = null; }
      exLabelsShow(tCard);
      if (HAS_TRANSLATE && lr.width > 4) {
        try { tCover.animate([{ scale: '1.08' }, { scale: '1' }], { duration: 380, easing: mdlEaseOut }); } catch (e) {  }
        exRing.style.cssText = `left:${lr.left}px;top:${lr.top}px;width:${lr.width}px;height:${lr.height}px`;
        mdlAnimate(exAnims, exRing, [
          { transform: 'scale(1)', opacity: 0.8 },
          { transform: 'scale(1.55)', opacity: 0 },
        ], { duration: 560, easing: mdlEaseOut, fill: 'both' });
      }
    }
    // lepas pemblokir klik begitu cover mendarat; lalu tunggu semua animasi tirai/cover/ring selesai
    // sebelum overlay dilepas (dulu timer tetap 900ms memotong cover & gelombang di tengah jalan)
    exitFx.style.pointerEvents = 'none';
    await exSettle(exAnims, 1600);
    if (token !== exToken) return;
  } catch (err) {
    console.warn('exit transition:', err);
  } finally {
    if (!swapped) { try { backToSongSelect(); } catch (e) {  } }
    if (token === exToken) exCleanup();
  }
}

function leaveToSongSelect(kind) {
  if (exitBusy) return;
  exitBusy = true;
  clearTimeout(psTimer); psTimer = 0;
  clearTimeout(finTimer); finTimer = 0;
  if (kind === 'pause') psClosing = true;
  if (kind === 'finish') { finClosing = true; clearResultTimers(); }
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {  }
  exRun(kind);
}