/* ==========================================================================
   GAME LOOP
   --------------------------------------------------------------------------
   Loop requestAnimationFrame utama, denyut beat, ukur ulang lintasan saat resize
   dan akhir lagu.
   ========================================================================== */

let loopRunning = false;
let lastFrameT = 0;

function startUpdateLoop() {
  if (loopRunning) return;
  loopRunning = true;
  requestAnimationFrame(update);
}

function updateBeat(now, dt) {
  if (!BEAT_PULSE || fxMid()) return;
  let v = kick;
  kick *= Math.exp(-dt / 140);
  if (kick < 0.01) kick = 0;

  const bpm = currentSong && Number(currentSong.bpm);
  if (bpm > 0) {
    const beatLen = 60000 / bpm;
    const off = Number(currentSong.beatOffset) || 0;
    const phase = ((((now - off) % beatLen) + beatLen) % beatLen) / beatLen;
    v += Math.pow(1 - phase, 3) * 0.5;
  }

  const strength = [0.4, 0.55, 0.7, 0.85, 1][getTier(vsAmbientCombo())];
  const o = Math.min(1, v * strength);
  if (Math.abs(o - lastBeatOpacity) > 0.02) {
    beatPulse.style.opacity = o.toFixed(2);
    lastBeatOpacity = o;
  }
}

// Pemain masih bermain? (lagu berjalan dan pemain ini belum gagal)
function runLive() { return mode === 'playing' && !vsDead(); }

// Satu putaran permainan untuk SATU pemain (di mode 2 pemain dipanggil sekali per pemain lewat vsEach).
// Mengembalikan false bila lagu berakhir / gagal di tengah putaran (mode bukan 'playing' lagi).
function updatePlayer(now, dt) {
  if (vsDead()) { drawField(now, dt); return true; }

  while (spawnIdx < queue.length && queue[spawnIdx].time - APPROACH_TIME - SPAWN_LEAD <= now) {
    const n = queue[spawnIdx++];
    if (n.judged) continue;
    if (!RUN_MODS.auto && !n.holding && now - n.time > MAX_WINDOW) {
      registerMiss(n);
      if (!runLive()) return mode === 'playing';
      continue;
    }
    n.el = acquireNoteEl(n);
    active.push(n);
  }

  for (let i = active.length - 1; i >= 0; i--) {
    const n = active[i];
    if (n.judged) { active.splice(i, 1); continue; }

    if (RUN_MODS.auto && !n.holding && now >= n.time) {
      autoHit(n);
      if (n.judged) { active.splice(i, 1); continue; }
    }

    if (!n.holding && now - n.time > MAX_WINDOW) {
      registerMiss(n);
      if (!runLive()) return mode === 'playing';
      active.splice(i, 1);
      continue;
    }

    if (n.holding) {
      const tickDelta = now - n.lastTick;
      if (tickDelta >= HOLD_TICK_INTERVAL) {
        const ticks = Math.floor(tickDelta / HOLD_TICK_INTERVAL);
        addScore(ticks * HOLD_TICK_POINTS);
        n.lastTick += ticks * HOLD_TICK_INTERVAL;
        pulseScore();
      }
      if (now >= n.time + n.dur) {
        completeHold(n);
        active.splice(i, 1);
        continue;
      }
    }

  }

  flushHitFx();
  if (RUN_MODS.auto) autoRelease();

  if (displayScore !== score) {
    const diff = score - displayScore;
    displayScore = Math.abs(diff) < 1 ? score : displayScore + diff * 0.3;
    const r = Math.round(displayScore);
    if (r !== shownScoreInt) { shownScoreInt = r; scoreEl.textContent = 'Score: ' + NUM_FMT.format(r); }
  }

  drawField(now, dt);
  return true;
}

function update(ts) {
  if (mode === 'idle' || mode === 'gameover') {
    loopRunning = false;
    return;
  }
  requestAnimationFrame(update);

  const dt = lastFrameT ? Math.min(ts - lastFrameT, 100) : 16.7;
  lastFrameT = ts;
  if (VS.on) vsHintsTick();

  if (mode === 'countdown') { tickCountdown(); vsEach(() => drawField(frozenTime, dt)); if (songFx) songFxUpdate(dt); return; }
  if (mode === 'starting' && introShow) {
    if (introT0) {
      const k = Math.min(1, Math.max(0, (performance.now() - introT0 - INTRO_NOTES_AT) / INTRO_NOTES_MS));
      introNoteK = 1 - Math.pow(1 - k, 3);
    }
    if (introT0 && performance.now() - introT0 > INTRO_LANES_MS + INTRO_HUD_MS) { frameEma += (dt - frameEma) * 0.05; introFrames++; }
    vsEach(() => {
      while (spawnIdx < queue.length && queue[spawnIdx].time - APPROACH_TIME - SPAWN_LEAD <= 0) {
        const n = queue[spawnIdx++];
        if (n.judged) continue;
        n.el = acquireNoteEl(n);
        active.push(n);
      }
      drawField(0, dt);
    });
    if (warmFxPending) { warmFxPending = false; vsEach(warmFxDraw); }
    if (songFx) songFxUpdate(dt);
    if (startArm) {
      if (startArm.token !== playToken) startArm = null;
      else if (music.currentTime > 0 || performance.now() - startArm.t0 > START_ARM_MAX_MS) { const go = startArm.go; startArm = null; go(true); }
    }
    return;
  }
  if (mode !== 'playing') return;

  trackPerformance(dt);
  if (DBG) dbgTick(dt);
  const now = getSongTime();
  if (lastPlayNow !== null && now < lastPlayNow - 300) vsEach(() => resyncNotes(now));
  lastPlayNow = now;

  let ok = true;
  vsEach(() => { if (ok && !updatePlayer(now, dt)) ok = false; });
  if (!ok || mode !== 'playing') return;

  accFx += dt; accBeat += dt;
  const ambT = songFx
    ? (fxLite() ? 80 : qRung >= 2 ? 60 : fxLight() ? 48 : qRung >= 1 ? 40 : 30)
    : (fxLite() ? 90 : qRung >= 2 ? 66 : fxLight() ? 58 : qRung >= 1 ? 52 : 46);
  if (performance.now() - playBeganAt < AMBIENT_DELAY_MS) { accFx = 0; accBeat = 0; }
  else if (accFx >= ambT) {
    const d = accFx; accFx = 0;
    if (songFx) songFxUpdate(d);
    else petals.update(d, getTier(vsAmbientCombo()));
  } else if (accBeat >= ambT) {
    const d = accBeat; accBeat = 0;
    updateBeat(now, d);
  }
}

music.addEventListener('ended', () => {
  if (mode === 'playing') {
    vsEach(() => { displayScore = score; });
    showResults();
  }
});
