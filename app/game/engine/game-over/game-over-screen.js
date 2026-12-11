/* ==========================================================================
   GAME OVER SCREEN
   --------------------------------------------------------------------------
   Layar Game Over: markup, animasi hati retak, pecahan, stempel dan tombol.
   ========================================================================== */

const gameOver = document.createElement('div');
gameOver.id = 'game-over';
// Hati pecah: dua belahan (dipotong zig-zag) + garis retak. Bentuk hati sama dengan Icon 'heart'.
const GO_HEART_D = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
const goHalfSvg = (side) => {
  const pts = side === 'l'
    ? '0,0 12,0 13.4,6 10.6,9.2 13.6,12.4 11.2,15.6 12.6,18.4 12,24 0,24'
    : '12,0 24,0 24,24 12,24 12.6,18.4 11.2,15.6 13.6,12.4 10.6,9.2 13.4,6';
  return '<svg class="go-half ' + side + '" viewBox="0 0 24 24" aria-hidden="true"><defs>' +
    '<clipPath id="go-clip-' + side + '"><polygon points="' + pts + '"/></clipPath>' +
    '<linearGradient id="go-hg-' + side + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a9c"/><stop offset=".55" stop-color="#ff3d6a"/><stop offset="1" stop-color="#b3122f"/></linearGradient>' +
    '</defs><path d="' + GO_HEART_D + '" fill="url(#go-hg-' + side + ')" clip-path="url(#go-clip-' + side + ')"/></svg>';
};
gameOver.innerHTML = `
  <div class="go-veil"></div>
  <div class="go-vig"></div>
  <div class="go-fx" aria-hidden="true">
    <div class="go-ring"></div>
    <div class="go-heart">
      ${goHalfSvg('l')}${goHalfSvg('r')}
      <svg class="go-crack" viewBox="0 0 24 24"><polyline points="12,4.6 13.4,6 10.6,9.2 13.6,12.4 11.2,15.6 12.6,18.4 12,21.2"/></svg>
    </div>
    <div class="go-shards"></div>
  </div>
  <div class="gameover-card">
    <div class="tape-top"></div>
    <div class="go-cover-wrap">
      <div class="gameover-cover" id="go-cover"></div>
      <div class="go-stamp">FAILED</div>
    </div>
    <div class="gameover-song" id="go-song"></div>
    <div class="go-mods" id="go-mods"></div>
    <div class="gameover-title"><div class="go-title-glow"></div><img src="images/game-over.gif" class="title-img" alt="GAME OVER"></div>
    <div class="gameover-stats">
      <div class="gameover-stat">
        <div class="results-label">Score</div>
        <div class="gameover-value" id="go-score">0</div>
      </div>
      <div class="gameover-stat">
        <div class="results-label">Most Combo</div>
        <div class="gameover-value combo-value" id="go-combo">0</div>
      </div>
    </div>
    <div class="go-progress" id="go-progress" hidden>
      <div class="go-prog-head"><span class="results-label">Song Progress</span><b id="go-prog-pct">0%</b></div>
      <div class="go-prog-bar"><i class="go-prog-fill" id="go-prog-fill"></i><u class="go-prog-mark" id="go-prog-mark"></u></div>
    </div>
    <div class="gameover-buttons">
      <button id="btn-go-play-again" class="gif-btn"><img src="images/play-again.gif" class="btn-gif" alt="Play Again"></button>
      <button id="btn-go-back" class="gif-btn"><img src="images/exit.gif" class="btn-gif" alt="Exit"></button>
    </div>
  </div>
`;
document.body.appendChild(gameOver);
const goScoreEl = document.getElementById('go-score');
const goComboEl = document.getElementById('go-combo');
const goSongEl = document.getElementById('go-song');
const goModsEl = document.getElementById('go-mods');
const goCoverEl = document.getElementById('go-cover');
const btnGoPlayAgain = document.getElementById('btn-go-play-again');
const btnGoBack = document.getElementById('btn-go-back');
const goCard = gameOver.querySelector('.gameover-card');
const goVeil = gameOver.querySelector('.go-veil');
const goVig = gameOver.querySelector('.go-vig');
const goHeart = gameOver.querySelector('.go-heart');
const goHalfL = gameOver.querySelector('.go-half.l');
const goHalfR = gameOver.querySelector('.go-half.r');
const goCrack = gameOver.querySelector('.go-crack');
const goRing = gameOver.querySelector('.go-ring');
const goShards = gameOver.querySelector('.go-shards');
const goCoverWrap = gameOver.querySelector('.go-cover-wrap');
const goStamp = gameOver.querySelector('.go-stamp');
const goTitle = gameOver.querySelector('.gameover-title');
const goTitleGlow = gameOver.querySelector('.go-title-glow');
const goStatEls = Array.from(gameOver.querySelectorAll('.gameover-stat'));
const goProgress = document.getElementById('go-progress');
const goProgFill = document.getElementById('go-prog-fill');
const goProgMark = document.getElementById('go-prog-mark');
const goProgPct = document.getElementById('go-prog-pct');
const goBtnEls = Array.from(gameOver.querySelectorAll('.gameover-buttons .gif-btn'));
const goAnims = [];

