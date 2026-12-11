/* ==========================================================================
   STAGE ELEMENTS
   --------------------------------------------------------------------------
   Elemen DOM panggung permainan: skor, combo, judgement, canvas lintasan,
   efek layar penuh, timing, banner tier, hitung mundur, bar nyawa dan status.
   ========================================================================== */

const scoreEl = document.getElementById('score');
const comboEl = document.getElementById('combo');
const judgementEl = document.getElementById('judgement');

const playfieldEl = document.getElementById('playfield');
const fieldBgCv = document.getElementById('field-bg');
const fieldCv = document.getElementById('field');
const bgCtx = fieldBgCv.getContext('2d');
const ctx = fieldCv.getContext('2d');

const screenFlash = mk('div', 'screen-flash');
const missFlash = mk('div', 'miss-flash');
const tierGlow = mk('div', 'tier-glow');
const beatPulse = mk('div', 'beat-pulse');
const BEAT_PULSE = false;
const SCREEN_FLASH = false;
if (!BEAT_PULSE) beatPulse.style.display = 'none';
if (!SCREEN_FLASH) screenFlash.style.display = 'none';

comboEl.innerHTML = '<span class="combo-num"></span><span class="combo-label">COMBO</span>';
comboEl.className = 'off';
const comboNumEl = comboEl.querySelector('.combo-num');

const timingEl = mk('div', 'timing');

const tierBanner = mk('div', 'tier-banner');
tierBanner.innerHTML = '<div class="tb-title"></div><div class="tb-sub"></div>';
const tbTitle = tierBanner.querySelector('.tb-title');
const tbSub = tierBanner.querySelector('.tb-sub');

const countdownEl = mk('div', 'countdown');

const lifeEl = mk('div', 'life');
lifeEl.innerHTML = '<div id="life-fill"></div>';
const lifeFill = lifeEl.querySelector('#life-fill');

const status = document.createElement('div');
status.style.cssText =
  'position:fixed;bottom:8px;right:8px;color:#0f0;font-family:monospace;' +
  'font-size:10px;z-index:999;white-space:pre;background:rgba(0,0,0,0.7);' +
  'padding:4px 8px;border-radius:6px;line-height:1.4;display:none;';
document.body.appendChild(status);
function setStatus(t) { status.textContent = t; }
