/* ==========================================================================
   VERSUS STATE (MODE 2 PEMAIN)
   --------------------------------------------------------------------------
   State per pemain untuk mode 2 pemain di satu layar (PC / laptop), pertukaran
   konteks pemain, dan pengaturan tombol keyboard + controller tiap pemain.

   Cara kerja: mesin game memakai variabel global untuk satu pemain (skor, combo,
   antrean note, elemen HUD, canvas...). Mode 2 pemain TIDAK menggandakan logika itu.
   Setiap pemain punya satu "slot" berisi nilai semua variabel tersebut, dan
   vsUse(i) menukar isi slot ke variabel global. Jadi penilaian, animasi dan efek
   pemain 2 memakai kode yang sama persis dengan pemain 1.

   Aturan: di luar vsEach() / vsAs(), slot aktif selalu 0 (pemain 1).
   ========================================================================== */

const VS_STORE = 'jeketi.vs';
// Player 1 = pemain solo: tombolnya OPT.keys (default D F J K), jadi Player 2 harus memakai tombol lain.
const VS_KEYS_DEFAULT = [['KeyD', 'KeyF', 'KeyJ', 'KeyK'], ['Digit7', 'Digit8', 'Digit9', 'Digit0']];
// Cadangan untuk Player 2 bila tombolnya bentrok dengan Player 1
const VS_P2_FALLBACK = [VS_KEYS_DEFAULT[1], ['KeyU', 'KeyI', 'KeyO', 'KeyP'], ['KeyN', 'KeyM', 'Comma', 'Period'], ['Digit1', 'Digit2', 'Digit3', 'Digit4'], ['KeyZ', 'KeyX', 'KeyC', 'KeyV']];
// Sama dengan DEFAULT_LANES di features/controller/input-device.js (X+Kiri, A+Bawah, B+Kanan, Y+Atas)
const VS_PAD_DEFAULT = [[2, 14], [0, 13], [1, 15], [3, 12]];
const VS_COLORS = ['#ff6ba6', '#4da8ff'];

const VS = {
  on: false, n: 1, cur: 0,
  slots: [],
  failed: [false, false],
  centers: [null, null],
  runs: [null, null],
  keymap: {},
  lastDev: ['kb', 'kb'],
  padDown: [[0, 0, 0, 0], [0, 0, 0, 0]],
  pane2: null,
  cfg: null,
};

/* ---------------------------- pengaturan tersimpan ---------------------------- */
function vsDefPad() { return VS_PAD_DEFAULT.map((l) => l.slice()); }
function vsValidPad(p) {
  return Array.isArray(p) && p.length === 4 && p.every((l) => Array.isArray(l) && l.length > 0 && l.every((n) => typeof n === 'number'));
}
function vsDevOk(v) { return v === 'none' || (typeof v === 'number' && v >= 0 && v % 1 === 0) ? v : 'auto'; }
function vsLoadCfg() {
  const d = { keys: [VS_KEYS_DEFAULT[0].slice(), VS_KEYS_DEFAULT[1].slice()], pad: [vsDefPad(), vsDefPad()], dev: ['auto', 'auto'] };
  try {
    const o = JSON.parse(localStorage.getItem(VS_STORE) || 'null');
    if (!o) return d;
    const ks = o.keys;
    // hanya tombol Player 2 yang dibaca; tombol Player 1 selalu mengikuti OPT.keys
    const k2 = Array.isArray(ks) ? ks[1] : null;
    if (Array.isArray(k2) && k2.length === 4 && k2.every((c) => typeof c === 'string' && c && RESERVED_KEYS.indexOf(c) < 0) && new Set(k2).size === 4) d.keys[1] = k2.slice();
    if (Array.isArray(o.pad) && o.pad.length === 2 && o.pad.every(vsValidPad)) d.pad = o.pad.map((p) => p.map((l) => l.slice()));
    if (Array.isArray(o.dev)) d.dev = [vsDevOk(o.dev[0]), vsDevOk(o.dev[1])];
  } catch (e) {  }
  return d;
}
VS.cfg = vsLoadCfg();
// Player 1 tidak punya salinan sendiri: selalu membaca tombol keyboard dan controller milik pemain solo.
// Getter dipakai karena OPT dan PadKit baru tersedia setelah file ini dijalankan.
Object.defineProperty(VS.cfg.keys, 0, { get: () => OPT.keys, set: () => {} });
Object.defineProperty(VS.cfg.pad, 0, { get: () => (window.PadKit && window.PadKit.lanes) || vsDefPad(), set: () => {} });
function vsSaveCfg() { try { localStorage.setItem(VS_STORE, JSON.stringify(VS.cfg)); } catch (e) {  } }

