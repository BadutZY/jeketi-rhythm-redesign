/* ==========================================================================
   GAMEPLAY CONFIG
   --------------------------------------------------------------------------
   Konstanta permainan: kecepatan note, jendela penilaian, tombol default,
   aturan combo, grade dan skor.
   ========================================================================== */

const SPEED_MIN = 0, SPEED_MAX = 10, SPEED_STEP = 0.5, SPEED_DEFAULT = 4;
const SPEED_RESET_VER = 1;
const GFX_RESET_VER = 1;
const GFX_DEFAULT = true;
const SPEED_SCALE = 2;
const approachFor = (speed) => Math.round(10000 / (2 + 1.6 * speed));
let APPROACH_TIME = approachFor(SPEED_DEFAULT);
const HIT_WINDOWS_BASE = { PERFECT: 40, GREAT: 80, GOOD: 130, BAD: 200 };
const HIT_WINDOWS = Object.assign({}, HIT_WINDOWS_BASE);   // dipakai saat bermain; diskalakan oleh mod Easy / Hard Rock
let MAX_WINDOW = HIT_WINDOWS.BAD;
const DEFAULT_KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
const RESERVED_KEYS = ['Escape', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight'];
let KEY_TO_LANE = {};
const HOLD_GRACE = 100;
const HOLD_TICK_INTERVAL = 100;
const HOLD_TICK_POINTS = 15;
const SPAWN_LEAD = 150;

const TIER_STEPS = [48, 100, 200, 480];
const COMBO_SHOW_FROM = 10;

const JUDGE = {
  PERFECT: { name: 'PERFECT', points: 100, color: '#ffcc00', beam: '#ffcc33', kick: 0.45 },
  GREAT:   { name: 'GREAT',   points: 70,  color: '#5dbcf2', beam: '#4da8ff', kick: 0.25 },
  GOOD:    { name: 'GOOD',    points: 40,  color: '#3cb54a', beam: '#66d9a8', kick: 0.15 },
  BAD:     { name: 'BAD',     points: 0,   color: '#e6212a', beam: '#ff5252', kick: 0 },
};
const ACC_WEIGHTS = { PERFECT: 1, GREAT: 0.9, GOOD: 0.8, BAD: 0, MISS: -10 };
const GRADE_RANK = { C: 1, B: 2, A: 3, S: 4, SS: 5 };

const BASE_MAX_SCORE = 500000;
const GRADE_RULES = [
  { g: 'SS', score: 1400000, acc: 0.95, noMiss: true },
  { g: 'S',  score: 1000000, acc: 0.90 },
  { g: 'A',  score: 800000,  acc: 0.85 },
  { g: 'B',  score: 600000,  acc: 0.80 },
];

const SHAKE_SCALE = reduceMotion ? 0 : 0.5;
const SHAKE_MAX = 1.6;
const COUNTDOWN_STEP = 800;
const STORE_PREFIX = 'jeketi.best.';

const PERFECTS_PER_HEAL = 50;
