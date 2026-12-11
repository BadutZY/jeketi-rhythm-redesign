/* ==========================================================================
   LANE INPUT
   --------------------------------------------------------------------------
   Input permainan: sentuhan di lintasan dan keyboard (tekan / lepas lajur, pause).
   ========================================================================== */

const pressedLanes = new Set();
const activeTouches = new Map();

function releaseAllInputs() {
  autoUp.fill(0);
  pressedLanes.clear();
  activeTouches.clear();
  for (let i = 0; i < 4; i++) setLanePressed(i, false);
}

function findLaneFromPoint(x, y) {
  const F = FIELD;
  if (!F.W) return null;
  let s = (y - F.top - F.yH) / (F.hitY - F.yH);
  if (s < 0.9) s = 0.9; else if (s > 1.6) s = 1.6;
  const k = Math.floor((x - F.left - F.cx) / (F.lw * s) + 2);
  if (k < 0 || k > 3) return null;
  return k;
}

const PAUSE_ZONE_PX = 44;
function nearPauseButton(x, y) {
  if (x > 260 || y > 260 || !pauseBtn.classList.contains('show')) return false;
  const r = pauseBtn.getBoundingClientRect();
  return r.width > 0 && x >= r.left - PAUSE_ZONE_PX && x <= r.right + PAUSE_ZONE_PX && y >= r.top - PAUSE_ZONE_PX && y <= r.bottom + PAUSE_ZONE_PX;
}
playfieldEl.addEventListener('touchstart', (e) => {
  if (mode !== 'playing' && mode !== 'countdown') return;
  e.preventDefault();
  for (const touch of e.changedTouches) {
    if (activeTouches.has(touch.identifier)) continue;
    if (nearPauseButton(touch.clientX, touch.clientY)) {
      pauseGame();
      try { ensureAudio(); UI_SND.pause(); } catch (err) {  }
      return;
    }
    const lane = findLaneFromPoint(touch.clientX, touch.clientY);
    if (lane !== null) {
      activeTouches.set(touch.identifier, lane);
      laneDown(lane);
    }
  }
}, { passive: false });

playfieldEl.addEventListener('touchend', (e) => {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    const lane = activeTouches.get(touch.identifier);
    if (lane !== undefined) {
      activeTouches.delete(touch.identifier);
      laneUp(lane);
    }
  }
}, { passive: false });

playfieldEl.addEventListener('touchcancel', (e) => {
  for (const touch of e.changedTouches) {
    const lane = activeTouches.get(touch.identifier);
    if (lane !== undefined) {
      activeTouches.delete(touch.identifier);
      laneUp(lane);
    }
  }
});

game.addEventListener('touchstart', (e) => {
  if (e.target === game || e.target === playfieldEl) e.preventDefault();
}, { passive: false });

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (exitBusy) { if (e.code === 'Escape' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); return; }

  if (hsView) {
    if (e.code === 'Escape') { e.preventDefault(); closeHighScoreView(); }
    return;
  }

  if (optionEl.classList.contains('show')) {
    if (e.code === 'Escape') { e.preventDefault(); closeOptions(); }
    return;
  }

  if (window.Mods && Mods.isOpen()) { Mods.onKey(e); return; }

  if (confirmEl.classList.contains('show')) {
    if (e.code === 'Escape') { e.preventDefault(); denyPlay(); }
    return;
  }

  if (e.code === 'Escape') {
    e.preventDefault();
    if (mode === 'playing' || mode === 'countdown') pauseGame();
    else if (mode === 'paused') resumeGame();
    return;
  }

  if (mode === 'idle' && menuScreen.style.display !== 'none') {
    if (e.code === 'ArrowRight') { e.preventDefault(); stepCarousel(1); return; }
    if (e.code === 'ArrowLeft') { e.preventDefault(); stepCarousel(-1); return; }
  }

  const lane = KEY_TO_LANE[e.code];
  if (lane !== undefined && (mode === 'playing' || mode === 'countdown')) {
    e.preventDefault();
    laneDown(lane);
    return;
  }
});

document.addEventListener('keyup', (e) => {
  const lane = KEY_TO_LANE[e.code];
  if (lane !== undefined) {
    laneUp(lane);
    return;
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopPreview();
    if (mode === 'playing' || mode === 'countdown') pauseGame();
  }
  else if (mode === 'paused') refreshGfx();
});
