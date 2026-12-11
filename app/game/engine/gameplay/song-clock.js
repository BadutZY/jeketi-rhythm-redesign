/* ==========================================================================
   SONG CLOCK
   --------------------------------------------------------------------------
   Jam lagu yang halus dan tersinkron dengan audio (anti patah-patah).
   ========================================================================== */

let useAudio = false, wallStart = 0, wallOffset = 0, pauseStartWall = 0;
let frozenTime = 0;
let lastPlayNow = null;

let anchorAudio = 0, anchorPerf = 0, lastAudioRaw = -1;
let smoothT = 0, smoothPerf = 0, errSince = 0;

let countdownEnd = 0, lastCountdownNum = 0;

const CLOCK_SNAP_MS = 400;
const CLOCK_MAX_SLEW = 0.12;
const CLOCK_DEAD_MS = 12;
const CLOCK_SLOW_GAIN = 0.01;
const CLOCK_SLOW_SLEW = 0.02;
const CLOCK_FAST_GAIN = 0.1;
const CLOCK_BIG_MS = 60;
const CLOCK_BIG_HOLD_MS = 250;
const WARMUP_MS = 2000;
const CLOCK_EARLY_MS = 1500;
const CLOCK_EARLY_SNAP_MS = 1000;
const AMBIENT_DELAY_MS = 1200;
let playBeganAt = 0, introFrames = 0;

function resetClock() {
  const raw = music.currentTime * 1000;
  lastAudioRaw = raw;
  anchorAudio = raw;
  anchorPerf = performance.now();
  smoothT = raw;
  smoothPerf = anchorPerf;
  errSince = 0;
}

function getSongTime() {
  if (mode === 'paused' || mode === 'countdown' || mode === 'resuming') return frozenTime;
  if (!useAudio) return (performance.now() - wallStart - wallOffset) * PLAY_RATE;

  const p = performance.now();
  const raw = music.currentTime * 1000;
  if (raw !== lastAudioRaw) {
    lastAudioRaw = raw;
    anchorAudio = raw;
    anchorPerf = p;
  }
  const est = anchorAudio + (p - anchorPerf) * PLAY_RATE;
  if (p !== smoothPerf) {
    const dt = p - smoothPerf;
    let t = smoothT + dt * PLAY_RATE;
    const err = est - t;
    if (DBG && performance.now() - playBeganAt < 10000 && Math.abs(err) > dbg.maxErr) dbg.maxErr = Math.abs(err);
    const aerr = Math.abs(err);
    const early = playBeganAt > 0 && p - playBeganAt < CLOCK_EARLY_MS;
    if (aerr > (early ? CLOCK_EARLY_SNAP_MS : CLOCK_SNAP_MS)) { t = est; errSince = 0; if (DBG) dbg.snaps++; }
    else {
      if (aerr >= CLOCK_BIG_MS) { if (!errSince) errSince = p; } else errSince = 0;
      const k = Math.min(1, dt / 16.7);
      let corr, lim;
      if (errSince && !early && p - errSince >= CLOCK_BIG_HOLD_MS) {
        corr = err * CLOCK_FAST_GAIN * k; lim = dt * CLOCK_MAX_SLEW;
        if (DBG && p - playBeganAt < 10000) dbg.fast++;
      } else {
        const e = aerr <= CLOCK_DEAD_MS ? 0 : (err > 0 ? err - CLOCK_DEAD_MS : err + CLOCK_DEAD_MS);
        corr = e * CLOCK_SLOW_GAIN * k; lim = dt * CLOCK_SLOW_SLEW;
      }
      t += corr > lim ? lim : corr < -lim ? -lim : corr;
    }
    smoothT = t;
    smoothPerf = p;
  }
  return smoothT;
}
