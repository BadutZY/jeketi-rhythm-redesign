/* ==========================================================================
   PAUSE MENU
   --------------------------------------------------------------------------
   Tombol pause, overlay pause (info lagu + progres), pause / resume dan
   hitung mundur sebelum lanjut bermain.
   ========================================================================== */

const pauseBtn = document.createElement('button');
pauseBtn.id = 'pause-btn';
pauseBtn.innerHTML = Icon.svg('pause');
pauseBtn.setAttribute('aria-label', 'Pause');
document.body.appendChild(pauseBtn);

const pauseOverlay = document.createElement('div');
pauseOverlay.id = 'pause-overlay';
pauseOverlay.setAttribute('role', 'dialog');
pauseOverlay.setAttribute('aria-modal', 'true');
pauseOverlay.setAttribute('aria-labelledby', 'ps-label');
pauseOverlay.innerHTML = `
  <div class="ps-backdrop"></div>
  <div class="ps-card">
    <div class="ps-tape" aria-hidden="true"></div>
    <div class="ps-head">
      <div class="ps-cover" id="ps-cover"></div>
      <div class="ps-meta">
        <div class="ps-kicker">${Icon.svg('pause')}<span id="ps-label">PAUSED</span></div>
        <div class="ps-song" id="ps-song"></div>
        <div class="ps-artist" id="ps-artist"></div>
      </div>
    </div>
    <div class="ps-progress">
      <span class="ps-time" id="ps-now">0:00</span>
      <div class="ps-track"><i class="ps-fill" id="ps-fill"></i><b class="ps-knob" id="ps-knob"></b></div>
      <span class="ps-time ps-time-r" id="ps-total">0:00</span>
    </div>
    <div class="ps-stats">
      <div class="ps-stat"><span class="ps-stat-l">Score</span><span class="ps-stat-v" id="ps-score">0</span></div>
      <div class="ps-stat"><span class="ps-stat-l">Combo</span><span class="ps-stat-v ps-c-combo" id="ps-combo">0</span></div>
      <div class="ps-stat"><span class="ps-stat-l">Accuracy</span><span class="ps-stat-v ps-c-acc" id="ps-acc">–</span></div>
    </div>
    <div class="ps-actions">
      <button type="button" id="btn-resume" class="ps-btn ps-resume">${Icon.svg('play')}<span>RESUME</span></button>
      <div class="ps-row">
        <button type="button" id="btn-restart" class="ps-btn ps-restart">${Icon.svg('refresh')}<span>RESTART</span></button>
        <button type="button" id="btn-quit" class="ps-btn ps-exit">${Icon.svg('arrow', 'ic-flip')}<span>EXIT</span></button>
      </div>
    </div>
    <div class="ps-hint">Press Esc to resume</div>
  </div>
`;
document.body.appendChild(pauseOverlay);
const btnResume = document.getElementById('btn-resume');
const btnQuit = document.getElementById('btn-quit');
const btnRestart = document.getElementById('btn-restart');
const psCard = pauseOverlay.querySelector('.ps-card');
const psBackdrop = pauseOverlay.querySelector('.ps-backdrop');
const psCoverEl = document.getElementById('ps-cover');
const psSongEl = document.getElementById('ps-song');
const psArtistEl = document.getElementById('ps-artist');
const psNowEl = document.getElementById('ps-now');
const psTotalEl = document.getElementById('ps-total');
const psFillEl = document.getElementById('ps-fill');
const psKnobEl = document.getElementById('ps-knob');
const psScoreEl = document.getElementById('ps-score');
const psComboEl = document.getElementById('ps-combo');
const psAccEl = document.getElementById('ps-acc');
const psAnims = [];
let psClosing = false, psTimer = 0, psFromRect = null;

/* ------------------------------ PAUSE MENU ------------------------------
   Kartu pause "tumbuh" dari tombol pause, lalu saat RESUME mengecil kembali ke
   tombol itu sebelum hitung mundur 3-2-1 dimulai. RESTART / EXIT: kartu turun
   & memudar dulu, baru aksinya dijalankan. */
function fmtClock(ms) {
  const t = Math.max(0, Math.floor((ms || 0) / 1000));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
}

function songLengthMs() {
  let d = 0;
  try { if (useAudio && isFinite(music.duration) && music.duration > 0) d = music.duration * 1000; } catch (e) {  }
  if (!d && queue.length) {
    const last = queue[queue.length - 1];
    d = last.time + (last.dur > 0 ? last.dur : 0) + 1500;
  }
  return d;
}