/* ------------------------------ GAME OVER ------------------------------
   Satu alur yang nyambung saat pemain gagal:
     1. layar meredup & memudar warna, tepi layar berdenyut merah (detak jantung), layar bergetar
     2. HATI muncul, berdetak sekali, lalu RETAK & pecah jadi dua + serpihan + gelombang
     3. kartu JATUH dari atas seperti kertas tergantung (membal, berayun, lalu diam)
     4. cover jatuh seperti polaroid, stempel FAILED menghantam, judul GAME OVER memantul
     5. statistik berurutan + angka menghitung, bar PROGRESS lagu mengisi sampai titik gagal
     6. tombol naik berurutan; Play Again berdenyut halus (tombol baru aktif setelah semuanya mendarat)
   Semua WAAPI (bisa dibatalkan bersih); reduced-motion -> crossfade sederhana. */
const GO_T = { heart: 100, crack: 720, card: 860 }; // ms

function goReset() {
  mdlCancel(goAnims);
  goShards.textContent = '';
  gameOver.classList.remove('go-ready');
}

function goShake(px, ms) {
  if (mdlReduced() || fxLight()) return;
  const s = px;
  mdlAnimate(goAnims, game, [
    { transform: 'translate3d(0, 0, 0)' },
    { transform: 'translate3d(' + (-s) + 'px, ' + (0.6 * s) + 'px, 0)', offset: 0.15 },
    { transform: 'translate3d(' + (0.9 * s) + 'px, ' + (-0.5 * s) + 'px, 0)', offset: 0.35 },
    { transform: 'translate3d(' + (-0.55 * s) + 'px, ' + (0.3 * s) + 'px, 0)', offset: 0.55 },
    { transform: 'translate3d(' + (0.25 * s) + 'px, ' + (-0.15 * s) + 'px, 0)', offset: 0.78 },
    { transform: 'translate3d(0, 0, 0)' },
  ], { duration: ms, easing: 'ease-out' });
}

