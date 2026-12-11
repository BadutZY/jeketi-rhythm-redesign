/* ==========================================================================
   NOTE QUEUE
   --------------------------------------------------------------------------
   Antrean note dari chart dan pelepasan note.
   ========================================================================== */

const NOTE_TOKEN = { classList: { add() {}, remove() {} } };
function acquireNoteEl(n) { n.h = -1; return NOTE_TOKEN; }

function clearNotes() {
  for (let i = 0; i < active.length; i++) {
    const n = active[i];
    n.el = null;
  }
  active = [];
  releaseFx();
}

function buildQueue(chart) {
  clearNotes();
  queue = [];
  chart.forEach(c => {
    if (!c) return;
    const time = Number(c.time);
    const lane = Number(c.lane);
    if (!Number.isFinite(time) || !Number.isInteger(lane) || lane < 0 || lane > 3) return;
    const dur = Number(c.duration);
    queue.push({
      time, lane: MOD_LANE_MAP[lane],
      dur: dur > 0 ? dur : 0,
      judged: false, holding: false,
      lastTick: 0, headJ: null,
      el: null, h: -1,
    });
  });
  queue.sort((a, b) => a.time - b.time);
  laneQueues = [[], [], [], []];
  laneHead = [0, 0, 0, 0];
  queue.forEach(n => laneQueues[n.lane].push(n));
  spawnIdx = 0;
}

function removeNoteAnimated(n) {
  n.judged = true;
  if (n.el) {
    n.el = null;
    if (fxPops.length < 12) fxPops.push({ lane: n.lane, t0: performance.now(), v: (TH && TH.byLane) ? n.lane : tierVariant() });
  }
}

function removeNote(n) {
  n.judged = true;
  n.el = null;
}
