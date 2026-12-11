/* ==========================================================================
   ENVIRONMENT
   --------------------------------------------------------------------------
   Deteksi perangkat dan referensi elemen layar utama yang dipakai bersama.
   reduceMotion, HAS_TRANSLATE, COARSE, PHONE_FX, IS_IOS, mk(), elemen layar judul / pilih lagu.
   ========================================================================== */

if (window.__applyViewport) window.__applyViewport();

const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const HAS_TRANSLATE = !!(window.CSS && CSS.supports && CSS.supports('translate', '0 0'));

function mk(tag, id, parent) {
  const el = document.createElement(tag);
  if (id) el.id = id;
  (parent || document.body).appendChild(el);
  return el;
}

const game = document.getElementById('game');
const mainMenuScreen = document.getElementById('main-menu-screen');
const menuScreen = document.getElementById('menu-screen');
const songGrid = document.getElementById('song-grid');
const playBtn = document.getElementById('play-btn');
const backToMainBtn = document.getElementById('back-to-main-btn');

const COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const PHONE_FX = COARSE && !(window.matchMedia && window.matchMedia('(any-pointer: fine)').matches);

const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