// Serpihan hati: lontaran ke atas lalu jatuh (gravitasi), dihitung per-keyframe supaya mulus.
function goShardBurst() {
  goShards.textContent = '';
  const cols = ['#ff4d6d', '#ff8fb1', '#ffffff', '#c2185b', '#ffb3c7'];
  const n = COARSE ? 10 : 16;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    const sz = 6 + Math.random() * 9;
    el.style.width = el.style.height = sz.toFixed(1) + 'px';
    el.style.margin = (-sz / 2).toFixed(1) + 'px 0 0 ' + (-sz / 2).toFixed(1) + 'px';
    el.style.background = cols[i % cols.length];
    goShards.appendChild(el);
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
    const sp = 140 + Math.random() * 280;
    const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp;
    const g = 620 + Math.random() * 300;
    const T = 0.85 + Math.random() * 0.5;
    const spin = (Math.random() - 0.5) * 720;
    const kf = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, t = u * T;
      kf.push({
        transform: 'translate(' + (vx * t).toFixed(1) + 'px, ' + (vy * t + 0.5 * g * t * t).toFixed(1) + 'px) rotate(' + (spin * u).toFixed(0) + 'deg) scale(' + (1 - 0.45 * u).toFixed(2) + ')',
        opacity: u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1,
        offset: u,
      });
    }
    mdlAnimate(goAnims, el, kf, { duration: T * 1000, delay: GO_T.crack + Math.random() * 60, easing: 'linear', fill: 'forwards' });
  }
}