function vsFixP2Keys() {
  const free = (set) => set.every((c) => OPT.keys.indexOf(c) < 0);
  if (free(VS.cfg.keys[1])) return;
  VS.cfg.keys[1] = (VS_P2_FALLBACK.find(free) || VS_KEYS_DEFAULT[1]).slice();
  vsSaveCfg();
}

function vsRebuildKeymap() {
  vsFixP2Keys();
  VS.keymap = {};
  for (let p = 0; p < 2; p++) VS.cfg.keys[p].forEach((code, lane) => { VS.keymap[code] = { p, lane }; });
}

// Ganti tombol keyboard satu lajur pemain p. Tombol yang sudah dipakai pemain lain DITOLAK
// (kedua pemain tidak boleh berbagi tombol); di pemain yang sama dua lajur saling bertukar.
function vsSetKey(p, lane, code) {
  if (!code || RESERVED_KEYS.indexOf(code) >= 0) return { ok: false, why: 'reserved' };
  const other = 1 - p;
  if (VS.cfg.keys[other].indexOf(code) >= 0) return { ok: false, why: 'taken', by: other };
  const keys = VS.cfg.keys[p], dup = keys.indexOf(code);
  if (dup >= 0 && dup !== lane) keys[dup] = keys[lane];
  keys[lane] = code;
  vsRebuildKeymap(); vsSaveCfg();
  return { ok: true };
}
function vsResetKeys(p) { VS.cfg.keys[p] = VS_KEYS_DEFAULT[p].slice(); vsRebuildKeymap(); vsSaveCfg(); }

// Ikat tombol controller ke lajur untuk pemain p (satu tombol hanya untuk satu lajur milik pemain itu).
function vsBindPad(p, lane, btn) {
  const L = VS.cfg.pad[p], old = L[lane].slice();
  for (let i = 0; i < 4; i++) {
    if (i === lane) continue;
    const k = L[i].indexOf(btn);
    if (k < 0) continue;
    L[i].splice(k, 1);
    if (!L[i].length) L[i] = old.filter((b) => b !== btn).slice(0, 1);
    if (!L[i].length) L[i] = VS_PAD_DEFAULT[i].filter((b) => b !== btn).slice(0, 1);
  }
  L[lane] = [btn];
  vsSaveCfg();
}
function vsResetPad(p) { VS.cfg.pad[p] = vsDefPad(); vsSaveCfg(); }
function vsPadLanes(p, btn) {
  const r = [], L = VS.cfg.pad[p];
  for (let i = 0; i < 4; i++) if (L[i].indexOf(btn) >= 0) r.push(i);
  return r;
}

/* ---------------------------- controller per pemain ---------------------------- */
function vsPadList() {
  const out = [];
  try {
    const ps = (navigator.getGamepads && navigator.getGamepads()) || [];
    for (let i = 0; i < ps.length; i++) if (ps[i] && ps[i].connected) out.push(ps[i]);
  } catch (e) {  }
  return out;
}
// Index gamepad yang dipakai tiap pemain: [P1, P2], -1 = tidak ada.
// Pilihan eksplisit dipakai dulu; sisanya "auto" mengambil controller yang belum terpakai, urut index.
function vsAssignedPads() {
  const list = vsPadList().map((g) => g.index);
  const res = [-1, -1];
  for (let p = 0; p < 2; p++) {
    const d = VS.cfg.dev[p];
    if (typeof d === 'number' && list.indexOf(d) >= 0 && res[1 - p] !== d) res[p] = d;
  }
  for (let p = 0; p < 2; p++) {
    if (VS.cfg.dev[p] !== 'auto' && !(typeof VS.cfg.dev[p] === 'number' && res[p] < 0)) continue;
    const free = list.find((i) => i !== res[0] && i !== res[1]);
    if (free !== undefined) res[p] = free;
  }
  return res;
}
function vsPadOf(p) {
  const idx = vsAssignedPads()[p];
  if (idx < 0) return null;
  try { const g = navigator.getGamepads()[idx]; return g && g.connected ? g : null; } catch (e) { return null; }
}
function vsSetDev(p, v) {
  VS.cfg.dev[p] = vsDevOk(v);
  if (typeof v === 'number' && VS.cfg.dev[1 - p] === v) VS.cfg.dev[1 - p] = 'auto';
  vsSaveCfg();
}

