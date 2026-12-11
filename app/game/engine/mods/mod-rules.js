/* ==========================================================================
   MOD RULES (GAMEPLAY)
   --------------------------------------------------------------------------
   Penerapan mod pada permainan: kecepatan lagu, jendela penilaian, acak lajur,
   batas miss, gagal otomatis dan Autoplay. Panel mod ada di features/mods.
   ========================================================================== */

/* MODS (lihat features/mods/mods.js). RUN_MODS = mod yang dipakai pada run ini (di-snapshot saat startPlayback,
   jadi tidak berubah di tengah lagu). PLAY_RATE = kecepatan lagu (Half Time 0.75, Double Time / Nightcore 1.5, selain itu 1).
   MOD_LANE_MAP = pemetaan lajur chart -> lajur layar (Mirror / Random), HD_REVEAL_UNTIL = Hidden: note terlihat lagi sampai waktu ini (setelah MISS). */
let RUN_MODS = { auto: false, nf: false, sd: false, pf: false, ez: false, hr: false, hd: false, fl: false, ht: false, dt: false, nc: false, mr: false, rd: false };
let PLAY_RATE = 1;
let MOD_LANE_MAP = [0, 1, 2, 3];
let hdRevealUntil = 0;
const autoUp = [0, 0, 0, 0];   // Autoplay: kapan efek tombol lajur dilepas (Infinity = sedang menahan hold)

/* ---------------------------- MODS: helper gameplay ---------------------------- */
// Kecepatan lagu (Double Time). defaultPlaybackRate ikut diset karena browser mereset playbackRate
// ke nilai default setiap kali `src` diganti. Pitch dijaga supaya lagunya cepat, bukan cempreng.
function applyPlayRate() {
  try {
    music.defaultPlaybackRate = PLAY_RATE;
    music.playbackRate = PLAY_RATE;
    // Nightcore: pitch ikut naik. Mod kecepatan lain (dan kecepatan normal) menjaga pitch.
    const keepPitch = !(RUN_MODS.nc && PLAY_RATE !== 1);
    if ('preservesPitch' in music) music.preservesPitch = keepPitch;
    else if ('webkitPreservesPitch' in music) music.webkitPreservesPitch = keepPitch;
    else if ('mozPreservesPitch' in music) music.mozPreservesPitch = keepPitch;
  } catch (e) {  }
}

// Easy / Hard Rock: skala jendela hit. Dipanggil sekali di startPlayback (setelah RUN_MODS di-snapshot).
function applyHitWindows() {
  const T = window.Mods && Mods.TUNE;
  const k = !T ? 1 : RUN_MODS.ez ? T.EZ_WINDOW : RUN_MODS.hr ? T.HR_WINDOW : 1;
  for (const key in HIT_WINDOWS_BASE) HIT_WINDOWS[key] = Math.round(HIT_WINDOWS_BASE[key] * k);
  MAX_WINDOW = HIT_WINDOWS.BAD;
}

// Mirror / Random: pemetaan lajur chart -> lajur layar. Random diacak ulang setiap run, tapi tetap sama sepanjang lagu.
function buildLaneMap() {
  let m = [0, 1, 2, 3];
  if (RUN_MODS.mr) m = [3, 2, 1, 0];
  else if (RUN_MODS.rd) {
    do {
      m = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = m[i]; m[i] = m[j]; m[j] = t;
      }
    } while (m[0] === 0 && m[1] === 1 && m[2] === 2 && m[3] === 3);   // jangan sampai hasilnya sama dengan aslinya
  }
  MOD_LANE_MAP = m;
}

// Life (batas miss) mengikuti Easy / Hard Rock.
function modMissLimit(base) {
  const T = window.Mods && Mods.TUNE;
  if (!T) return base;
  if (RUN_MODS.ez) return Math.max(1, Math.round(base * T.EZ_LIFE));
  if (RUN_MODS.hr) return Math.max(5, Math.round(base * T.HR_LIFE));
  return base;
}

// Gagal di tengah lagu (mod PERFECT): tampilkan dulu judgement terakhir, lalu Game Over.
function failRun() {
  if (mode !== 'playing') return;
  try { flushHitFx(); } catch (e) {  }
  triggerGameOver();
}

// Dipanggil setiap kali ada MISS (note terlewat / hold terlepas).
function missFailCheck() {
  if (mode !== 'playing') return;
  if (RUN_MODS.auto) return;
  if (RUN_MODS.sd || RUN_MODS.pf) { triggerGameOver(); return; }
  if (RUN_MODS.nf) return;
  if (missCount >= missLimit) triggerGameOver();
}

// Autoplay: tekan note dengan selisih waktu 0 ms (selalu PERFECT, tidak bergantung frame rate).
function autoPress(lane, ms) {
  setLanePressed(lane, true);
  autoUp[lane] = ms === Infinity ? Infinity : performance.now() + ms;
}
function autoHit(n) {
  if (n.judged || n.holding) return;
  if (n.dur > 0) { startHold(n, 0, 0); autoPress(n.lane, Infinity); }
  else { judgeTap(n, 0); autoPress(n.lane, 90); }
}
function autoRelease() {
  const t = performance.now();
  for (let i = 0; i < 4; i++) {
    if (autoUp[i] && autoUp[i] <= t) { autoUp[i] = 0; setLanePressed(i, false); }
  }
}
