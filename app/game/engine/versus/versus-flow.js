/* ==========================================================================
   VERSUS FLOW (MODE 2 PEMAIN)
   --------------------------------------------------------------------------
   Modal pilih 1 / 2 pemain (setelah YES di modal Play, sebelum pilih center),
   urutan pilih center pemain 1 lalu pemain 2, akhir lagu dan layar hasil.
   ========================================================================== */

const VP_PERSON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2.2c-3.2 0-8 1.6-8 4.8V21h16v-2c0-3.2-4.8-4.8-8-4.8z"/></svg>';

const vpEl = document.createElement('div');
vpEl.id = 'vs-players';
vpEl.innerHTML = `
  <div class="vp-backdrop"></div>
  <div class="vp-box" role="dialog" aria-modal="true" aria-labelledby="vp-title">
    <button type="button" class="vp-x" aria-label="Close">${Icon.svg('close')}</button>
    <div class="vp-title" id="vp-title">HOW MANY PLAYERS?</div>
    <div class="vp-opts">
      <button type="button" class="vp-opt vp-1" data-n="1">
        <span class="vp-ic">${VP_PERSON}</span><b>1 PLAYER</b><small>Play solo</small>
      </button>
      <button type="button" class="vp-opt vp-2" data-n="2">
        <span class="vp-ic">${VP_PERSON}${VP_PERSON}</span><b>2 PLAYERS</b><small>Split screen versus</small>
      </button>
    </div>
    <div class="vp-note">Player 1 plays on the left, Player 2 on the right. Each player picks their own center, and keys can be set in Option.</div>
  </div>`;
document.body.appendChild(vpEl);
const vpBox = vpEl.querySelector('.vp-box');
const vpBackdrop = vpEl.querySelector('.vp-backdrop');
const vpAnims = [];
let vpState = 'closed', vpCb = null, vpTimer = 0;