/* ---------------------------- state per pemain ---------------------------- */
// [getter, setter] tiap variabel global yang berbeda untuk tiap pemain.
const VS_ACC = {
  queue: [() => queue, (v) => { queue = v; }],
  spawnIdx: [() => spawnIdx, (v) => { spawnIdx = v; }],
  active: [() => active, (v) => { active = v; }],
  laneQueues: [() => laneQueues, (v) => { laneQueues = v; }],
  laneHead: [() => laneHead, (v) => { laneHead = v; }],
  score: [() => score, (v) => { score = v; }],
  combo: [() => combo, (v) => { combo = v; }],
  maxCombo: [() => maxCombo, (v) => { maxCombo = v; }],
  displayScore: [() => displayScore, (v) => { displayScore = v; }],
  stats: [() => stats, (v) => { stats = v; }],
  judgedCount: [() => judgedCount, (v) => { judgedCount = v; }],
  perfectStreak: [() => perfectStreak, (v) => { perfectStreak = v; }],
  missCount: [() => missCount, (v) => { missCount = v; }],
  healCount: [() => healCount, (v) => { healCount = v; }],
  scoreMult: [() => scoreMult, (v) => { scoreMult = v; }],
  scoreNorm: [() => scoreNorm, (v) => { scoreNorm = v; }],
  scoreExact: [() => scoreExact, (v) => { scoreExact = v; }],
  shownScoreInt: [() => shownScoreInt, (v) => { shownScoreInt = v; }],
  judgeAnim: [() => judgeAnim, (v) => { judgeAnim = v; }],
  timingAnim: [() => timingAnim, (v) => { timingAnim = v; }],
  bannerAnim: [() => bannerAnim, (v) => { bannerAnim = v; }],
  perfectTilt: [() => perfectTilt, (v) => { perfectTilt = v; }],
  lastPopScore: [() => lastPopScore, (v) => { lastPopScore = v; }],
  lastPopCombo: [() => lastPopCombo, (v) => { lastPopCombo = v; }],
  lastScorePulse: [() => lastScorePulse, (v) => { lastScorePulse = v; }],
  shownCombo: [() => shownCombo, (v) => { shownCombo = v; }],
  pressedLanes: [() => pressedLanes, (v) => { pressedLanes = v; }],
  hfxPool: [() => hfxPool, (v) => { hfxPool = v; }],
  hfxN: [() => hfxN, (v) => { hfxN = v; }],
  hdRevealUntil: [() => hdRevealUntil, (v) => { hdRevealUntil = v; }],
  autoUp: [() => autoUp, (v) => { autoUp = v; }],
  lanePressedState: [() => lanePressedState, (v) => { lanePressedState = v; }],
  laneFlashUntil: [() => laneFlashUntil, (v) => { laneFlashUntil = v; }],
  laneHitUntil: [() => laneHitUntil, (v) => { laneHitUntil = v; }],
  laneHitColor: [() => laneHitColor, (v) => { laneHitColor = v; }],
  beamA: [() => beamA, (v) => { beamA = v; }],
  beamColor: [() => beamColor, (v) => { beamColor = v; }],
  beamG: [() => beamG, (v) => { beamG = v; }],
  beamGC: [() => beamGC, (v) => { beamGC = v; }],
  beamGV: [() => beamGV, (v) => { beamGV = v; }],
  fxRings: [() => fxRings, (v) => { fxRings = v; }],
  fxParts: [() => fxParts, (v) => { fxParts = v; }],
  fxPops: [() => fxPops, (v) => { fxPops = v; }],
  fxFlares: [() => fxFlares, (v) => { fxFlares = v; }],
  // elemen HUD dan canvas milik pemain
  scoreEl: [() => scoreEl, (v) => { scoreEl = v; }],
  comboEl: [() => comboEl, (v) => { comboEl = v; }],
  comboNumEl: [() => comboNumEl, (v) => { comboNumEl = v; }],
  judgementEl: [() => judgementEl, (v) => { judgementEl = v; }],
  timingEl: [() => timingEl, (v) => { timingEl = v; }],
  tierBanner: [() => tierBanner, (v) => { tierBanner = v; }],
  tbTitle: [() => tbTitle, (v) => { tbTitle = v; }],
  tbSub: [() => tbSub, (v) => { tbSub = v; }],
  lifeEl: [() => lifeEl, (v) => { lifeEl = v; }],
  lifeFill: [() => lifeFill, (v) => { lifeFill = v; }],
  missFlash: [() => missFlash, (v) => { missFlash = v; }],
  fieldCv: [() => fieldCv, (v) => { fieldCv = v; }],
  fieldBgCv: [() => fieldBgCv, (v) => { fieldBgCv = v; }],
  bgCtx: [() => bgCtx, (v) => { bgCtx = v; }],
  ctx: [() => ctx, (v) => { ctx = v; }],
};
const VS_KEYS = Object.keys(VS_ACC);

