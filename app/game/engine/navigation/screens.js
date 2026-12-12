/* ==========================================================================
   SCREEN NAVIGATION
   --------------------------------------------------------------------------
   Perpindahan layar: judul, pilih lagu, permainan, kembali ke pilih lagu,
   fullscreen dan kunci landscape.
   ========================================================================== */

function setHudVisible(visible) {
  if (!visible && window.Shop) Shop.hideHud();
  scoreEl.style.display = visible ? '' : 'none';
  lifeEl.classList.toggle('show', visible);
  if (VS.on) vsHudVisible(visible);
  if (window.Mods) Mods.hudVisible(visible);
}

function hideTransientHud() {
  countdownEl.classList.remove('show');
  document.body.classList.remove('intro-hud', 'intro-hud-in');
  if (introLoadingEl) introLoadingEl.style.display = 'none';
  timingEl.style.opacity = 0;
  tierBanner.getAnimations().forEach(a => a.cancel());
  judgementEl.getAnimations().forEach(a => a.cancel());
}

function hideAllOverlays() {
  vsExit();
  PLAY_RATE = 1; applyPlayRate();
  try { exitHighScoreView(); } catch (e) {  }
  optionEl.classList.remove('show');
  results.classList.remove('show');
  hideGameOverScreen();
  hidePauseOverlay();
  pauseBtn.classList.remove('show');
  setHudVisible(false);
  hideTransientHud();
  clearSongFx();
  if (window.Cards) Cards.hideScreen();
  if (window.Shop) Shop.hide();
}

function showMainMenu() {
  stopPreview();
  hideAllOverlays();
  music.pause();
  music.currentTime = 0;
  mode = 'idle';
  mainMenuScreen.style.display = '';
  menuScreen.style.display = 'none';
  game.style.display = 'none';
}

function showSongSelect() {
  stopPreview();
  hideAllOverlays();
  music.pause();
  music.currentTime = 0;
  mode = 'idle';
  mainMenuScreen.style.display = 'none';
  menuScreen.style.display = '';
  game.style.display = 'none';
  document.querySelectorAll('.song-card.selected').forEach(c => c.classList.remove('selected'));
  selectedSong = null;
  selectedCardEl = null;
  updateCardBests();
  initCarousel();
}

function showGameScreen() {
  mainMenuScreen.style.display = 'none';
  menuScreen.style.display = 'none';
  game.style.display = '';
  setHudVisible(true);
  measureLane();
}

function backToSongSelect() {
  playToken++;
  introShow = false;
  countdownEl.classList.remove('show');
  hideResults();
  hideGameOverScreen();
  hidePauseOverlay();
  document.querySelectorAll('.song-card.selected').forEach(c => c.classList.remove('selected'));
  selectedSong = null;
  music.pause();
  music.removeAttribute('src');
  try { music.load(); } catch (e) {  }
  PLAY_RATE = 1; applyPlayRate();
  freeSongBlob();
  mode = 'idle';
  clearNotes();
  queue = [];
  releaseAllInputs();
  resetRunState();
  scoreEl.textContent = 'Score: 0';
  setComboHidden();
  petals.clear();
  clearSongTheme();
  beatPulse.style.opacity = 0;
  lastBeatOpacity = 0;
  document.body.dataset.tier = 0;
  currentSong = null;
  currentChart = [];
  showSongSelect();
}

function tryLandscapeLock() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) {  }
}

async function tryFullscreen() {
  if (window.parent !== window) { try { window.parent.postMessage({ jeketi: 'fullscreen' }, '*'); } catch (e) {} return; }
  const el = document.documentElement;
  try {
    if (el.requestFullscreen) await el.requestFullscreen();
    else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    else if (el.msRequestFullscreen) await el.msRequestFullscreen();
  } catch (e) {  }
}

playBtn.addEventListener('click', () => {
  tryLandscapeLock();
  try { ensureAudio(); } catch (e) {  }
  if (window.Packs && Packs.needsStarter()) holdPreview = true;
  showSongSelect();
  warmPreview(window.SONGS && window.SONGS[0]);
  unlockPreview();
  if (window.Packs) Packs.onFirstPlay();
});
backToMainBtn.addEventListener('click', () => showMainMenu());

document.getElementById('rotate-hint').addEventListener('click', () => { tryFullscreen(); tryLandscapeLock(); });