function playGameOverIn(prog) {
  const L = goAnims;
  mdlCancel(L);
  const live = () => gameOver.classList.contains('show');
  const k = prog && prog.k != null ? prog.k : null;
  const kPct = k == null ? '0%' : (k * 100).toFixed(1) + '%';
  const pct = k == null ? 0 : Math.round(k * 100);
  goProgress.hidden = k == null;
  if (k != null) {
    goProgFill.style.width = kPct;
    goProgMark.style.left = kPct;
    goProgPct.textContent = '0%';
  }

  if (mdlReduced()) {
    mdlAnimate(L, goVeil, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out', fill: 'backwards' });
    mdlAnimate(L, goCard, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 80, easing: 'ease-out', fill: 'backwards' });
    afterMs(120, () => {
      if (!live()) return;
      goScoreEl.textContent = Math.round(score).toLocaleString();
      goComboEl.textContent = Math.round(maxCombo).toLocaleString();
      if (k != null) goProgPct.textContent = pct + '%';
    });
    afterMs(340, () => { if (live()) gameOver.classList.add('go-ready'); });
    return;
  }

  const light = fxLight();
  const TH = GO_T.heart, TC = GO_T.crack, TD = GO_T.card;
  const out = mdlEaseOut;

  // 1) layar meredup + denyut merah + getar
  mdlAnimate(L, goVeil, [{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'backwards' });
  mdlAnimate(L, goVig, [
    { opacity: 0 },
    { opacity: 0.95, offset: 0.1 },
    { opacity: 0.4, offset: 0.26 },
    { opacity: 0.85, offset: 0.42 },
    { opacity: 0.36, offset: 0.68 },
    { opacity: 0.5 },
  ], { duration: 1600, easing: 'ease-out', fill: 'both' });
  goShake(Math.min(14, window.innerWidth * 0.011), 520);

  // 2) hati: muncul -> berdetak -> retak -> pecah
  mdlAnimate(L, goHeart, [
    { opacity: 0, transform: 'scale(.3) rotate(-10deg)' },
    { opacity: 1, transform: 'scale(1.16) rotate(2deg)', offset: 0.6 },
    { opacity: 1, transform: 'scale(1) rotate(0deg)' },
  ], { duration: 360, delay: TH, easing: out, fill: 'both' });
  mdlAnimate(L, goHeart, [
    { transform: 'scale(1)' },
    { transform: 'scale(1.15)', offset: 0.4 },
    { transform: 'scale(.97)', offset: 0.72 },
    { transform: 'scale(1)' },
  ], { duration: TC - (TH + 360), delay: TH + 360, easing: 'ease-in-out' });
  mdlAnimate(L, goCrack, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }],
    { duration: 320, delay: TC - 70, easing: 'ease-out', fill: 'forwards' });
  // belahan hati sudah lenyap sebelum kartu menghantam (TD + 552 ms), jadi tidak ada sisa yang melayang
  mdlAnimate(L, goHalfL, [
    { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
    { transform: 'translate(-9%, 3%) rotate(-9deg)', opacity: 1, offset: 0.24 },
    { transform: 'translate(-26%, 34%) rotate(-24deg)', opacity: 0.85, offset: 0.62 },
    { transform: 'translate(-38%, 70%) rotate(-38deg)', opacity: 0 },
  ], { duration: 640, delay: TC, easing: 'cubic-bezier(.45, 0, .85, .6)', fill: 'forwards' });
  mdlAnimate(L, goHalfR, [
    { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
    { transform: 'translate(9%, 5%) rotate(8deg)', opacity: 1, offset: 0.24 },
    { transform: 'translate(28%, 38%) rotate(26deg)', opacity: 0.85, offset: 0.62 },
    { transform: 'translate(40%, 76%) rotate(42deg)', opacity: 0 },
  ], { duration: 660, delay: TC, easing: 'cubic-bezier(.45, 0, .85, .6)', fill: 'forwards' });
  mdlAnimate(L, goRing, [
    { opacity: 0.95, transform: 'translate(-50%, -50%) scale(.25)' },
    { opacity: 0, transform: 'translate(-50%, -50%) scale(3.4)' },
  ], { duration: 780, delay: TC, easing: out, fill: 'forwards' });
  if (!light) goShardBurst();
  afterMs(TC, () => { if (live() && navigator.vibrate && OPT.vib) navigator.vibrate([40, 30, 90]); });

  // 3) kartu jatuh seperti kertas tergantung
  mdlAnimate(L, goCard, [
    { transform: 'translateY(-125vh) rotate(-9deg)', easing: 'cubic-bezier(.55, 0, .85, .4)' },
    { transform: 'translateY(0) rotate(3.6deg) scale(1.035, .955)', offset: 0.46, easing: 'cubic-bezier(.2, .7, .3, 1)' },
    { transform: 'translateY(-2.5%) rotate(-2.1deg) scale(.992, 1.012)', offset: 0.66, easing: 'ease-in-out' },
    { transform: 'translateY(0) rotate(.9deg) scale(1, 1)', offset: 0.83, easing: 'ease-out' },
    { transform: 'translateY(0) rotate(0deg) scale(1)' },
  ], { duration: 1200, delay: TD, fill: 'backwards' });
  afterMs(TD + 552, () => { if (!live()) return; goShake(Math.min(9, window.innerWidth * 0.007), 380); buzz(22); });

  // 4) cover jatuh, stempel menghantam, judul memantul
  mdlAnimate(L, goCoverWrap, [
    { opacity: 0, transform: 'translateY(-36px) rotate(-16deg) scale(1.22)' },
    { opacity: 1, transform: 'translateY(0) rotate(0deg) scale(1)' },
  ], { duration: 720, delay: TD + 380, easing: 'cubic-bezier(.2, 1.25, .4, 1)', fill: 'backwards' });
  mdlAnimate(L, goStamp, [
    { opacity: 0, transform: 'rotate(-26deg) scale(3.2)' },
    { opacity: 1, transform: 'rotate(-8deg) scale(.88)', offset: 0.6 },
    { opacity: 1, transform: 'rotate(-11deg) scale(1)' },
  ], { duration: 540, delay: TD + 820, easing: out, fill: 'backwards' });
  afterMs(TD + 820 + 320, () => { if (live()) buzz(12); });
  mdlAnimate(L, goTitle, [
    { opacity: 0, transform: 'translateY(-40px) scale(1.7) rotate(-6deg)' },
    { opacity: 1, transform: 'translateY(6px) scale(.94) rotate(1.5deg)', offset: 0.55 },
    { opacity: 1, transform: 'translateY(-2px) scale(1.03) rotate(-.6deg)', offset: 0.78 },
    { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)' },
  ], { duration: 780, delay: TD + 460, easing: out, fill: 'backwards' });
  mdlAnimate(L, goTitleGlow, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: TD + 560, easing: 'ease-out', fill: 'backwards' });
  mdlAnimate(L, goTitleGlow, [{ opacity: 1 }, { opacity: 0.55 }],
    { duration: 1400, delay: TD + 1300, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', fill: 'backwards' });

  // 5) statistik + progress
  goStatEls.forEach((el, i) => mdlAnimate(L, el, [
    { opacity: 0, transform: 'translateY(18px) scale(.92)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 540, delay: TD + 650 + i * 100, easing: out, fill: 'backwards' }));
  afterMs(TD + 720, () => {
    if (!live()) return;
    animateNumber(goScoreEl, score, 1100);
    animateNumber(goComboEl, maxCombo, 950);
  });
  if (k != null) {
    const fillEase = 'cubic-bezier(.33, 1, .68, 1)';
    mdlAnimate(L, goProgress, [
      { opacity: 0, transform: 'translateY(14px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 480, delay: TD + 820, easing: out, fill: 'backwards' });
    mdlAnimate(L, goProgFill, [{ width: '0%' }, { width: kPct }], { duration: 1000, delay: TD + 950, easing: fillEase, fill: 'backwards' });
    mdlAnimate(L, goProgMark, [{ left: '0%' }, { left: kPct }], { duration: 1000, delay: TD + 950, easing: fillEase, fill: 'backwards' });
    mdlAnimate(L, goProgMark, [
      { transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.45 }, { transform: 'scale(1)' },
    ], { duration: 380, delay: TD + 1930, easing: out });
    afterMs(TD + 950, () => { if (live()) animateNumber(goProgPct, pct, 1000, (v) => Math.round(v) + '%'); });
  }

  // 6) tombol
  goBtnEls.forEach((el, i) => mdlAnimate(L, el, [
    { opacity: 0, transform: 'translateY(36px) scale(.86)' },
    { opacity: 1, transform: 'translateY(-5px) scale(1.04)', offset: 0.65 },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 640, delay: TD + 1050 + i * 100, easing: out, fill: 'backwards' }));
  const paImg = btnGoPlayAgain.querySelector('img');
  if (paImg) mdlAnimate(L, paImg, [
    { filter: 'drop-shadow(0 0 0 rgba(255, 102, 163, 0))' },
    { filter: 'drop-shadow(0 0 12px rgba(255, 102, 163, .95))' },
  ], { duration: 1000, delay: TD + 1900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', fill: 'backwards' });
  afterMs(TD + 1500, () => { if (live()) gameOver.classList.add('go-ready'); });
}

function showGameOverScreen(prog) {
  pauseBtn.classList.remove('show');
  setHudVisible(false);
  hideTransientHud();
  setComboHidden();
  document.body.dataset.tier = 0;
  petals.clear();
  clearSongFx();
  beatPulse.style.opacity = 0;
  lastBeatOpacity = 0;

  goReset();
  if (goSongEl) goSongEl.textContent = songLabel();
  if (goModsEl) goModsEl.innerHTML = window.Mods ? Mods.chipsHtml(RUN_MODS, false) : '';
  setCoverImage(goCoverEl, currentSong);

  goScoreEl.textContent = '0';
  goComboEl.textContent = '0';

  gameOver.classList.remove('show');
  void gameOver.offsetWidth;
  if (window.Shop) Shop.fillStrips();
  gameOver.classList.add('show');

  clearResultTimers();
  playGameOverIn(prog);
}

function hideGameOverScreen() {
  goReset();
  gameOver.classList.remove('show');
}

function triggerGameOver() {
  // seberapa jauh lagu sempat dimainkan sebelum gagal (dibaca sebelum musik dihentikan)
  let k = null;
  try {
    const total = songLengthMs();
    if (total > 0) k = Math.max(0, Math.min(1, getSongTime() / total));
  } catch (e) {  }
  mode = 'gameover';
  music.pause();
  releaseAllInputs();
  playGameOverSound();
  showGameOverScreen({ k });
}

btnGoPlayAgain.addEventListener('click', () => { if (currentSong) startPlayback(); });
btnGoBack.addEventListener('click', () => { if (exitBusy) return; leaveToSongSelect('gameover'); });