function vsMakePool() {
  const a = [];
  for (let i = 0; i < HFX_MAX; i++) a.push({ k: 0, lane: 0, name: '', signed: 0, combo: 0, burst: false });
  return a;
}
// Nilai awal state permainan satu pemain (tanpa elemen DOM, itu disuplai oleh versus-stage).
function vsFreshState() {
  const z4 = () => [0, 0, 0, 0];
  return {
    queue: [], spawnIdx: 0, active: [], laneQueues: [[], [], [], []], laneHead: [0, 0, 0, 0],
    score: 0, combo: 0, maxCombo: 0, displayScore: 0,
    stats: { PERFECT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 },
    judgedCount: 0, perfectStreak: 0, missCount: 0, healCount: 0,
    scoreMult: 1, scoreNorm: 1, scoreExact: 0, shownScoreInt: -1,
    judgeAnim: null, timingAnim: null, bannerAnim: null, perfectTilt: 1,
    lastPopScore: 0, lastPopCombo: 0, lastScorePulse: 0, shownCombo: -1,
    pressedLanes: new Set(), hfxPool: vsMakePool(), hfxN: 0, hdRevealUntil: 0, autoUp: z4(),
    lanePressedState: [false, false, false, false], laneFlashUntil: z4(), laneHitUntil: z4(),
    laneHitColor: ['#ff6ba6', '#ff6ba6', '#ff6ba6', '#ff6ba6'],
    beamA: z4(), beamColor: ['#ff6ba6', '#ff6ba6', '#ff6ba6', '#ff6ba6'],
    beamG: [null, null, null, null], beamGC: ['', '', '', ''], beamGV: [-1, -1, -1, -1],
    fxRings: [], fxParts: [], fxPops: [], fxFlares: [],
  };
}

// Tukar slot aktif ke pemain i (nilai pemain lama disimpan ke slotnya).
function vsUse(i) {
  if (!VS.on || VS.cur === i) return;
  const from = VS.slots[VS.cur], to = VS.slots[i];
  for (let k = 0; k < VS_KEYS.length; k++) { const n = VS_KEYS[k]; from[n] = VS_ACC[n][0](); }
  for (let k = 0; k < VS_KEYS.length; k++) { const n = VS_KEYS[k]; VS_ACC[n][1](to[n]); }
  VS.cur = i;
}
// Jalankan fn untuk setiap pemain (satu kali saja di mode 1 pemain), lalu kembali ke pemain 1.
function vsEach(fn) {
  if (!VS.on) { fn(0); return; }
  try { for (let i = 0; i < VS.n; i++) { vsUse(i); fn(i); } } finally { vsUse(0); }
}
function vsAs(i, fn) {
  if (!VS.on) { fn(0); return; }
  try { vsUse(i); fn(i); } finally { vsUse(0); }
}
// Pemain yang slotnya sedang aktif sudah gagal (nyawa habis)?
function vsDead() { return VS.on && VS.failed[VS.cur]; }
// Combo tertinggi dari kedua pemain: dipakai efek latar (kelopak, tema, cahaya tier).
function vsAmbientCombo() { return VS.on ? Math.max(combo, VS.slots[1 - VS.cur].combo) : combo; }
// Layar pemain mana yang sedang dibahas; dipakai getaran controller.
function vsSlot() { return VS.on ? VS.cur : 0; }

// Satu fungsi untuk dua cara bermain: dipanggil saat nyawa pemain habis (atau mod SD / PF gagal).
function failNow() {
  if (VS.on) vsFail(); else triggerGameOver();
}

/* ---------------------------- API untuk bundle lain (controller, dll.) ---------------------------- */
window.Versus = {
  on: () => VS.on,
  cfg: () => VS.cfg,
  slot: vsSlot,
  padOf: (p) => vsPadOf(p),
  padFor: () => (VS.on ? vsPadOf(VS.cur) : null),
  padList: vsPadList,
  assigned: vsAssignedPads,
  padLanes: vsPadLanes,
  padDown: (gi, btn, down) => vsPadButton(gi, btn, down),
  releasePads: () => vsReleasePads(),
  available: () => vsAvailable(),
};