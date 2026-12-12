/* ==========================================================================
   PLAYBACK
   --------------------------------------------------------------------------
   Hitung mundur awal, penanda treasure dan startPlayback().
   ========================================================================== */

const START_COUNTDOWN_STEP = 1000;

// Satu pintu untuk angka hitung mundur (awal lagu dan setelah pause).
// 1 pemain: satu angka di tengah layar. 2 pemain: satu angka biasa (tanpa lingkaran / label) di tengah lintasan tiap pemain.
function showCountdown(n, stepMs) {
  let targets = [countdownEl];
  if (VS.on) {
    countdownEl.innerHTML = [1, 2].map((p) => '<div class="cd-side cd-p' + p + '"><b>' + n + '</b></div>').join('');
    targets = Array.from(countdownEl.querySelectorAll('b'));
  } else {
    countdownEl.textContent = n;
  }
  targets.forEach((el) => el.animate([
    { transform: 'scale(1.7)', opacity: 0 },
    { transform: 'scale(1)', opacity: 1, offset: 0.25 },
    { transform: 'scale(0.9)', opacity: 0.85 },
  ], { duration: stepMs - 40, easing: 'ease-out' }));
}
function runStartCountdown(token, done) {
  let n = 3;
  const step = () => {
    if (token !== playToken || mode !== 'starting') return;
    if (n <= 0) { countdownEl.classList.remove('show'); done(); return; }
    if (n === 3) { prewarmHud(); setTimeout(() => { if (token === playToken && mode === 'starting') warmAudio(); }, 350); }
    if (n === 2) autoPickQuality();
    if (n === 1) warmFx();
    countdownEl.classList.add('show');
    showCountdown(n, START_COUNTDOWN_STEP);
    try { playCountdownBeep(n); } catch (e) {  }
    n--;
    setTimeout(step, START_COUNTDOWN_STEP);
  };
  step();
}

let treasureNote = null, treasureGot = false;
function setupTreasure() {
  treasureNote = null; treasureGot = false;
  if (!window.Treasure || !Treasure.roll(currentSong)) return;
  const taps = queue.filter(n => !(n.dur > 0));
  const lo = Math.floor(taps.length * 0.15), hi = Math.floor(taps.length * 0.85);
  if (hi <= lo) return;
  treasureNote = taps[lo + Math.floor(Math.random() * (hi - lo))];
  treasureNote.treasure = true;
}

function startPlayback() {
  hideResults();
  vsHideResults();
  hideGameOverScreen();
  hidePauseOverlay();
  hideTransientHud();
  stopPreview();
  applySongVolume(currentSong);
  releaseAllInputs();

  RUN_MODS = window.Mods ? Mods.snapshot() : {};
  PLAY_RATE = window.Mods ? Mods.rate(RUN_MODS) : 1;
  applyPlayRate();
  applyHitWindows();
  buildLaneMap();
  if (window.Mods) Mods.hud(RUN_MODS);
  missLimit = modMissLimit(Math.min(20, Math.max(10, Math.ceil(currentChart.length * 0.05))));
  if (VS.on) VS.failed = [false, false];
  document.querySelectorAll('.vs-fail').forEach((el) => el.classList.remove('show'));
  // tiap pemain: state sendiri, bonus lineup + center sendiri, antrean note sendiri
  vsEach((p) => {
    resetRunState();
    scoreMult = 1;
    if (window.Shop) { const run = Shop.beginRun(currentSong, VS.on ? p : undefined); scoreMult = run.mult; if (VS.on) VS.runs[p] = run; }
    updateLife();
    buildQueue(currentChart);
    { const total = perfectRunTotal(); scoreNorm = total > 0 ? BASE_MAX_SCORE / total : 1; }
    setComboHidden();
    scoreEl.textContent = 'Score: 0';
    if (VS.on) { scoreEl.dataset.tier = 0; vsPaintMeter(comboEl, 0); }
  });
  if (RUN_MODS.auto || VS.on) { treasureNote = null; treasureGot = false; } else setupTreasure();
  document.body.dataset.tier = 0;
  petals.clear();
  petals.setTier(0);
  petals.setFruit(currentSong && currentSong.petalFruit);
  petals.setChoco(currentSong && currentSong.petalChoco);
  petals.setNotes(currentSong && currentSong.petalNotes);
  petals.setIndo(currentSong && currentSong.petalIndo);
  petals.setRoach(currentSong && currentSong.petalRoach);
  petals.setSunflower(currentSong && currentSong.petalSunflower);
  petals.setText(currentSong && currentSong.petalText);
  petals.setSpell(currentSong && currentSong.petalSpell);
  petals.setPlane(currentSong && currentSong.petalPlane);
  petals.setSakura(currentSong && currentSong.petalSakura);
  petals.setHeart(currentSong && currentSong.petalHeart);
  applySongFx(currentSong);
  applySongTheme(currentSong);
  qBegin();
  measureLane();

  introNoteK = reduceMotion ? 1 : 0;
  introFrames = 0; playBeganAt = 0;
  document.body.classList.add('intro-hud');
  pauseBtn.classList.add('show');
  setHudVisible(true);
  [80, 400, 1000].forEach(ms => setTimeout(measureLane, ms));

  mode = 'starting';
  const token = ++playToken;
  music.currentTime = 0;
  wallStart = performance.now();

  const begin = (audioOk) => {
    if (token !== playToken || mode !== 'starting') return;
    introShow = false;
    introT0 = 0; introNoteK = 1;
    playBeganAt = performance.now(); dbgReset();
    useAudio = audioOk;
    if (!audioOk) wallStart = performance.now();
    wallOffset = 0;
    resetClock();
    mode = 'playing';
    lastFrameT = 0;
    lastPlayNow = null;
    if (treasureNote && window.Treasure) Treasure.hunt();
    startUpdateLoop();
  };

  const arm = (audioOk) => {
    if (token !== playToken || mode !== 'starting') return;
    if (!audioOk) { begin(false); return; }
    startArm = { token, t0: performance.now(), go: begin };
  };

  startArm = null;
  introShow = true;
  startUpdateLoop();
  runIntro(token, () => { warmDecoder(token); runStartCountdown(token, () => {
    if (token !== playToken || mode !== 'starting') return;
    warmSeq++;
    music.muted = false;
    music.currentTime = 0;
    wallStart = performance.now();
    applyPlayRate();
    const p = music.play();
    const checkSound = () => {
      if (token !== playToken || mode !== 'playing' || !useAudio || document.hidden) return;
      if (music.paused || music.muted || music.currentTime < 0.2) {
        audioToast('No sound: paused=' + music.paused + ' muted=' + music.muted + ' time=' + music.currentTime.toFixed(1) +
          ' ready=' + music.readyState + ' file=' + ((music.currentSrc || '').split(/[?#]/)[0].split('.').pop().slice(0, 5) || '?') + ' err=' + (music.error ? music.error.code : 'none'));
        if (music.muted) music.muted = false;
        if (music.paused) { const q = music.play(); if (q && q.catch) q.catch(() => {}); }
      }
    };
    if (p && p.then) p.then(() => { arm(true); setTimeout(checkSound, 2000); }, (err) => {
      console.warn('music.play() rejected:', err && err.name, err && err.message, 'mediaError:', music.error && music.error.code);
      const why = (err && err.name) || (music.error && 'code ' + music.error.code) || 'unknown';
      setStatus('Audio failed (' + why + ')');
      audioToast('Audio failed (' + why + ')');
      arm(false);
    });
    else arm(true);
  }); });

  setStatus(`${currentSong.title} | ${currentChart.length} notes | miss limit ${missLimit}`);
}