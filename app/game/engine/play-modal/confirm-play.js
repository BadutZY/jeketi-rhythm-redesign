/* ==========================================================================
   PLAY SONG MODAL
   --------------------------------------------------------------------------
   Modal PLAY THIS SONG?: cover terbang, piringan, tombol YES / NO / HIGH SCORE / MODS.
   ========================================================================== */

/* ---------------------------- MODAL PLAY SONG ---------------------------- */
const confirmEl = document.createElement('div');
confirmEl.id = 'confirm-play';
confirmEl.innerHTML = `
  <div class="cp-backdrop"></div>
  <div class="cp-box" role="dialog" aria-modal="true" aria-labelledby="cp-title">
    <div class="cp-bg"></div>
    <button type="button" class="cp-x" aria-label="Close">${Icon.svg('close')}</button>
    <div class="cp-stage">
      <div class="cp-vinyl"><i></i></div>
      <div class="cp-cover"><span>${Icon.svg('note')}</span><img alt=""></div>
    </div>
    <div class="cp-info">
      <div class="cp-title" id="cp-title">${Icon.svg('note')}<span>PLAY THIS SONG?</span></div>
      <div class="cp-song"></div>
      <div class="cp-artist"></div>
      <div class="cp-best"></div>
      <div class="cp-btns">
        <button type="button" class="cp-yes">${Icon.svg('play')}<span>YES</span></button>
        <button type="button" class="cp-no"><span>NO</span></button>
      </div>
      <div class="cp-links">
        <button type="button" class="cp-hs">${Icon.svg('trophy')}<span class="cp-hs-t">HIGH SCORE</span></button>
        ${window.Mods ? '<button type="button" class="cp-hs cp-mods" aria-haspopup="dialog">' + Mods.buttonInner() + '</button>' : ''}
      </div>
    </div>
  </div>`;
document.body.appendChild(confirmEl);
const cpBackdrop = confirmEl.querySelector('.cp-backdrop');
const cpBg = confirmEl.querySelector('.cp-bg');
const cpVinyl = confirmEl.querySelector('.cp-vinyl');
const cpCover = confirmEl.querySelector('.cp-cover');
const cpInfo = confirmEl.querySelector('.cp-info');
const cpSong = confirmEl.querySelector('.cp-song'), cpArtist = confirmEl.querySelector('.cp-artist');
const cpBest = confirmEl.querySelector('.cp-best');
const cpImg = confirmEl.querySelector('.cp-cover img'), cpYes = confirmEl.querySelector('.cp-yes'), cpNo = confirmEl.querySelector('.cp-no');
const cpX = confirmEl.querySelector('.cp-x');
const cpHs = confirmEl.querySelector('.cp-hs'), cpHsText = confirmEl.querySelector('.cp-hs-t');
const cpMods = confirmEl.querySelector('.cp-mods');
if (window.Mods) Mods.syncButton();
let confirmSong = null;
let cpState = 'closed';
let cpTimer = 0, cpTimer2 = 0;
const cpAnims = [];

function cpSourceCard(song) {
  if (!song) return null;
  return Array.prototype.find.call(songGrid.querySelectorAll('.song-card'), c => c.dataset.songId === song.id) || null;
}
function cpSourceRect(song) {
  const card = cpSourceCard(song);
  const cv = card && card.querySelector('.song-cover');
  if (!cv) return null;
  const r = cv.getBoundingClientRect();
  return mdlRectOk(r) ? r : null;
}
/* Cover di menu utama dikosongkan selama modal terbuka, supaya hanya ada SATU cover
   (yang terbang) dan tidak ada dobel. Dikembalikan persis saat cover mendarat. */
let cpHiddenCover = null;
function cpHideSource(song) {
  cpRestoreSource();
  const card = cpSourceCard(song), cv = card && card.querySelector('.song-cover');
  if (!cv) return;
  cv.classList.add('cp-src-empty');
  cpHiddenCover = cv;
}
function cpRestoreSource() {
  if (cpHiddenCover) { cpHiddenCover.classList.remove('cp-src-empty'); cpHiddenCover = null; }
}
/* Label di kartu lagu (stamp rating, label treasure, badge daily, tombol play) dianimasikan
   HILANG lebih dulu saat modal PLAY dibuka, dan baru dianimasikan MUNCUL lagi setelah modal
   tertutup & cover sudah kembali. Memakai WAAPI + properti individual (opacity/scale/translate)
   supaya tidak bentrok dengan transform bawaan tiap label (rotate stamp, bob tombol play). */