function fillPauseInfo() {
  setCoverImage(psCoverEl, currentSong);
  psSongEl.textContent = currentSong ? currentSong.title : '';
  psArtistEl.textContent = (currentSong && currentSong.artist) || '';
  const total = songLengthMs();
  const now = Math.max(0, total > 0 ? Math.min(total, frozenTime || 0) : (frozenTime || 0));
  const k = total > 0 ? Math.min(1, now / total) : 0;
  psNowEl.textContent = fmtClock(now / PLAY_RATE);
  psTotalEl.textContent = total > 0 ? fmtClock(total / PLAY_RATE) : '--:--';
  pauseOverlay.dataset.k = k.toFixed(4);
  psFillEl.style.width = (k * 100).toFixed(2) + '%';
  psKnobEl.style.left = (k * 100).toFixed(2) + '%';
  if (VS.on) {
    // dua pemain: dua angka bertumpuk, warna sesuai pemain
    const pair = (f) => { const v = []; vsEach((p) => v.push('<i class="vs-pv p' + (p + 1) + '">' + f() + '</i>')); return v.join(''); };
    psScoreEl.innerHTML = pair(() => NUM_FMT.format(Math.round(score)));
    psComboEl.innerHTML = pair(() => NUM_FMT.format(combo));
    psAccEl.innerHTML = pair(() => (judgedCount > 0 ? (calcAccuracy() * 100).toFixed(1) + '%' : '–'));
    return;
  }
  psScoreEl.textContent = NUM_FMT.format(Math.round(score));
  psComboEl.textContent = NUM_FMT.format(combo);
  psAccEl.textContent = judgedCount > 0 ? (calcAccuracy() * 100).toFixed(1) + '%' : '–';
}

