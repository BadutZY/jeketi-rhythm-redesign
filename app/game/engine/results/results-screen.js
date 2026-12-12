/* ==========================================================================
   RESULTS SCREEN
   --------------------------------------------------------------------------
   Layar FINISH: markup, animasi masuk / keluar, confetti, stempel grade
   dan pengisian hasil permainan.
   ========================================================================== */

const results = document.createElement('div');
results.id = 'results';
results.setAttribute('role', 'dialog');
results.setAttribute('aria-modal', 'true');
results.innerHTML = `
  <div class="hs-backdrop"></div>
  <div class="fin-stage fin-only" aria-hidden="true"><div class="fin-rays"></div><div class="fin-glow"></div></div>
  <div class="fin-confetti fin-only" aria-hidden="true"></div>
  <div class="results-card">
    <div class="hs-panel"></div>
    <button type="button" class="hs-close" aria-label="Close high score">${Icon.svg('close')}</button>
    <img class="results-girl" src="images/neru.png" alt="">
    <div class="tape-top"></div>
    <div class="results-layout">
      <div class="results-left">
        <div class="record-badge" id="final-record">${Icon.svg('crown')}<span>NEW RECORD!</span></div>
        <div class="rl-mid">
          <div class="rl-cover-wrap">
            <div class="results-cover" id="final-cover"></div>
            <div class="grade-stamp" id="final-grade"></div>
          </div>
          <div class="results-song" id="final-song"></div>
          <div class="results-artist fin-only" id="final-artist"></div>
          <div class="rl-mods" id="final-mods"></div>
          <div class="rl-grade-row">
            <div class="rl-center" id="final-center"></div>
            <div class="rl-points" id="final-points"></div>
          </div>
        </div>
      </div>
      <div class="results-right">
        <div class="results-title"><img src="images/finish.gif" class="title-img" alt="FINISH!"></div>
        <div class="results-banner" id="final-banner"></div>
        <div class="results-stats">
          <div class="results-stat rs-score">
            <div class="results-label">Total Score</div>
            <div class="results-value" id="final-score">0</div>
          </div>
          <div class="results-stat rs-combo">
            <div class="results-label">Max Combo</div>
            <div class="results-value combo-value" id="final-combo">0</div>
            <div class="fin-meter fin-meter-combo fin-only"><i id="final-combo-bar"></i></div>
          </div>
          <div class="results-stat rs-acc">
            <div class="results-label">Accuracy</div>
            <div class="results-value acc-value" id="final-acc">0%</div>
            <div class="fin-meter fin-only"><i id="final-acc-bar"></i></div>
          </div>
        </div>
        <div class="judge-bar fin-only" id="judge-bar">
          <i class="jb jb-perfect"></i><i class="jb jb-great"></i><i class="jb jb-good"></i><i class="jb jb-bad"></i><i class="jb jb-miss"></i>
        </div>
        <div class="judge-counts">
          <div class="judge-cell jc-perfect"><div class="judge-name">Perfect</div><div class="judge-num" id="jc-perfect">0</div></div>
          <div class="judge-cell jc-great"><div class="judge-name">Great</div><div class="judge-num" id="jc-great">0</div></div>
          <div class="judge-cell jc-good"><div class="judge-name">Good</div><div class="judge-num" id="jc-good">0</div></div>
          <div class="judge-cell jc-bad"><div class="judge-name">Bad</div><div class="judge-num" id="jc-bad">0</div></div>
          <div class="judge-cell jc-miss"><div class="judge-name">Miss</div><div class="judge-num" id="jc-miss">0</div></div>
        </div>
        <div class="results-buttons">
          <button type="button" id="btn-play-again" class="fin-btn fin-again">${Icon.svg('refresh')}<span>PLAY AGAIN</span></button>
          <button type="button" id="btn-back" class="fin-btn fin-exit">${Icon.svg('arrow', 'ic-flip')}<span>EXIT</span></button>
        </div>
        <div class="hs-actions">
          <button type="button" class="hs-done">${Icon.svg('close')}<span>CLOSE</span></button>
          <div class="hs-hint">Tap outside or press ESC to close</div>
        </div>
      </div>
    </div>
  </div>
`;
document.body.appendChild(results);
const finalScoreEl = document.getElementById('final-score');
const finalComboEl = document.getElementById('final-combo');
const finalAccEl = document.getElementById('final-acc');
const finalSongEl = document.getElementById('final-song');
const finalCoverEl = document.getElementById('final-cover');
const finalGradeEl = document.getElementById('final-grade');
const finalBannerEl = document.getElementById('final-banner');
const finalRecordEl = document.getElementById('final-record');
const finalCenterEl = document.getElementById('final-center');
function fillResultCenter(saved) {
  if (!finalCenterEl) return;
  finalCenterEl.textContent = '';
  try {
    if (window.Shop && Shop.fillCenter) Shop.fillCenter(finalCenterEl, saved);
  } catch (e) {  }
}
const finalPointsEl = document.getElementById('final-points');
const judgeNumEls = {
  PERFECT: document.getElementById('jc-perfect'),
  GREAT: document.getElementById('jc-great'),
  GOOD: document.getElementById('jc-good'),
  BAD: document.getElementById('jc-bad'),
  MISS: document.getElementById('jc-miss'),
};
const btnPlayAgain = document.getElementById('btn-play-again');
const btnBack = document.getElementById('btn-back');
const finStage = results.querySelector('.fin-stage');
const finConfetti = results.querySelector('.fin-confetti');
const finArtistEl = document.getElementById('final-artist');
const finalModsEl = document.getElementById('final-mods');
// chip mod (AUTO / NF / SD / PF / DT) di bawah judul lagu pada layar hasil & high score
function fillResultMods(arr) {
  if (!finalModsEl) return;
  const o = {};
  (arr || []).forEach((id) => { o[id] = true; });
  finalModsEl.innerHTML = window.Mods ? Mods.chipsHtml(o, false) : '';
}
const finAccBarEl = document.getElementById('final-acc-bar');
const finComboBarEl = document.getElementById('final-combo-bar');
const finJudgeBarEl = document.getElementById('judge-bar');
const FIN_JUDGE_KEYS = ['PERFECT', 'GREAT', 'GOOD', 'BAD', 'MISS'];
const FIN_CONFETTI_COLORS = ['#ff66a3', '#ffcc33', '#5dbcf2', '#3cb54a', '#ffffff', '#c39bff'];
const finAnims = [];
let finClosing = false, finTimer = 0;