let cpLblCard = null, cpLblHow = 'no';
const cpLblOut = [], cpLblIn = [];
const CP_LBL_SEL = '.daily-badge, .song-treasure, .song-stamp, .song-best, .card-play-btn';
function cpLabelEls(card) { return card ? Array.prototype.slice.call(card.querySelectorAll(CP_LBL_SEL)) : []; }
function cpLabelsReset() { mdlCancel(cpLblOut); mdlCancel(cpLblIn); cpLblCard = null; }
function cpLabelsHide(song) {
  cpLabelsReset();
  const card = cpSourceCard(song);
  if (!card) return;
  cpLblCard = card;
  const quick = mdlReduced();
  cpLabelEls(card).forEach((el, i) => {
    mdlAnimate(cpLblOut, el, [
      { opacity: 1, scale: '1', translate: '0px 0px' },
      { opacity: 0, scale: '.55', translate: '0px 8px' },
    ], { duration: quick ? 1 : 260, delay: quick ? 0 : i * 45, easing: 'cubic-bezier(.4, 0, .9, .5)', fill: 'forwards' });
  });
}
function cpLabelsShow(animate) {
  const card = cpLblCard;
  mdlCancel(cpLblOut);
  cpLblCard = null;
  if (!card || !animate || mdlReduced()) return;
  cpLabelEls(card).forEach((el, i) => {
    mdlAnimate(cpLblIn, el, [
      { opacity: 0, scale: '.5', translate: '0px 10px' },
      { opacity: 1, scale: '1', translate: '0px 0px' },
    ], { duration: 520, delay: 40 + i * 85, easing: 'cubic-bezier(.34, 1.35, .5, 1)', fill: 'backwards' });
  });
}
/* Bar kartu di bagian bawah layar (#squad-bar) dikecualikan dari backdrop modal (blur + gelap),
   jadi kartunya tetap jelas. Tinggi bar dikirim ke CSS lewat variabel --cp-sq-h. */
function cpSyncSquad() {
  /* Mask SVG: seluruh layar TERLIHAT (kena blur + gelap) kecuali bentuk bar kartu dan pil tag
     "TEAM +%" yang menonjol di atasnya -> keduanya tetap tajam & terang, tanpa tepi terpotong. */
  let mask = 'none';
  try {
    const bar = document.getElementById('squad-bar');
    const o = cpBackdrop.getBoundingClientRect();
    if (bar && bar.classList.contains('show') && o.width > 0 && o.height > 0) {
      const r = bar.getBoundingClientRect();
      if (r.height > 0 && r.bottom > 0 && r.top < o.bottom) {
        const W = o.width, H = o.height, f = (n) => Number(n.toFixed(2));
        const top = Math.floor(r.top - o.top);
        let holes = '<rect x="0" y="' + top + '" width="' + f(W) + '" height="' + f(Math.max(0, H - top + 2)) + '"/>';
        const tg = bar.querySelector('.sq-tag');
        if (tg) {
          const t = tg.getBoundingClientRect();
          if (t.width > 0 && t.height > 0 && t.top < r.top) {
            const pad = 1, cs = getComputedStyle(tg);
            const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, t.height / 2) + pad;
            holes += '<rect x="' + f(t.left - o.left - pad) + '" y="' + f(t.top - o.top - pad) + '" width="' + f(t.width + pad * 2) +
              '" height="' + f(t.height + pad * 2) + '" rx="' + f(rad) + '" ry="' + f(rad) + '"/>';
          }
        }
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + f(W) + '" height="' + f(H) + '" viewBox="0 0 ' + f(W) + ' ' + f(H) + '">' +
          '<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="' + f(W) + '" height="' + f(H) + '">' +
          '<rect width="' + f(W) + '" height="' + f(H) + '" fill="#fff"/><g fill="#000">' + holes + '</g></mask></defs>' +
          '<rect width="' + f(W) + '" height="' + f(H) + '" fill="#000" mask="url(#m)"/></svg>';
        mask = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
      }
    }
  } catch (e) { mask = 'none'; }
  confirmEl.style.setProperty('--cp-mask', mask);
}
window.addEventListener('resize', () => { if (cpState === 'open') cpSyncSquad(); });
/* Tombol EDIT LINEUP menonjol di atas bar kartu, jadi separuhnya tertutup backdrop gelap modal
   (dan memang tidak bisa dipakai selama modal terbuka). Selama modal tampil tombolnya dihilangkan
   dengan animasi halus (kelas .cp-away di #squad-bar, transisinya di lineup-editor.css),
   lalu dimunculkan lagi SETELAH modal benar-benar selesai tertutup (cpFinishClose). */
