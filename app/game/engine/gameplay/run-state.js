/* ==========================================================================
   RUN STATE
   --------------------------------------------------------------------------
   State satu permainan yang sedang berjalan (mode, lagu, antrean note, skor, combo,
   statistik) beserta fungsi penambah skor.
   ========================================================================== */

let mode = 'idle';
let songStarting = false, songStartingAt = 0;
function playBusy() { return (songStarting && performance.now() - songStartingAt < 60000) || mode !== 'idle'; }
let currentSong = null;
let selectedSong = null;
let currentChart = [];

let queue = [];
let spawnIdx = 0;
let active = [];
let laneQueues = [[], [], [], []];
let laneHead = [0, 0, 0, 0];

let score = 0, combo = 0, maxCombo = 0, displayScore = 0;
let stats = { PERFECT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 };
let judgedCount = 0;
let perfectStreak = 0;
let missCount = 0;
let missLimit = 20;

let healCount = 0;
let scoreMult = 1;
let scoreNorm = 1;
let scoreExact = 0;
function addScore(points) { scoreExact += points * scoreMult * scoreNorm; score = Math.round(scoreExact); }
function perfectRunTotal() {
  let t = 0;
  for (const n of queue) t += n.dur > 0 ? 100 + Math.floor(n.dur / HOLD_TICK_INTERVAL) * HOLD_TICK_POINTS + 50 : 100;
  return t;
}

let playToken = 0;
let introShow = false;

let lastScorePulse = 0;
let kick = 0;
let lastBeatOpacity = -1;

let songFx = null;

let shownScoreInt = -1;
let judgeAnim = null, timingAnim = null, bannerAnim = null;
let perfectTilt = 1;
let lastPopScore = 0, lastPopCombo = 0, lastBuzz = 0;
let accFx = 0, accBeat = 0;