function vsAskPlayers(song, cb) {
  clearTimeout(vpTimer);
  mdlCancel(vpAnims);
  vpCb = cb; vpState = 'open';
  vpEl.classList.remove('out');
  vpEl.classList.add('show');
  try { ensureAudio(); UI_SND.ask(); } catch (e) {  }
  if (!mdlReduced()) {
    mdlAnimate(vpAnims, vpBackdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
    mdlAnimate(vpAnims, vpBox, [
      { opacity: 0, transform: 'translateY(28px) scale(.92)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 560, easing: mdlEaseOut, fill: 'backwards' });
    const opts = vpEl.querySelectorAll('.vp-opt');
    mdlAnimate(vpAnims, opts[0], [{ opacity: 0, transform: 'translateX(-34px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 160, easing: mdlEaseOut, fill: 'backwards' });
    mdlAnimate(vpAnims, opts[1], [{ opacity: 0, transform: 'translateX(34px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 220, easing: mdlEaseOut, fill: 'backwards' });
    mdlStagger(vpAnims, [vpEl.querySelector('.vp-title'), vpEl.querySelector('.vp-note'), vpEl.querySelector('.vp-x')], 100, 90, { duration: 520 });
  }
  setTimeout(() => { if (vpState === 'open') vpEl.querySelector('.vp-2').focus({ preventScroll: true }); }, 90);
}

function vpClose(n) {
  if (vpState !== 'open') return;
  vpState = 'closing';
  const cb = vpCb; vpCb = null;
  mdlCancel(vpAnims);
  vpEl.classList.add('out');
  const dur = mdlReduced() ? 80 : 320;
  if (!mdlReduced()) {
    mdlAnimate(vpAnims, vpBox, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'translateY(16px) scale(.94)' }], { duration: 300, easing: mdlEaseIn, fill: 'forwards' });
    mdlAnimate(vpAnims, vpBackdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 40, easing: 'ease-in', fill: 'forwards' });
  }
  vpTimer = setTimeout(() => {
    mdlCancel(vpAnims);
    vpEl.classList.remove('show', 'out');
    vpState = 'closed';
    if (n && cb) cb(n); else if (!n) { try { cpRestoreSource(); } catch (e) {  } }
  }, dur);
}
vpEl.querySelectorAll('.vp-opt').forEach((b) => b.addEventListener('click', () => { try { ensureAudio(); UI_SND.chip(Number(b.dataset.n)); } catch (e) {  } vpClose(Number(b.dataset.n)); }));
vpEl.querySelector('.vp-x').addEventListener('click', () => vpClose(0));
vpBackdrop.addEventListener('click', () => vpClose(0));
vpEl.addEventListener('click', (e) => { if (e.target === vpEl) vpClose(0); });
window.addEventListener('keydown', (e) => {
  if (vpState !== 'open') return;
  e.stopPropagation();
  if (e.code === 'Escape') { e.preventDefault(); vpClose(0); return; }
  const opts = Array.from(vpEl.querySelectorAll('.vp-opt'));
  const i = opts.indexOf(document.activeElement);
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); opts[(Math.max(0, i) + (e.code === 'ArrowRight' ? 1 : -1) + 2) % 2].focus(); }
  else if (e.code === 'Digit1' || e.code === 'Digit2') { e.preventDefault(); vpClose(e.code === 'Digit1' ? 1 : 2); }
}, true);

/* ---------------------------- pilih center: pemain 1 lalu pemain 2 ---------------------------- */
// Kedua pemain memilih di SATU panggung center (tanpa tutup lalu buka lagi):
// pemain 1 NEXT -> kartunya kembali ke slot + tanda P1 -> pemain 2 YES -> animasi mulai sekali saja.
function vsStartPick(song, go) {
  const kit = window.ShopKit, picks = [null, null];
  const begin = () => { vsEnter(picks); go(); };
  const opened = window.Shop && Shop.openLineup(song, () => { picks[1] = kit.centerPick; begin(); }, {
    player: 1, total: 2,
    onFirst: (pick) => { picks[0] = pick; },
  });
  if (!opened) begin();
}

/* ---------------------------- akhir lagu ---------------------------- */
// Dipanggil bila kedua pemain gagal sebelum lagu habis.
function vsFinishRun() {
  if (mode !== 'playing') return;
  music.pause();
  vsShowResults();
}

/* ---------------------------- layar hasil ---------------------------- */
const vrEl = document.createElement('div');
vrEl.id = 'vs-results';
vrEl.setAttribute('role', 'dialog');
vrEl.setAttribute('aria-modal', 'true');
const vrAnims = [], vrTimers = [];
let vrCover = null, vrCard = null;
// rekor duel selama rematch (PLAY AGAIN), direset saat EXIT: [menang P1, menang P2]
let vrTally = [0, 0];

const vrNum = (n) => Math.round(n).toLocaleString();

// Gelar kecil per pemain, hanya dari hasil yang benar-benar diraih.
function vrBadges(p, res) {
  const r = res[p], o = res[1 - p], list = [];
  if (r.ap) list.push('ALL PERFECT');
  else if (r.fc) list.push('FULL COMBO');
  if (r.score > o.score) list.push('TOP SCORE');
  if (r.combo > o.combo) list.push('COMBO KING');
  if (r.stats.PERFECT > o.stats.PERFECT) list.push('SHARPEST');
  if (!list.length) list.push(r.failed ? 'TRY AGAIN' : 'NICE PLAY');
  return list.map((t) => '<em>' + t + '</em>').join('');
}

function vrCol(p, res) {
  const r = res[p];
  const keys = ['PERFECT', 'GREAT', 'GOOD', 'BAD', 'MISS'];
  const total = keys.reduce((s, k) => s + r.stats[k], 0);
  return `
    <section class="vr-col p${p + 1}${r.win ? ' win' : ''}${r.failed ? ' failed' : ''}">
      <div class="vr-ptag">${r.win ? Icon.svg('crown') : ''}<span>PLAYER ${p + 1}</span></div>
      <div class="vr-hero">
        <div class="vr-center" data-p="${p}"><span class="vr-avatar">P${p + 1}</span></div>
        <div class="vr-result">
          <div class="vr-grade g-${r.grade}">${r.failed ? 'FAILED' : r.grade}</div>
          <div class="vr-bonus">Lineup bonus +${r.bonus}%</div>
        </div>
      </div>
      <div class="vr-score"><small>Total Score</small><b data-n="${r.score}">0</b></div>
      <div class="vr-two">
        <div class="vr-stat"><small>Max Combo</small><b data-n="${r.combo}">0</b></div>
        <div class="vr-stat"><small>Accuracy</small><b data-n="${(r.acc * 100).toFixed(1)}" data-pct="1">0.0%</b></div>
      </div>
      <div class="vr-bar">${total ? keys.map((k) => `<i class="jc-${k.toLowerCase()}" style="flex-grow:${r.stats[k]}"></i>`).join('') : ''}</div>
      <div class="vr-judge">
        ${keys.map((k) => `<div class="jc-${k.toLowerCase()}"><span>${k[0] + k.slice(1).toLowerCase()}</span><b data-n="${r.stats[k]}">0</b></div>`).join('')}
      </div>
      <div class="vr-badges">${vrBadges(p, res)}</div>
    </section>`;
}

// Perbandingan langsung di tengah. lowWins: angka lebih kecil lebih baik (Miss).
function vrDuelRow(label, a, b, fmt, lowWins) {
  const lead = a === b ? -1 : ((a > b) !== !!lowWins ? 0 : 1);
  const even = a + b <= 0;
  return `
    <div class="vr-row">
      <div class="vr-row-top">
        <b class="l${lead === 0 ? ' lead' : ''}">${fmt(a)}</b>
        <span>${label}</span>
        <b class="r${lead === 1 ? ' lead' : ''}">${fmt(b)}</b>
      </div>
      <div class="vr-tug"><i style="flex-grow:${even ? 1 : a}"></i><i style="flex-grow:${even ? 1 : b}"></i></div>
    </div>`;
}

function vrDuel(res) {
  const [a, b] = res;
  return `
    <aside class="vr-duel">
      <div class="vr-vs">VS</div>
      ${vrDuelRow('Score', a.score, b.score, vrNum)}
      ${vrDuelRow('Max Combo', a.combo, b.combo, vrNum)}
      ${vrDuelRow('Accuracy', a.acc, b.acc, (v) => (v * 100).toFixed(1) + '%')}
      ${vrDuelRow('Perfect', a.stats.PERFECT, b.stats.PERFECT, vrNum)}
      ${vrDuelRow('Fewest Miss', a.stats.MISS, b.stats.MISS, vrNum, true)}
      <div class="vr-tally"><span>Rematch record</span><b><i class="t1">${vrTally[0]}</i> : <i class="t2">${vrTally[1]}</i></b></div>
    </aside>`;
}

function vrSubtitle(res, w) {
  if (w < 0) return 'Same score. Play again to settle it!';
  const diff = Math.abs(res[0].score - res[1].score);
  if (res[0].failed !== res[1].failed) return 'Survived the whole song while Player ' + (2 - w) + ' failed';
  return (res[0].failed ? 'Both failed, higher score takes it: ' : '') + 'ahead by ' + vrNum(diff) + ' points';
}

// Kartu center tiap pemain (kalau tidak ada, tetap tampil lencana P1 / P2).
function vrFillCenters() {
  vrEl.querySelectorAll('.vr-center').forEach((el) => {
    const run = VS.runs[Number(el.dataset.p)];
    if (!run || !run.center || !window.Shop || !Shop.fillCenter) return;
    const holder = document.createElement('div');
    try { Shop.fillCenter(holder, { cards: run.cards }); } catch (e) {  }
    if (holder.firstChild) el.replaceChildren(...holder.childNodes);
  });
}

function vrConfetti(w) {
  const box = vrEl.querySelector('.vr-confetti');
  if (!box || mdlReduced()) return;
  const colors = w === 0 ? ['#ff6ba6', '#ffc2da', '#ffd23f', '#ffffff'] : w === 1 ? ['#4da8ff', '#bfe0ff', '#ffd23f', '#ffffff'] : ['#ff6ba6', '#4da8ff', '#ffd23f', '#ffffff'];
  for (let i = 0; i < 48; i++) {
    const el = document.createElement('i');
    el.style.left = Math.random() * 100 + '%';
    el.style.background = colors[i % colors.length];
    el.style.animationDuration = (3 + Math.random() * 3) + 's';
    el.style.animationDelay = (Math.random() * 2.5) + 's';
    box.appendChild(el);
  }
}

function vsShowResults() {
  exitHighScoreView();
  mode = 'idle';
  pauseBtn.classList.remove('show');
  setHudVisible(false);
  hideTransientHud();
  releaseAllInputs();
  petals.clear();
  clearSongFx();
  beatPulse.style.opacity = 0; lastBeatOpacity = 0;
  document.body.dataset.tier = 0;
  vsEach(setComboHidden);

  const res = [];
  vsEach((p) => {
    const acc = calcAccuracy(), failed = VS.failed[p];
    const fc = !failed && stats.MISS === 0 && judgedCount > 0;
    res.push({
      score, combo: maxCombo, acc, failed, fc, grade: failed ? 'F' : gradeFor(acc, score),
      ap: fc && stats.BAD === 0 && stats.GREAT === 0 && stats.GOOD === 0,
      stats: Object.assign({}, stats), bonus: VS.runs[p] ? VS.runs[p].bonus : 0, win: false,
    });
  });
  // pemenang: lawan gagal -> menang, selain itu skor tertinggi; sama = seri
  let w = -1;
  if (res[0].failed !== res[1].failed) w = res[0].failed ? 1 : 0;
  else if (res[0].score !== res[1].score) w = res[0].score > res[1].score ? 0 : 1;
  if (w >= 0) { res[w].win = true; vrTally[w]++; }

  const mods = window.Mods ? Mods.chipsHtml(RUN_MODS, false) : '';
  vrEl.innerHTML = `
    <div class="vr-backdrop"></div>
    <div class="vr-confetti" aria-hidden="true"></div>
    <div class="vr-card">
      <div class="vr-tape"></div>
      <header class="vr-head">
        <div class="vr-cover"></div>
        <div class="vr-meta"><b>${escapeHtml(currentSong ? currentSong.title : '')}</b><span>${escapeHtml((currentSong && currentSong.artist) || '')}</span><div class="vr-mods">${mods}</div></div>
      </header>
      <div class="vr-winner">
        <div class="vr-banner ${w < 0 ? 'draw' : 'p' + (w + 1)}">${w < 0 ? 'DRAW!' : 'PLAYER ' + (w + 1) + ' WINS!'}</div>
        <p class="vr-sub">${vrSubtitle(res, w)}</p>
      </div>
      <div class="vr-cols">${vrCol(0, res)}${vrDuel(res)}${vrCol(1, res)}</div>
      <div class="vr-btns">
        <button type="button" class="vr-btn vr-again">${Icon.svg('refresh')}<span>PLAY AGAIN</span></button>
        <button type="button" class="vr-btn vr-exit">${Icon.svg('arrow', 'ic-flip')}<span>EXIT</span></button>
      </div>
    </div>`;
  vrCover = vrEl.querySelector('.vr-cover');
  vrCard = vrEl.querySelector('.vr-card');
  setCoverImage(vrCover, currentSong);
  vrFillCenters();
  vrEl.querySelector('.vr-again').addEventListener('click', vrAgain);
  vrEl.querySelector('.vr-exit').addEventListener('click', () => { if (!exitBusy) { vrTally = [0, 0]; leaveToSongSelect('versus'); } });
  if (!vrEl.parentNode) document.body.appendChild(vrEl);
  vrClearTimers();
  vrEl.style.opacity = '';
  vrEl.classList.remove('decided');
  vrEl.classList.add('show');
  vrPlayIn(res, w);
}

function vrAt(ms, fn) { vrTimers.push(setTimeout(fn, ms)); }
function vrClearTimers() { vrTimers.forEach(clearTimeout); vrTimers.length = 0; mdlCancel(vrAnims); }

function vrPlayIn(res, w) {
  const reduced = mdlReduced();
  const cols = Array.from(vrEl.querySelectorAll('.vr-col'));
  if (!reduced) {
    mdlAnimate(vrAnims, vrEl.querySelector('.vr-backdrop'), [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    mdlAnimate(vrAnims, vrCard, [{ opacity: 0, transform: 'translateY(30px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 640, easing: mdlEaseOut, fill: 'backwards' });
    mdlAnimate(vrAnims, cols[0], [{ opacity: 0, transform: 'translateX(-60px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 220, easing: mdlEaseOut, fill: 'backwards' });
    mdlAnimate(vrAnims, cols[1], [{ opacity: 0, transform: 'translateX(60px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 280, easing: mdlEaseOut, fill: 'backwards' });
    mdlStagger(vrAnims, Array.from(vrEl.querySelectorAll('.vr-row')), 520, 90);
    mdlStagger(vrAnims, Array.from(vrEl.querySelectorAll('.vr-btn')), 700, 80);
    mdlAnimate(vrAnims, vrEl.querySelector('.vr-vs'), [{ opacity: 0, transform: 'scale(.2) rotate(-30deg)' }, { opacity: 1, transform: 'scale(1) rotate(0)' }], { duration: 560, delay: 420, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' });
  }
  vrAt(reduced ? 0 : 500, () => {
    vrEl.querySelectorAll('[data-n]').forEach((b) => {
      const n = Number(b.dataset.n) || 0;
      if (b.dataset.pct) animateNumber(b, n, 900, (v) => v.toFixed(1) + '%');
      else animateNumber(b, n, 1000);
    });
  });
  vrAt(reduced ? 0 : 1500, () => {
    vrEl.querySelectorAll('.vr-grade').forEach((g, i) => {
      g.style.opacity = 1;
      mdlAnimate(vrAnims, g, [
        { transform: 'scale(3) rotate(-24deg)', opacity: 0 },
        { transform: 'scale(.9) rotate(-6deg)', opacity: 1, offset: .55 },
        { transform: 'scale(1.08) rotate(-9deg)', opacity: 1, offset: .78 },
        { transform: 'scale(1) rotate(-8deg)', opacity: 1 },
      ], { duration: 520, delay: i * 180, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'both' });
      vrAt(i * 180 + 80, () => { try { playStampSound(res[i].grade === 'F' ? 'C' : res[i].grade); } catch (e) {  } });
    });
  });
  vrAt(reduced ? 0 : 2300, () => {
    vrEl.classList.add('decided');
    if (w >= 0) { try { playRecordSound(); } catch (e) {  } }
    vrConfetti(w);
    const b = vrEl.querySelector('.vr-banner');
    mdlAnimate(vrAnims, b, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'both' });
  });
}

function vrAgain() {
  if (!currentSong || exitBusy) return;
  mdlAnimate(vrAnims, vrEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
  vrAt(280, () => { vsHideResults(); startPlayback(); });
}

function vsHideResults() {
  vrClearTimers();
  vrEl.classList.remove('show', 'decided');
  const box = vrEl.querySelector('.vr-confetti');
  if (box) box.textContent = '';
}

// Untuk transisi keluar (exit-transition.js)
function vsResultsCover() { return vrCover; }
function vsResultsCard() { return vrCard; }