function cpSquadAway(on) {
  const bar = document.getElementById('squad-bar');
  if (bar) bar.classList.toggle('cp-away', !!on);
}
(function cpWatchSquad() {
  const bar = document.getElementById('squad-bar');
  if (!bar || !('ResizeObserver' in window)) return;
  const sync = () => { if (cpState === 'open') cpSyncSquad(); };
  new ResizeObserver(sync).observe(bar);
  bar.addEventListener('animationend', sync);
  bar.addEventListener('transitionend', sync);
})();
const cpAngleOf = (t) => {
  const m = t && t !== 'none' ? String(t).match(/matrix\(([^)]+)\)/) : null;
  if (!m) return 0;
  const v = m[1].split(',').map(parseFloat);
  return Math.atan2(v[1], v[0]);
};
/* Keyframes terbang yang MENCOCOKKAN cover menu utama: posisi, ukuran, sudut,
   serta border, radius & warna ikut berubah halus ke gaya cover modal. */
function cpCoverFlyKeys(song) {
  const card = cpSourceCard(song), cv = card && card.querySelector('.song-cover');
  if (!cv) return null;
  const src = cv.getBoundingClientRect();
  if (!mdlRectOk(src)) return null;
  const el = cpCover, W = el.offsetWidth;
  if (!W) return null;
  const to = el.getBoundingClientRect();
  if (!to.width) return null;
  const ang = cpAngleOf(getComputedStyle(card).transform);
  const srcW = src.width / (Math.abs(Math.cos(ang)) + Math.abs(Math.sin(ang)));
  const k = srcW / (cv.offsetWidth || srcW);
  const sc = Math.max(.05, srcW / W);
  const a = getComputedStyle(cv), b = getComputedStyle(el);
  const restAng = cpAngleOf(b.transform);
  const dx = (src.left + src.width / 2) - (to.left + to.width / 2);
  const dy = (src.top + src.height / 2) - (to.top + to.height / 2);
  const none = '0 0 0 0px rgba(0,0,0,0), 0 0 0 0px rgba(0,0,0,0)';
  return [
    {
      transform: `translate(${dx}px, ${dy}px) rotate(${ang}rad) scale(${sc})`,
      borderRadius: (parseFloat(a.borderTopLeftRadius) * k / sc) + 'px',
      borderWidth: (parseFloat(a.borderTopWidth) * k / sc) + 'px',
      borderColor: a.borderTopColor, boxShadow: none,
    },
    {
      transform: `translate(0px, 0px) rotate(${restAng}rad) scale(1)`,
      borderRadius: b.borderTopLeftRadius, borderWidth: b.borderTopWidth,
      borderColor: b.borderTopColor, boxShadow: b.boxShadow,
    },
  ];
}