function openPauseOverlay(fromRect) {
  clearTimeout(psTimer); psTimer = 0;
  mdlCancel(psAnims);
  psClosing = false;
  pauseOverlay.classList.remove('ps-out');
  fillPauseInfo();
  pauseOverlay.classList.add('show');
  const L = psAnims;
  if (mdlReduced()) {
    mdlAnimate(L, pauseOverlay, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
  } else {
    mdlAnimate(L, psBackdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    const fly = fromRect && mdlFlyKeyframes(psCard, fromRect);
    if (fly) {
      fly[0].opacity = 0; fly[1].opacity = 1;
      mdlAnimate(L, psCard, fly, { duration: 540, easing: mdlEaseOut, fill: 'backwards' });
    } else {
      mdlAnimate(L, psCard, [
        { opacity: 0, transform: 'translateY(28px) scale(.94)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 480, easing: mdlEaseOut, fill: 'backwards' });
    }
    const parts = Array.from(psCard.querySelectorAll('.ps-head, .ps-progress, .ps-stat, .ps-resume, .ps-row > .ps-btn, .ps-hint'));
    mdlStagger(L, parts, 150, 40);
    const k = Number(pauseOverlay.dataset.k) || 0;
    mdlAnimate(L, psFillEl, [{ width: '0%' }, { width: (k * 100) + '%' }],
      { duration: 760, delay: 220, easing: mdlEaseOut, fill: 'backwards' });
    mdlAnimate(L, psKnobEl, [{ left: '0%', opacity: 0 }, { left: (k * 100) + '%', opacity: 1 }],
      { duration: 760, delay: 220, easing: mdlEaseOut, fill: 'backwards' });
  }
  if (!matchMedia('(pointer: coarse)').matches) {
    setTimeout(() => { if (pauseOverlay.classList.contains('show') && !psClosing) btnResume.focus({ preventScroll: true }); }, 60);
  }
}

function closePauseOverlay(kind, done) {
  if (psClosing) return;
  psClosing = true;
  mdlCancel(psAnims);
  pauseOverlay.classList.add('ps-out');
  if (pauseOverlay.contains(document.activeElement)) { try { document.activeElement.blur(); } catch (e) {  } }
  const L = psAnims;
  let dur;
  if (mdlReduced()) {
    dur = 130;
    mdlAnimate(L, pauseOverlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  } else {
    const keys = kind === 'resume' && psFromRect && mdlFlyKeyframes(psCard, psFromRect);
    if (keys) {
      dur = 360;
      mdlAnimate(L, psCard, [
        { transform: keys[1].transform, opacity: 1 },
        { transform: keys[0].transform, opacity: 0 },
      ], { duration: 340, easing: 'cubic-bezier(.55, 0, .3, 1)', fill: 'forwards' });
    } else {
      dur = 300;
      mdlAnimate(L, psCard, [
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(24px) scale(.95)' },
      ], { duration: 280, easing: mdlEaseIn, fill: 'forwards' });
    }
    mdlAnimate(L, psBackdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: dur - 40, delay: 40, easing: 'ease-in', fill: 'forwards' });
  }
  psTimer = setTimeout(() => {
    psTimer = 0;
    hidePauseOverlay();
    if (done) done();
  }, dur);
}

function hidePauseOverlay() {
  clearTimeout(psTimer); psTimer = 0;
  mdlCancel(psAnims);
  psClosing = false;
  pauseOverlay.classList.remove('show', 'ps-out');
}

function pauseGame() {
  if (mode !== 'playing' && mode !== 'countdown') return;
  if (mode === 'playing') {
    vsEach(flushHitFx);
    frozenTime = getSongTime();
    pauseStartWall = performance.now();
  }
  mode = 'paused';
  if (window.Shop) Shop.setCheerPaused(true);
  music.pause();
  countdownEl.classList.remove('show');
  let from = null;
  if (pauseBtn.classList.contains('show')) {
    const r = pauseBtn.getBoundingClientRect();
    if (mdlRectOk(r)) from = r;
  }
  psFromRect = from;
  pauseBtn.classList.remove('show');
  openPauseOverlay(from);
}

function resumeGame() {
  if (mode !== 'paused' || psClosing) return;
  closePauseOverlay('resume', beginResumeCountdown);
}

function beginResumeCountdown() {
  if (mode !== 'paused') return;
  if (document.hidden) { openPauseOverlay(null); return; }
  mode = 'countdown';
  refreshGfx();
  if (window.Shop) Shop.setCheerPaused(false);
  countdownEnd = performance.now() + COUNTDOWN_STEP * 3;
  lastCountdownNum = 0;
  pauseBtn.classList.add('show');
  if (!mdlReduced() && pauseBtn.animate) {
    try {
      pauseBtn.animate([
        { transform: 'scale(.4)', opacity: 0 },
        { transform: 'scale(1.08)', opacity: 1, offset: 0.7 },
        { transform: 'scale(1)', opacity: 1 },
      ], { duration: 380, easing: 'ease-out' });
    } catch (e) {  }
  }
  countdownEl.classList.add('show');
  startUpdateLoop();
}

function tickCountdown() {
  const rem = countdownEnd - performance.now();
  if (rem <= 0) { endCountdown(); return; }
  const n = Math.ceil(rem / COUNTDOWN_STEP);
  if (n !== lastCountdownNum) {
    lastCountdownNum = n;
    showCountdown(n, COUNTDOWN_STEP);
    playCountdownBeep(n);
  }
}

function resyncNotes(now) {
  active = [];
  spawnIdx = 0;
  while (spawnIdx < queue.length && queue[spawnIdx].time - APPROACH_TIME - SPAWN_LEAD <= now) {
    const n = queue[spawnIdx++];
    if (n.judged) continue;
    if (!n.holding && now - n.time > MAX_WINDOW) continue;
    n.el = acquireNoteEl(n);
    active.push(n);
  }
  laneHead = [0, 0, 0, 0];
}

function endCountdown() {
  mode = 'resuming';
  countdownEl.classList.remove('show');
  let done = false, played = false, seekTimer = 0, hardTimer = 0;

  const go = () => {
    if (done || mode !== 'resuming') return;
    done = true;
    clearTimeout(seekTimer); clearTimeout(hardTimer);
    music.removeEventListener('seeked', onSeeked);
    if (!useAudio) wallOffset += performance.now() - pauseStartWall;
    mode = 'playing';
    lastFrameT = 0;
    lastPlayNow = null;
    resetClock();
    if (useAudio && Math.abs(smoothT - frozenTime) > 300) {
      smoothT = frozenTime;
      anchorAudio = frozenTime;
      anchorPerf = smoothPerf = performance.now();
    }
    const tNow = getSongTime();
    vsEach(() => {
      resyncNotes(tNow);
      for (let i = 0; i < active.length; i++) {
        const n = active[i];
        if (n.holding && !n.judged && !RUN_MODS.auto && !pressedLanes.has(n.lane)) breakHold(n);
      }
    });
  };

  const startPlay = () => {
    if (played || done) return;
    played = true;
    clearTimeout(seekTimer);
    applyPlayRate();
    const p = music.play();
    if (p && p.then) p.then(go, go);
    else go();
  };
  function onSeeked() { music.removeEventListener('seeked', onSeeked); startPlay(); }

  hardTimer = setTimeout(go, 4000);

  if (useAudio) {
    try {
      if (Math.abs(music.currentTime * 1000 - frozenTime) > 150) {
        music.addEventListener('seeked', onSeeked);
        seekTimer = setTimeout(startPlay, 1200);
        music.currentTime = frozenTime / 1000;
        return;
      }
    } catch (e) {  }
  }
  startPlay();
}

btnResume.addEventListener('click', () => { resumeGame(); });
btnQuit.addEventListener('click', () => {
  if (mode !== 'paused' || psClosing || exitBusy) return;
  leaveToSongSelect('pause');
});
btnRestart.addEventListener('click', () => {
  if (!currentSong || mode !== 'paused' || psClosing) return;
  closePauseOverlay('restart', () => {
    if (window.Shop) Shop.setCheerPaused(false);
    startPlayback();
  });
});
(function easyPause() {
  // Area sentuh tombol pause diperluas lewat #pause-btn::after (app/styles/pause/pause-menu.css)
  try { if (getComputedStyle(pauseBtn).position === 'static') pauseBtn.style.position = 'fixed'; } catch (e) {  }
  pauseBtn.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    if (mode !== 'playing' && mode !== 'countdown') return;
    e.stopPropagation();
    pauseGame();
    try { ensureAudio(); UI_SND.pause(); } catch (err) {  }
  });
})();
pauseBtn.addEventListener('click', () => { pauseGame(); });