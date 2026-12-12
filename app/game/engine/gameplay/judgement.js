/* ==========================================================================
   JUDGEMENT
   --------------------------------------------------------------------------
   Input lajur ke penilaian: tap, hold, miss, combo putus dan reset state.
   ========================================================================== */

function laneDown(lane) {
  if (RUN_MODS.auto) return;   // Autoplay: input pemain diabaikan
  if (mode === 'countdown') {
    pressedLanes.add(lane);
    setLanePressed(lane, true);
    return;
  }
  if (mode !== 'playing') return;
  if (pressedLanes.has(lane)) return;

  pressedLanes.add(lane);
  setLanePressed(lane, true);
  beamColor[lane] = ACCENT();

  const now = getSongTime();
  const q = laneQueues[lane];
  let h = laneHead[lane];
  while (h < q.length && (q[h].judged || q[h].holding)) h++;
  laneHead[lane] = h;

  let best = null, bestDiff = Infinity, bestSigned = 0;
  for (let i = h; i < q.length; i++) {
    const n = q[i];
    if (n.judged || n.holding) continue;
    const signed = now - n.time;
    if (signed < -MAX_WINDOW) break;
    const diff = Math.abs(signed);
    if (diff <= MAX_WINDOW && diff < bestDiff) { best = n; bestDiff = diff; bestSigned = signed; }
  }

  if (best) {
    if (best.dur > 0) startHold(best, bestDiff, bestSigned);
    else judgeTap(best, bestSigned);
  } else {
    queueHitFx(HFX_EMPTY, lane, '', 0, 0, false);
  }
}

function laneUp(lane) {
  if (RUN_MODS.auto) return;
  if (pressedLanes.has(lane)) {
    pressedLanes.delete(lane);
    setLanePressed(lane, false);
  }

  if (mode === 'playing') {
    const now = getSongTime();
    for (let i = 0; i < active.length; i++) {
      const n = active[i];
      if (n.judged || !n.holding || n.lane !== lane) continue;
      const endTime = n.time + n.dur;
      if (now < endTime - HOLD_GRACE) breakHold(n);
      else completeHold(n);
    }
  }
}

function perfectStreakStep(name) {
  if (name !== 'PERFECT') { perfectStreak = 0; return false; }
  return ++perfectStreak % 10 === 0;
}

const HFX_TAP = 0, HFX_HOLD_START = 1, HFX_HOLD_END = 2, HFX_EMPTY = 3, HFX_MAX = 48;
let hfxPool = [];
for (let i = 0; i < HFX_MAX; i++) hfxPool.push({ k: 0, lane: 0, name: '', signed: 0, combo: 0, burst: false });
let hfxN = 0;
function queueHitFx(k, lane, name, signed, comboAt, burst) {
  if (hfxN >= HFX_MAX) return;
  const e = hfxPool[hfxN++];
  e.k = k; e.lane = lane; e.name = name; e.signed = signed; e.combo = comboAt; e.burst = burst;
}
function streakBurst() {
  if (fxLite()) return;
  if (PHONE_FX) return;
  for (let l = 0; l < 4; l++) { spawnShockwave(l, 'perfect', 1); spawnFlare(l, 'PERFECT'); }
  if (!fxLight()) triggerScreenFlash();
  buzz(30);
}
function flushHitFx() {
  const n = hfxN;
  if (!n) return;
  hfxN = 0;
  let kickAdd = 0, judgeEv = null, timingEv = null, timingClear = false, scored = false;
  for (let i = 0; i < n; i++) {
    const e = hfxPool[i], lane = e.lane;
    if (e.k === HFX_EMPTY) { flashLane(lane); try { playEmptyTap(lane); } catch (err) {  } continue; }
    const name = e.name, bad = name === 'BAD';
    scored = true;
    flashLane(lane);
    flashJudgementLine(lane, bad ? 'miss' : name);
    beamHit(lane, name);
    playHitSound(name, e.combo);
    if (e.burst) streakBurst();
    if (e.k === HFX_HOLD_END) {
      kickAdd += 0.35; timingEv = null; timingClear = true;
      const tier = getTier(e.combo);
      spawnShockwave(lane, 'perfect', 1 + Math.min(tier, 2));
      spawnFlare(lane, 'PERFECT');
      spawnParticles(lane, 'perfect', 6 + tier);
      shakeScreen(1.2 + tier * 0.25);
      buzz(20);
      continue;
    }
    kickAdd += JUDGE[name].kick;
    judgeEv = e; timingEv = e; timingClear = false;
    if (e.k === HFX_HOLD_START) {
      spawnShockwave(lane, bad ? 'miss' : name, 1);
      spawnFlare(lane, name);
      spawnParticles(lane, bad ? 'miss' : name, 3);
      buzz(12);
      continue;
    }
    if (bad) {
      triggerMissFlash('bad');
      shakeScreen(2.2);
      if (navigator.vibrate && OPT.vib) navigator.vibrate([40, 25, 40]);
      continue;
    }
    const tier = getTier(e.combo), isP = name === 'PERFECT';
    spawnShockwave(lane, name, isP ? 1 + Math.min(tier, 2) : 1);
    spawnParticles(lane, name, isP ? 8 + tier * 2 : name === 'GREAT' ? 4 + Math.floor(tier / 2) : 3);
    spawnFlare(lane, name);
    if (isP && window.Shop) Shop.pulse(vsSlot());
  }
  if (!scored) return;
  kick = Math.min(0.7, kick + kickAdd);
  if (judgeEv) showJudgement(judgeEv.name, JUDGE[judgeEv.name].color);
  if (timingEv) showTiming(timingEv.name, timingEv.signed);
  else if (timingClear) timingEl.style.opacity = 0;
  updateScoreboard();
  popScore();
  let nonMilestone = false;
  for (let i = 0; i < n; i++) {
    const e = hfxPool[i];
    if (e.k !== HFX_TAP && e.k !== HFX_HOLD_END) continue;
    const c = e.combo;
    if (TIER_STEPS.indexOf(c) >= 0 || (c >= 300 && c % 100 === 0)) handleComboIncrement(c);
    else nonMilestone = true;
  }
  if (nonMilestone) popCombo();
}

