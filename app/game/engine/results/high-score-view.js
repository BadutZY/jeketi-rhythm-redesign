/* ==========================================================================
   HIGH SCORE VIEW
   --------------------------------------------------------------------------
   Tampilan rekor terbaik lagu (memakai kartu layar hasil).
   ========================================================================== */

/* ------------------------------ HIGH SCORE ------------------------------- */
let hsView = false, hsClosing = false, hsSavedTitle = '', hsTimer = 0;
const hsAnims = [];
const hsCard = results.querySelector('.results-card');
const hsPanel = results.querySelector('.hs-panel');
const hsBackdrop = results.querySelector('.hs-backdrop');
const hsCloseBtn = results.querySelector('.hs-close');
const hsDoneBtn = results.querySelector('.hs-done');

function hsPieces() {
  const q = (s) => Array.from(hsCard.querySelectorAll(s));
  return {
    right: [].concat(q('.results-right .results-title'), q('.results-banner'), q('.results-stat'), q('.judge-counts'), q('.hs-actions')),
    left: [].concat(q('.results-left .results-song'), q('.results-left .rl-grade-row')),
  };
}

function hsPlayIn(fromRect) {
  const L = hsAnims;
  if (mdlReduced()) {
    mdlAnimate(L, results, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    return;
  }
  const p = hsPieces();
  mdlAnimate(L, hsBackdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  mdlAnimate(L, hsPanel, [
    { opacity: 0, transform: 'translateY(28px) scale(.9)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 540, easing: mdlEaseOut, fill: 'backwards' });
  const keys = fromRect && mdlFlyKeyframes(finalCoverEl, fromRect);
  if (keys) {
    mdlAnimate(L, finalCoverEl, keys, { duration: 640, easing: mdlEaseFly, fill: 'backwards' });
  } else {
    mdlAnimate(L, finalCoverEl, [{ opacity: 0, transform: 'scale(.7) rotate(-2deg)' }, { opacity: 1, transform: 'scale(1) rotate(-2deg)' }], { duration: 520, easing: mdlEaseOut, fill: 'backwards' });
  }
  mdlStagger(L, p.right, 200, 55);
  mdlStagger(L, p.left, 260, 60);
  mdlAnimate(L, hsCloseBtn, [
    { opacity: 0, transform: 'scale(.4) rotate(-90deg)' },
    { opacity: 1, transform: 'scale(1) rotate(0deg)' },
  ], { duration: 460, delay: 340, easing: mdlEaseOut, fill: 'backwards' });
  mdlAnimate(L, finalGradeEl, [
    { transform: 'scale(2.6) rotate(-28deg)', opacity: 0 },
    { transform: 'scale(.92) rotate(-6deg)', opacity: 1, offset: 0.6 },
    { transform: 'scale(1.06) rotate(-9deg)', opacity: 1, offset: 0.82 },
    { transform: 'scale(1) rotate(-8deg)', opacity: 1 },
  ], { duration: 560, delay: 560, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'backwards' });
  if (finalBannerEl.textContent.trim()) {
    mdlAnimate(L, finalBannerEl, [
      { transform: 'scale(.4)', opacity: 0 },
      { transform: 'scale(1.18)', opacity: 1, offset: 0.6 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: 480, delay: 760, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' });
  }
}

function openHighScoreView(song) {
  const best = song && loadBest(song.id);
  if (!best || !(best.score > 0)) return false;
  if (hsView && !hsClosing) return true;
  const r = best.run || { score: best.score, combo: best.combo, acc: best.acc, grade: best.grade, fc: best.fc, ap: false, stats: null, cards: [], bonus: 0 };
  clearTimeout(hsTimer);
  mdlCancel(hsAnims);
  hsView = true; hsClosing = false;
  clearResultTimers();
  results.classList.remove('hs-out');
  results.classList.add('hs-view');
  const titleEl = results.querySelector('.results-title');
  if (titleEl) {
    if (!hsSavedTitle) hsSavedTitle = titleEl.innerHTML;
    titleEl.innerHTML = '<span class="hs-title">' + Icon.svg('trophy') + '<span>HIGH SCORE</span></span>';
  }
  finalSongEl.textContent = song.title || '';
  setCoverImage(finalCoverEl, song);
  [finalScoreEl, finalComboEl, finalAccEl].concat(Object.keys(judgeNumEls).map(k => judgeNumEls[k])).forEach(el => { el._numTok = (el._numTok || 0) + 1; });
  finalScoreEl.textContent = '0';
  finalComboEl.textContent = '0';
  finalAccEl.textContent = '0.0%';
  for (const k in judgeNumEls) judgeNumEls[k].textContent = r.stats ? '0' : '–';
  finalGradeEl.getAnimations().forEach(a => a.cancel());
  const g = r.grade || 'C';
  finalGradeEl.textContent = g;
  finalGradeEl.className = 'grade-stamp g-' + g;
  finalGradeEl.style.opacity = 1;
  finalGradeEl.style.transform = 'rotate(-8deg)';
  finalBannerEl.getAnimations().forEach(a => a.cancel());
  finalBannerEl.innerHTML = r.ap ? Icon.svg('star') + ' ALL PERFECT ' + Icon.svg('star') : (r.fc ? 'FULL COMBO' : '');
  finalBannerEl.className = 'results-banner' + (r.ap ? ' ap' : r.fc ? ' fc' : '');
  finalBannerEl.style.opacity = 1;
  finalRecordEl.classList.remove('show');
  finalPointsEl.innerHTML = '';
  finalPointsEl.classList.remove('show');
  fillResultCenter({ cards: r.cards || [] });
  fillResultMods(r.mods);

  const cpOpen = cpState === 'open';
  const fromRect = cpOpen ? cpCover.getBoundingClientRect() : null;
  if (cpOpen) { confirmEl.classList.add('behind'); confirmEl.inert = true; }
  results.classList.add('show');
  hsPlayIn(fromRect);

  afterMs(420, () => {
    animateNumber(finalScoreEl, Math.round(r.score || 0), 900);
    animateNumber(finalComboEl, Math.round(r.combo || 0), 800);
    animateNumber(finalAccEl, (r.acc || 0) * 100, 800, v => v.toFixed(1) + '%');
    if (r.stats) for (const k in judgeNumEls) animateNumber(judgeNumEls[k], r.stats[k] || 0, 650);
  });
  afterMs(560, () => { try { playStampSound(g); } catch (e) {  } });
  setTimeout(() => { if (hsView && !hsClosing) hsDoneBtn.focus({ preventScroll: true }); }, 90);
  return true;
}

// Bersihkan langsung (tanpa animasi). Dipakai saat layar hasil asli dibuka.
function exitHighScoreView() {
  if (!hsView && !results.classList.contains('hs-view')) return;
  clearTimeout(hsTimer);
  mdlCancel(hsAnims);
  hsView = false; hsClosing = false;
  results.classList.remove('hs-view', 'hs-out');
  const titleEl = results.querySelector('.results-title');
  if (titleEl && hsSavedTitle) titleEl.innerHTML = hsSavedTitle;
  finalGradeEl.style.transform = '';
  confirmEl.classList.remove('behind');
  confirmEl.inert = false;
}

function closeHighScoreView() {
  if (!hsView || hsClosing) return;
  hsClosing = true;
  clearResultTimers();
  mdlCancel(hsAnims);
  results.classList.add('hs-out');
  const L = hsAnims;
  const cpOpen = cpState === 'open';
  const toRect = cpOpen ? cpCover.getBoundingClientRect() : null;
  confirmEl.classList.remove('behind');
  confirmEl.inert = false;
  let dur = 380;
  if (mdlReduced()) {
    dur = 130;
    mdlAnimate(L, results, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  } else {
    const p = hsPieces();
    mdlAnimate(L, hsBackdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: 40, easing: 'ease-in', fill: 'forwards' });
    mdlAnimate(L, hsPanel, [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(20px) scale(.94)' },
    ], { duration: 300, easing: mdlEaseIn, fill: 'forwards' });
    p.right.concat(p.left, [hsCloseBtn, finalGradeEl]).forEach(el => mdlAnimate(L, el, [
      { opacity: 1 }, { opacity: 0 },
    ], { duration: 170, easing: 'ease-in', fill: 'forwards' }));
    const keys = toRect && mdlFlyKeyframes(finalCoverEl, toRect);
    if (keys) {
      const rev = keys.slice().reverse();
      rev[0].opacity = 1; rev[1].opacity = 0;
      rev.splice(1, 0, { transform: rev[1].transform, opacity: 1, offset: 0.85 });
      mdlAnimate(L, finalCoverEl, rev, { duration: 380, easing: mdlEaseFly, fill: 'forwards' });
    } else {
      mdlAnimate(L, finalCoverEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    }
  }
  hsTimer = setTimeout(() => {
    mdlCancel(hsAnims);
    results.classList.remove('show');
    exitHighScoreView();
    if (cpState === 'open') cpYes.focus({ preventScroll: true });
  }, dur + 40);
}
hsCloseBtn.addEventListener('click', closeHighScoreView);
hsDoneBtn.addEventListener('click', closeHighScoreView);
results.addEventListener('click', (e) => {
  if (hsView && (e.target === results || e.target === hsBackdrop)) closeHighScoreView();
});
