/* ==========================================================================
   OPTIONS STORE
   --------------------------------------------------------------------------
   Pengaturan pemain (volume, getaran, grafis, kecepatan, tombol) yang disimpan
   di localStorage, peta tombol ke lajur dan getaran (buzz).
   ========================================================================== */

function buzz(ms) {
  if (!navigator.vibrate || !OPT.vib) return;
  const t = performance.now();
  if (t - lastBuzz < 80) return;
  lastBuzz = t;
  navigator.vibrate(ms);
}
const OPT_KEY = 'jeketi.options';
const OPT = { music: 1, sfx: 1, vib: true, gfx: GFX_DEFAULT, speed: SPEED_DEFAULT, extra: 0, skipPack: false, showKeys: false, keys: DEFAULT_KEYS.slice() };
const EXTRA_MAX = 10, EXTRA_STEP = 0.5;
function effSpeed() { return OPT.speed + (OPT.speed >= SPEED_MAX ? OPT.extra : 0); }
try {
  const o = JSON.parse(localStorage.getItem(OPT_KEY) || '{}');
  if (typeof o.music === 'number') OPT.music = Math.max(0, Math.min(1, o.music));
  if (typeof o.sfx === 'number') OPT.sfx = Math.max(0, Math.min(1, o.sfx));
  if (typeof o.vib === 'boolean') OPT.vib = o.vib;
  if (typeof o.skipPack === 'boolean') OPT.skipPack = o.skipPack;
  if (typeof o.showKeys === 'boolean') OPT.showKeys = o.showKeys;
  if (Array.isArray(o.keys) && o.keys.length === 4 && o.keys.every((k) => typeof k === 'string' && k && RESERVED_KEYS.indexOf(k) < 0) && new Set(o.keys).size === 4) OPT.keys = o.keys.slice();
  if (o.gfxReset === GFX_RESET_VER && typeof o.gfx === 'boolean') OPT.gfx = o.gfx;
  if (typeof o.extra === 'number' && isFinite(o.extra)) OPT.extra = Math.max(0, Math.min(EXTRA_MAX, Math.round(o.extra / EXTRA_STEP) * EXTRA_STEP));
  if (o.speedReset === SPEED_RESET_VER && typeof o.speed === 'number' && isFinite(o.speed)) {
    const sp = o.speedScale === SPEED_SCALE ? o.speed : (o.speed - 2) / 1.6;
    OPT.speed = Math.max(SPEED_MIN, Math.min(SPEED_MAX, Math.round(sp / SPEED_STEP) * SPEED_STEP));
  }
} catch (e) {  }
APPROACH_TIME = approachFor(effSpeed());
function rebuildKeyMap() { KEY_TO_LANE = {}; OPT.keys.forEach((code, i) => { KEY_TO_LANE[code] = i; }); }
rebuildKeyMap();
function keyLabel(code) {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return 'N' + code.slice(6);
  const names = { Space: 'SPACE', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', ArrowUp: '\u2191', ArrowDown: '\u2193', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL', AltLeft: 'L-ALT', AltRight: 'R-ALT' };
  return names[code] || code.replace(/^(Numpad|Arrow)/, '').toUpperCase();
}
function saveOpt() { try { localStorage.setItem(OPT_KEY, JSON.stringify(Object.assign({ speedScale: SPEED_SCALE, speedReset: SPEED_RESET_VER, gfxReset: GFX_RESET_VER }, OPT))); } catch (e) {  } }