let resultTimers = [];
function clearResultTimers() {
  resultTimers.forEach(clearTimeout);
  resultTimers = [];
}
function afterMs(ms, fn) { resultTimers.push(setTimeout(fn, ms)); }

function hideResults() {
  clearResultTimers();
  finReset();
  try { exitHighScoreView(); } catch (e) {  }
  results.classList.remove('show');
}

/* ------------------------------ FINISH SCREEN ------------------------------
   Satu alur animasi yang nyambung:
   panggung (sinar) muncul -> kartu naik -> cover "jatuh" seperti polaroid ->
   judul FINISH memantul -> statistik berurutan + angka menghitung ->
   bar akurasi & distribusi judgement mengisi -> stempel grade + gelombang + confetti ->
   banner FC/AP -> NEW RECORD. Keluar: kartu turun & memudar, lalu aksi dijalankan. */
function finReset() {
  clearTimeout(finTimer); finTimer = 0;
  finClosing = false;
  mdlCancel(finAnims);
  results.classList.remove('fin-out');
  if (finConfetti) finConfetti.textContent = '';
  results.querySelectorAll('.fin-ring').forEach(el => el.remove());
}

function finPieces() {
  const q = (sel) => Array.from(results.querySelectorAll(sel));
  return {
    card: results.querySelector('.results-card'),
    title: results.querySelector('.results-right .results-title'),
    left: [].concat(q('.results-left .results-song'), q('.results-left .results-artist')),
    stats: q('.results-stats .results-stat'),
    judges: [].concat(q('.results-right .judge-bar'), q('.results-right .judge-counts')),
    buttons: q('.results-buttons .fin-btn'),
  };
}