function cpPlayIn(song) {
  const L = cpAnims;
  if (mdlReduced()) {
    mdlAnimate(L, confirmEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    return;
  }
  const from = cpSourceRect(song);
  mdlAnimate(L, cpBackdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 560, easing: 'ease-out' });
  mdlAnimate(L, cpBg, [
    { opacity: 0, transform: 'translateY(26px) scale(.9)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 900, easing: mdlEaseSoft, fill: 'backwards' });
  const keys = from && cpCoverFlyKeys(song);
  if (keys) {
    cpHideSource(song);
    mdlAnimate(L, cpCover, keys, { duration: 1000, easing: mdlEaseSoft, fill: 'backwards' });
  } else {
    const rest = getComputedStyle(cpCover).transform;
    const r = rest && rest !== 'none' ? rest : '';
    mdlAnimate(L, cpCover, [
      { opacity: 0, transform: `scale(.6) ${r}`.trim() },
      { opacity: 1, transform: `scale(1) ${r}`.trim() },
    ], { duration: 800, easing: mdlEaseSoft, fill: 'backwards' });
  }
  mdlAnimate(L, cpVinyl, [
    { opacity: 0, transform: 'translateX(-48%) scale(.82)' },
    { opacity: 1, transform: 'translateX(0) scale(1)' },
  ], { duration: 900, delay: 460, easing: mdlEaseSoft, fill: 'backwards' });
  mdlStagger(L, Array.from(cpInfo.children), 420, 75, { duration: 620, easing: mdlEaseSoft });
  mdlAnimate(L, cpX, [
    { opacity: 0, transform: 'scale(.4) rotate(-90deg)' },
    { opacity: 1, transform: 'scale(1) rotate(0deg)' },
  ], { duration: 600, delay: 560, easing: mdlEaseSoft, fill: 'backwards' });
}

function askPlay(song) {
  if (cpState === 'open' && confirmSong === song) return;
  clearTimeout(cpTimer);
  mdlCancel(cpAnims);
  confirmSong = song;
  cpHsText.textContent = 'HIGH SCORE';
  cpSong.textContent = song.title || song.id || '';
  cpArtist.textContent = song.artist || '';
  const best = loadBest(song.id);
  const hasBest = !!(best && best.score > 0);
  cpHs.classList.toggle('none', !hasBest);
  if (hasBest) {
    const g = String(best.grade || '').replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
    cpBest.innerHTML = Icon.svg('star') + '<span>BEST ' + Math.round(best.score).toLocaleString() + '</span>' + (g ? '<b class="g-' + g + '">' + g + '</b>' : '');
  } else {
    cpBest.innerHTML = '';
  }
  cpImg.style.display = 'none';
  cpImg.onload = () => { cpImg.style.display = 'block'; };
  cpImg.onerror = () => { cpImg.style.display = 'none'; };
  cpImg.removeAttribute('src');
  if (song.cover) cpImg.src = song.cover;
  cpRestoreSource();
  cpLabelsHide(song);
  { const sc0 = cpSourceCard(song), si = sc0 && sc0.querySelector('.song-cover img'); if (si && si.complete && si.naturalWidth) cpImg.style.display = 'block'; }
  confirmEl.classList.remove('out', 'behind');
  confirmEl.classList.add('show');
  cpSquadAway(true);
  if (window.Mods) Mods.syncButton();
  cpSyncSquad();
  cpState = 'open';
  try { ensureAudio(); UI_SND.ask(); } catch (e) {  }
  cpPlayIn(song);
  setTimeout(() => { if (cpState === 'open') cpYes.focus({ preventScroll: true }); }, 80);
}

function cpFinishClose() {
  clearTimeout(cpTimer); clearTimeout(cpTimer2);
  mdlCancel(cpAnims);
  const cvBack = cpHiddenCover;
  cpRestoreSource();
  confirmEl.classList.remove('show', 'out', 'behind');
  confirmEl.inert = false;
  cpState = 'closed';
  cpSquadAway(false);
  /* Setelah YES, cover kartu lagu di menu tidak boleh "pop" tiba-tiba: dimunculkan halus
     (di belakang layar lineup / permainan), lalu label menyusul. */
  if (cpLblHow === 'yes' && cvBack && !mdlReduced()) {
    mdlAnimate(cpLblIn, cvBack, [{ opacity: 0 }, { opacity: 1 }], { duration: 480, delay: 80, easing: 'ease-out', fill: 'backwards' });
  }
  cpLabelsShow(true);
}

// how: 'no' (kembali ke kartu lagu) | 'yes' (lanjut main)
function closeConfirm(how) {
  if (cpState !== 'open') return;
  cpState = 'closing';
  cpLblHow = how;
  const song = confirmSong;
  confirmSong = null;
  clearTimeout(cpTimer);
  mdlCancel(cpAnims);
  confirmEl.classList.add('out');
  confirmEl.classList.remove('behind');
  const L = cpAnims;
  const kids = Array.from(cpInfo.children);
  let dur = 300;
  if (mdlReduced()) {
    dur = 130;
    mdlAnimate(L, confirmEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  } else if (how === 'yes') {
    /* Tombol PLAY ditekan: modal TIDAK langsung hilang. Urutannya (kebalikan animasi masuk):
       tombol & label turun memudar satu per satu -> piringan hitam masuk kembali ke balik cover
       -> cover "naik" sedikit lalu tenggelam halus bersama kartu & backdrop. Layar permainan baru
       dimulai di tengah animasi (lihat cpScheduleProceed) sehingga terasa menyatu. */
    dur = 760;
    kids.slice().reverse().forEach((k, i) => mdlAnimate(L, k, [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(10px)' },
    ], { duration: 260, delay: i * 45, easing: 'cubic-bezier(.4, 0, .9, .5)', fill: 'forwards' }));
    mdlAnimate(L, cpX, [
      { opacity: 1, transform: 'scale(1) rotate(0deg)' },
      { opacity: 0, transform: 'scale(.4) rotate(90deg)' },
    ], { duration: 300, delay: 60, easing: mdlEaseIn, fill: 'forwards' });
    mdlAnimate(L, cpVinyl, [
      { opacity: 1, transform: 'translateX(0) scale(1)' },
      { opacity: 0, transform: 'translateX(-46%) scale(.84)' },
    ], { duration: 460, delay: 120, easing: mdlEaseSoft, fill: 'forwards' });
    mdlAnimate(L, cpCover, [
      { opacity: 1, scale: '1' },
      { opacity: 1, scale: '1.07', offset: .3 },
      { opacity: 0, scale: '.92' },
    ], { duration: 560, delay: 200, easing: mdlEaseSoft, fill: 'forwards' });
    mdlAnimate(L, cpBg, [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(16px) scale(.95)' },
    ], { duration: 480, delay: 200, easing: 'cubic-bezier(.4, 0, .8, .5)', fill: 'forwards' });
    mdlAnimate(L, cpBackdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 180, easing: 'ease-in-out', fill: 'forwards' });
  } else {
    dur = 760;
    const to = cpSourceRect(song);
    const keys = to && cpCoverFlyKeys(song);
    mdlAnimate(L, cpBackdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 560, delay: 140, easing: 'ease-in', fill: 'forwards' });
    mdlAnimate(L, cpBg, [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(18px) scale(.94)' },
    ], { duration: 460, easing: 'cubic-bezier(.4, 0, .8, .5)', fill: 'forwards' });
    kids.concat([cpX]).forEach(k => mdlAnimate(L, k, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }));
    mdlAnimate(L, cpVinyl, [
      { opacity: 1, transform: 'translateX(0) scale(1)' },
      { opacity: 0, transform: 'translateX(-44%) scale(.85)' },
    ], { duration: 420, easing: mdlEaseIn, fill: 'forwards' });
    if (keys) {
      const rev = keys.slice().reverse();
      rev[0] = Object.assign({}, rev[0], { opacity: 1 });
      rev[1] = Object.assign({}, rev[1], { opacity: 1 });
      /* Cover modal TIDAK di-fade keluar: ia tetap tampak penuh sampai modal benar-benar
         ditutup (cpFinishClose). Cover menu utama sudah dimunculkan lebih dulu DI BAWAH-nya,
         jadi saat modal hilang, cover menu utama sudah terlukis dan tidak ada jeda kosong. */
      mdlAnimate(L, cpCover, [rev[0], rev[1]], { duration: 760, easing: mdlEaseSoft, fill: 'forwards' });
      clearTimeout(cpTimer2);
      cpTimer2 = setTimeout(cpRestoreSource, 760 * 0.88);
    } else {
      mdlAnimate(L, cpCover, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    }
  }
  cpTimer = setTimeout(cpFinishClose, dur + 40);
}
/* Mulai lagu / buka lineup di tengah animasi keluar modal (bukan sebelum animasi), supaya
   menu di belakang modal tidak lenyap mendadak selagi modal masih memudar. */
let cpProceedTimer = 0;
function cpScheduleProceed(song) {
  clearTimeout(cpProceedTimer);
  cpProceedTimer = setTimeout(() => { cpProceedTimer = 0; proceedSong(song); }, mdlReduced() ? 0 : 400);
}
function denyPlay() { if (cpState !== 'open') return; try { ensureAudio(); UI_SND.no(); } catch (e) {  } closeConfirm('no'); }

cpYes.addEventListener('click', () => { const s = confirmSong; if (!s || cpState !== 'open') return; closeConfirm('yes'); cpScheduleProceed(s); });
cpNo.addEventListener('click', () => closeConfirm('no'));
cpX.addEventListener('click', () => closeConfirm('no'));
confirmEl.addEventListener('click', (e) => { if (e.target === confirmEl || e.target === cpBackdrop) denyPlay(); });
if (cpMods) cpMods.addEventListener('click', (e) => {
  e.stopPropagation();
  if (cpState !== 'open' || !confirmSong || !window.Mods) return;
  Mods.open();
});
cpHs.addEventListener('click', () => {
  if (cpState !== 'open' || !confirmSong) return;
  if (!openHighScoreView(confirmSong)) {
    cpHsText.textContent = 'NO SCORE YET';
    mdlAnimate(cpAnims, cpHs, [
      { transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' },
      { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' },
    ], { duration: 340, easing: 'ease-out' });
    setTimeout(() => { if (cpHsText.textContent === 'NO SCORE YET') cpHsText.textContent = 'HIGH SCORE'; }, 1400);
  }
});