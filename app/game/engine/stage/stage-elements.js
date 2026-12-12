/* ==========================================================================
   STAGE ELEMENTS
   --------------------------------------------------------------------------
   Elemen DOM panggung permainan: skor, combo, judgement, canvas lintasan,
   efek layar penuh, timing, banner tier, hitung mundur, bar nyawa dan status.
   ========================================================================== */

let scoreEl = document.getElementById('score');
let comboEl = document.getElementById('combo');
let judgementEl = document.getElementById('judgement');

const playfieldEl = document.getElementById('playfield');
let fieldBgCv = document.getElementById('field-bg');
let fieldCv = document.getElementById('field');
let bgCtx = fieldBgCv.getContext('2d');
let ctx = fieldCv.getContext('2d');

const screenFlash = mk('div', 'screen-flash');
let missFlash = mk('div', 'miss-flash');
const tierGlow = mk('div', 'tier-glow');
const beatPulse = mk('div', 'beat-pulse');
const BEAT_PULSE = false;
const SCREEN_FLASH = false;
if (!BEAT_PULSE) beatPulse.style.display = 'none';
if (!SCREEN_FLASH) screenFlash.style.display = 'none';

comboEl.innerHTML = '<span class="combo-num"></span><span class="combo-label">COMBO</span>';
comboEl.className = 'off';
let comboNumEl = comboEl.querySelector('.combo-num');

let timingEl = mk('div', 'timing');

let tierBanner = mk('div', 'tier-banner');
tierBanner.innerHTML = '<div class="tb-title"></div><div class="tb-sub"></div>';
let tbTitle = tierBanner.querySelector('.tb-title');
let tbSub = tierBanner.querySelector('.tb-sub');

const countdownEl = mk('div', 'countdown');

let lifeEl = mk('div', 'life');
lifeEl.innerHTML = '<div id="life-fill"></div>';
let lifeFill = lifeEl.querySelector('#life-fill');

const status = document.createElement('div');
status.style.cssText =
  'position:fixed;bottom:8px;right:8px;color:#0f0;font-family:monospace;' +
  'font-size:10px;z-index:999;white-space:pre;background:rgba(0,0,0,0.7);' +
  'padding:4px 8px;border-radius:6px;line-height:1.4;display:none;';
document.body.appendChild(status);
function setStatus(t) { status.textContent = t; }