function classify(diffMs) {
  if (diffMs <= HIT_WINDOWS.PERFECT) return JUDGE.PERFECT;
  if (diffMs <= HIT_WINDOWS.GREAT) return JUDGE.GREAT;
  if (diffMs <= HIT_WINDOWS.GOOD) return JUDGE.GOOD;
  return JUDGE.BAD;
}

function judgeTap(n, signedDiff) {
  const j = classify(Math.abs(signedDiff));
  const name = j.name;

  stats[name]++;
  judgedCount++;
  if (n.treasure && !treasureGot && !RUN_MODS.auto) {
    treasureGot = true;
    if (window.Treasure) Treasure.secured();
  }
  if (name === 'PERFECT') healFromPerfect();
  const burst = perfectStreakStep(name);

  combo++;
  maxCombo = Math.max(maxCombo, combo);
  addScore(j.points);

  queueHitFx(HFX_TAP, n.lane, name, signedDiff, combo, burst);
  if (name === 'BAD') removeNote(n); else removeNoteAnimated(n);
  if (RUN_MODS.pf && name !== 'PERFECT') failRun();   // mod PERFECT
}

function startHold(n, diffMs, signedDiff) {
  const j = classify(diffMs);
  const name = j.name;

  addScore(j.points);
  const burst = perfectStreakStep(name === 'BAD' ? 'MISS' : name);
  n.headJ = name;
  n.holding = true;
  n.lastTick = Math.round(getSongTime());
  if (n.el) n.el.classList.add('holding');
  queueHitFx(HFX_HOLD_START, n.lane, name, signedDiff, combo, burst);
  if (RUN_MODS.pf && name !== 'PERFECT') failRun();   // mod PERFECT
}

function completeHold(n) {
  const endTime = n.time + n.dur;
  const remainingTicks = Math.floor((endTime - (n.lastTick || n.time)) / HOLD_TICK_INTERVAL);
  if (remainingTicks > 0) {
    addScore(remainingTicks * HOLD_TICK_POINTS);
    n.lastTick = endTime;
  }

  addScore(50);
  combo++;
  maxCombo = Math.max(maxCombo, combo);
  stats[n.headJ || 'PERFECT']++;
  judgedCount++;
  if ((n.headJ || 'PERFECT') === 'PERFECT') healFromPerfect();

  queueHitFx(HFX_HOLD_END, n.lane, 'PERFECT', 0, combo, false);
  removeNoteAnimated(n);
  if (RUN_MODS.auto) autoUp[n.lane] = performance.now() + 70;
}

function breakCombo(missSoundShake) {
  const brokenCombo = combo;
  if (RUN_MODS.hd) hdRevealUntil = performance.now() + (window.Mods ? Mods.TUNE.HD_REVEAL_MS : 3000);   // HIDDEN: note terlihat lagi setelah MISS
  combo = 0;
  perfectStreak = 0;
  missCount++;
  if (RUN_MODS.nf && missCount > missLimit) missCount = missLimit;   // No Fail: life berhenti di 0
  stats.MISS++;
  judgedCount++;

  showJudgement('MISS', missSoundShake.color);
  timingEl.style.opacity = 0;
  updateScoreboard();
  updateLife();
  playMissSound();
  triggerMissFlash();
  shakeScreen(missSoundShake.shake);
  showBrokenCombo(brokenCombo);
  if (navigator.vibrate && OPT.vib) navigator.vibrate([80, 40, 80]);
}

function breakHold(n) {
  flashJudgementLine(n.lane, 'miss');
  breakCombo({ color: '#c22303', shake: 2.4 });
  removeNote(n);
  missFailCheck();
}

function registerMiss(n) {
  flashJudgementLine(n.lane, 'miss');
  breakCombo({ color: '#8a0f1f', shake: 2 });
  removeNote(n);
  missFailCheck();
}

function resetRunState() {
  score = 0; scoreExact = 0; combo = 0; maxCombo = 0; displayScore = 0;
  missCount = 0; healCount = 0;
  hdRevealUntil = 0;
  autoUp.fill(0);
  wallOffset = 0;
  kick = 0;
  stats = { PERFECT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 };
  judgedCount = 0;
  perfectStreak = 0;
  hfxN = 0;
  lastCountdownNum = 0;
  frameEma = 16.7;
  shownScoreInt = -1;
  accFx = accBeat = 0;
  lastFrameT = 0;
  shownCombo = -1;
  beamA.fill(0); lanePressedState.fill(false);
  updateLife();
}