function playFinishIn() {
  const L = finAnims;
  mdlCancel(L);
  if (mdlReduced()) {
    mdlAnimate(L, results, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    return;
  }
  const p = finPieces();
  const countEase = 'cubic-bezier(.33, 1, .68, 1)'; // sama dengan easing animateNumber (ease-out cubic)
  mdlAnimate(L, results, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease-out' });
  mdlAnimate(L, finStage, [
    { opacity: 0, transform: 'scale(.72)' },
    { opacity: 1, transform: 'scale(1)' },
  ], { duration: 1200, easing: mdlEaseOut, fill: 'backwards' });
  mdlAnimate(L, p.card, [
    { opacity: 0, transform: 'translateY(56px) scale(.92)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 720, delay: 60, easing: mdlEaseOut, fill: 'backwards' });
  mdlAnimate(L, finalCoverEl, [
    { opacity: 0, transform: 'translateY(-44px) rotate(-14deg) scale(1.14)' },
    { opacity: 1, transform: 'translateY(0) rotate(-3deg) scale(1)' },
  ], { duration: 780, delay: 200, easing: 'cubic-bezier(.2, 1.25, .4, 1)', fill: 'backwards' });
  if (p.title) mdlAnimate(L, p.title, [
    { opacity: 0, transform: 'scale(.55) rotate(-5deg)' },
    { opacity: 1, transform: 'scale(1.06) rotate(1deg)', offset: 0.62 },
    { opacity: 1, transform: 'scale(1) rotate(0deg)' },
  ], { duration: 660, delay: 230, easing: mdlEaseOut, fill: 'backwards' });
  mdlStagger(L, p.left, 380, 70);
  mdlStagger(L, p.stats, 330, 80);
  mdlStagger(L, p.judges, 520, 70);
  mdlStagger(L, p.buttons, 700, 80);
  // Bar akurasi mengisi bersamaan dengan angka akurasi yang menghitung (mulai 400 ms).
  [finComboBarEl, finAccBarEl].forEach(bar => mdlAnimate(L, bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    { duration: 900, delay: 400, easing: countEase, fill: 'backwards' }));
  if (finJudgeBarEl && !finJudgeBarEl.hidden) {
    mdlAnimate(L, finJudgeBarEl, [
      { clipPath: 'inset(0 100% 0 0 round 999px)' },
      { clipPath: 'inset(0 0% 0 0 round 999px)' },
    ], { duration: 900, delay: 560, easing: countEase, fill: 'backwards' });
  }
}

// Gelombang saat stempel grade "mendarat", plus confetti untuk hasil bagus.
function finStampImpact(grade, celebrate) {
  if (mdlReduced() || !results.classList.contains('show') || finClosing) return;
  const wrap = finalGradeEl.parentNode;
  const gr = finalGradeEl.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  if (gr.width) {
    const ring = document.createElement('i');
    ring.className = 'fin-ring g-' + grade;
    ring.style.left = (gr.left - wr.left + gr.width / 2) + 'px';
    ring.style.top = (gr.top - wr.top + gr.height / 2) + 'px';
    ring.style.width = ring.style.height = gr.width + 'px';
    wrap.appendChild(ring);
    const a = mdlAnimate(finAnims, ring, [
      { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0.95 },
      { transform: 'translate(-50%, -50%) scale(2.6)', opacity: 0 },
    ], { duration: 760, easing: mdlEaseOut, fill: 'forwards' });
    const rm = () => ring.remove();
    if (a) { a.onfinish = rm; a.oncancel = rm; } else setTimeout(rm, 800);
  }
  if (celebrate) finBurst(gr);
}

function finBurst(r) {
  if (!finConfetti || !r || !r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const unit = Math.max(0.6, Math.min(1.4, window.innerHeight / 900));
  const n = OPT.gfx ? 36 : 16;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    const w = (7 + Math.random() * 8) * unit, h = (4 + Math.random() * 5) * unit;
    el.style.left = cx + 'px';
    el.style.top = cy + 'px';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.background = FIN_CONFETTI_COLORS[i % FIN_CONFETTI_COLORS.length];
    if (i % 5 === 0) el.style.borderRadius = '50%';
    finConfetti.appendChild(el);
    const ang = (-90 + (Math.random() * 2 - 1) * 78) * Math.PI / 180;
    const v = (240 + Math.random() * 300) * unit;
    const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v;
    const fall = (260 + Math.random() * 260) * unit;
    const rot = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540);
    const a = mdlAnimate(finAnims, el, [
      { transform: 'translate(-50%, -50%) translate(0px, 0px) rotate(0deg)', opacity: 1, easing: 'cubic-bezier(.15, .75, .35, 1)' },
      { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) rotate(${rot * 0.4}deg)`, opacity: 1, offset: 0.38, easing: 'cubic-bezier(.45, 0, .85, .55)' },
      { transform: `translate(-50%, -50%) translate(${dx * 1.35}px, ${dy + fall}px) rotate(${rot}deg)`, opacity: 0 },
    ], { duration: 1500 + Math.random() * 900, delay: Math.random() * 90, fill: 'backwards' });
    const rm = () => el.remove();
    if (a) { a.onfinish = rm; a.oncancel = rm; } else setTimeout(rm, 2500);
  }
}

function finExit(next) {
  if (finClosing) return;
  if (!results.classList.contains('show') || hsView) { next(); return; }
  finClosing = true;
  clearResultTimers();
  mdlCancel(finAnims);
  results.classList.add('fin-out');
  const L = finAnims;
  let dur = 150;
  if (mdlReduced()) {
    mdlAnimate(L, results, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
  } else {
    dur = 380;
    const card = results.querySelector('.results-card');
    mdlAnimate(L, card, [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(30px) scale(.95)' },
    ], { duration: 320, easing: mdlEaseIn, fill: 'forwards' });
    mdlAnimate(L, finStage, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.08)' }],
      { duration: 340, easing: 'ease-in', fill: 'forwards' });
    mdlAnimate(L, results, [{ opacity: 1 }, { opacity: 0 }], { duration: 270, delay: 110, easing: 'ease-in', fill: 'forwards' });
  }
  finTimer = setTimeout(() => { finTimer = 0; next(); }, dur);
}

const POINT_LOGO_SRC = 'images/point.png';
const POINT_LOGO_HTML = '<img class="rl-pt-logo" src="' + POINT_LOGO_SRC + '" alt="" ' +
  'onerror="this.outerHTML=\'<span class=&quot;rl-pt-logo rl-pt-coin&quot;>P</span>\'">';

function showResults() {
  if (VS.on) { vsShowResults(); return; }
  let drop = null;
  if (treasureGot && window.Treasure && currentSong) {
    try { drop = Treasure.collect(currentSong); } catch (e) { drop = null; }
  }
  treasureGot = false; treasureNote = null;
  if (!drop) { showResultsNow(); return; }
  mode = 'idle';
  pauseBtn.classList.remove('show');
  releaseAllInputs();
  Treasure.play(drop, showResultsNow);
}

function showResultsNow() {
  exitHighScoreView();
  finReset();
  mode = 'idle';
  pauseBtn.classList.remove('show');
  setHudVisible(false);
  hideTransientHud();
  setComboHidden();
  document.body.dataset.tier = 0;
  releaseAllInputs();
  petals.clear();
  clearSongFx();
  beatPulse.style.opacity = 0;
  lastBeatOpacity = 0;

  const acc = calcAccuracy();
  const grade = gradeFor(acc, score);
  const fullCombo = stats.MISS === 0 && judgedCount > 0;
  const allPerfect = fullCombo && stats.BAD === 0 && stats.GREAT === 0 && stats.GOOD === 0;
  if (window.Leaderboard && !RUN_MODS.auto) { try { Leaderboard.onResults(currentSong, score, acc); } catch (e) {  } }

  let isRecord = false;
  if (currentSong && !RUN_MODS.auto) {
    const prev = loadBest(currentSong.id);
    isRecord = !prev || score > (prev.score || 0);
    if (isRecord) {
      const sr = (window.Shop && Shop.getRun) ? Shop.getRun() : null;
      saveBest(currentSong.id, {
        score, combo: maxCombo, acc, grade, fc: fullCombo,
        run: {
          score, combo: maxCombo, acc, grade, fc: fullCombo, ap: allPerfect,
          stats: { PERFECT: stats.PERFECT, GREAT: stats.GREAT, GOOD: stats.GOOD, BAD: stats.BAD, MISS: stats.MISS },
          bonus: sr ? sr.bonus : 0,
          mods: window.Mods ? Mods.list(RUN_MODS) : [],
          cards: sr && sr.cards ? sr.cards.map(cd => ({ id: cd.id, tier: cd.tier, center: !!cd.center })) : []
        }
      });
    }
  }

  clearResultTimers();
  if (finalSongEl) finalSongEl.textContent = currentSong ? currentSong.title : '';
  if (finArtistEl) finArtistEl.textContent = (currentSong && currentSong.artist) || '';
  setCoverImage(finalCoverEl, currentSong);
  if (finAccBarEl) finAccBarEl.style.width = (acc * 100).toFixed(2) + '%';
  if (finComboBarEl) finComboBarEl.style.width = (judgedCount > 0 ? Math.min(1, maxCombo / judgedCount) * 100 : 0).toFixed(2) + '%';
  if (finJudgeBarEl) {
    finJudgeBarEl.hidden = !(judgedCount > 0);
    Array.from(finJudgeBarEl.children).forEach((seg, i) => { seg.style.flexGrow = String(stats[FIN_JUDGE_KEYS[i]] || 0); });
  }

  finalScoreEl.textContent = '0';
  finalComboEl.textContent = '0';
  finalAccEl.textContent = '0.0%';
  for (const k in judgeNumEls) judgeNumEls[k].textContent = '0';

  finalGradeEl.getAnimations().forEach(a => a.cancel());
  finalGradeEl.textContent = grade;
  finalGradeEl.className = 'grade-stamp g-' + grade;
  finalGradeEl.style.opacity = 0;

  finalBannerEl.getAnimations().forEach(a => a.cancel());
  finalBannerEl.textContent = '';
  finalBannerEl.className = 'results-banner';
  finalBannerEl.style.opacity = 0;

  finalRecordEl.classList.remove('show');
  finalPointsEl.innerHTML = '';
  finalPointsEl.classList.remove('show');
  fillResultMods(window.Mods ? Mods.list(RUN_MODS) : []);

  results.classList.remove('show');
  void results.offsetWidth;
  if (window.Shop) Shop.fillStrips();
  fillResultCenter(null);
  results.classList.add('show');
  playFinishIn();

  afterMs(400, () => {
    animateNumber(finalScoreEl, score, 1000);
    animateNumber(finalComboEl, maxCombo, 900);
    animateNumber(finalAccEl, acc * 100, 900, v => v.toFixed(1) + '%');
    for (const k in judgeNumEls) animateNumber(judgeNumEls[k], stats[k], 700);
  });

  afterMs(1450, () => {
    finalGradeEl.style.opacity = 1;
    finalGradeEl.animate([
      { transform: 'scale(3) rotate(-24deg)', opacity: 0 },
      { transform: 'scale(0.9) rotate(-6deg)', opacity: 1, offset: 0.55 },
      { transform: 'scale(1.08) rotate(-9deg)', opacity: 1, offset: 0.78 },
      { transform: 'scale(1) rotate(-8deg)', opacity: 1 },
    ], { duration: 520, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'both' });
    playStampSound(grade);
    if (grade === 'S' || grade === 'SS') triggerScreenFlash();
    shakeScreen(2);
  });
  afterMs(1740, () => finStampImpact(grade, grade === 'S' || grade === 'SS' || fullCombo));

  if (allPerfect || fullCombo) {
    afterMs(1950, () => {
      finalBannerEl.innerHTML = allPerfect ? Icon.svg('star') + ' ALL PERFECT ' + Icon.svg('star') : 'FULL COMBO';
      finalBannerEl.className = 'results-banner ' + (allPerfect ? 'ap' : 'fc');
      finalBannerEl.style.opacity = 1;
      finalBannerEl.animate([
        { transform: 'scale(0.4)', opacity: 0 },
        { transform: 'scale(1.2)', opacity: 1, offset: 0.6 },
        { transform: 'scale(1)', opacity: 1 },
      ], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      playComboSound(480);
    });
  }

  if (isRecord) {
    afterMs(2250, () => {
      finalRecordEl.classList.add('show');
      playRecordSound();
    });
  }

  let dailyBonus = false;
  if (window.Daily && !RUN_MODS.auto) {
    try {
      dailyBonus = !!(currentSong && Daily.isFeatured(currentSong.id));
      Daily.onRun({ songId: currentSong && currentSong.id, grade, fullCombo, allPerfect, maxCombo, perfects: stats.PERFECT, score });
    } catch (e) {  }
  }
  if (RUN_MODS.auto) {
    // Autoplay: tidak ada point, tidak ada rekor, tidak ada progres daily
    finalPointsEl.innerHTML = '<div class="rl-pt-none"><b>AUTOPLAY</b><span>NO POINTS EARNED</span></div>';
    afterMs(1450, () => finalPointsEl.classList.add('show'));
  } else if (window.Points) {
    let earned = Points.earnFor(grade, fullCombo, allPerfect);
    // Bonus mod: mod yang membuat game lebih sulit menambah point, yang lebih mudah mengurangi (lihat Mods.PTS di features/mods).
    const modMult = window.Mods ? Mods.pointMult(RUN_MODS) : 1;
    if (modMult !== 1) earned = Math.round(earned * modMult);
    if (dailyBonus) earned = Math.round(earned * Daily.FEATURED_MULT);
    Points.add(earned);
    finalPointsEl.innerHTML =
      '<div class="rl-pt-line">' + POINT_LOGO_HTML + '<span class="rl-pt-amt">+' + earned.toLocaleString('en-US') + '</span></div>' +
      (modMult !== 1 ? '<div class="rl-pt-mods ' + (modMult > 1 ? 'up' : 'down') + '">MODS ' + Mods.fmtMult(modMult) + '</div>' : '') +
      (dailyBonus ? '<div class="rl-pt-daily">\u2605 DAILY +50%</div>' : '');
    afterMs(1450, () => finalPointsEl.classList.add('show'));
  }
}

btnPlayAgain.addEventListener('click', () => { if (currentSong) finExit(() => startPlayback()); });
btnBack.addEventListener('click', () => {
  if (exitBusy) return;
  if (hsView || !results.classList.contains('show')) { backToSongSelect(); return; }
  leaveToSongSelect('finish');
});
