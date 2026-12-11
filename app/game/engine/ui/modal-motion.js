/* ==========================================================================
   MODAL MOTION
   --------------------------------------------------------------------------
   Helper animasi modal (Web Animations API) yang dipakai bersama.
   ========================================================================== */

/* ==========================================================================
   MODAL PLAY SONG + HIGH SCORE
   - Semua animasi memakai Web Animations API supaya bisa dibatalkan / dibalik
     dengan mulus, dan punya "continuity":
       kartu lagu  ->  cover terbang ke modal PLAY  ->  cover terbang ke HIGH SCORE
       (dan kebalikannya saat ditutup)
   ========================================================================== */
const mdlEaseOut = 'cubic-bezier(.22, 1, .36, 1)';
const mdlEaseFly = 'cubic-bezier(.3, .8, .25, 1)';
const mdlEaseIn = 'cubic-bezier(.5, 0, .9, .4)';
const mdlEaseSoft = 'cubic-bezier(.4, 0, .12, 1)'; // masuk/keluar modal PLAY: awal lembut, akhir mengalir

function mdlReduced() {
  try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function mdlAnimate(list, el, keyframes, opts) {
  if (!el || !el.animate) return null;
  try { const a = el.animate(keyframes, opts); list.push(a); return a; } catch (e) { return null; }
}
function mdlCancel(list) {
  list.forEach(a => { try { a.cancel(); } catch (e) {  } });
  list.length = 0;
}
function mdlRectOk(r) {
  return !!r && r.width > 8 && r.height > 8 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
}
// Keyframes "terbang": dari kotak `other` (koordinat layar) ke posisi asli elemen `el`.
function mdlFlyKeyframes(el, other) {
  if (!el || !mdlRectOk(other)) return null;
  const to = el.getBoundingClientRect();
  if (!to.width || !to.height) return null;
  const cs = getComputedStyle(el).transform;
  const rest = cs && cs !== 'none' ? cs : '';
  const dx = (other.left + other.width / 2) - (to.left + to.width / 2);
  const dy = (other.top + other.height / 2) - (to.top + to.height / 2);
  const s = Math.max(0.05, other.width / to.width);
  return [
    { transform: `translate(${dx}px, ${dy}px) scale(${s}) ${rest}`.trim() },
    { transform: `translate(0px, 0px) scale(1) ${rest}`.trim() },
  ];
}
function mdlStagger(list, els, from, step, extra) {
  els.forEach((el, i) => {
    if (!el) return;
    mdlAnimate(list, el, [
      { opacity: 0, transform: 'translateY(14px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], Object.assign({ duration: 420, delay: from + i * step, easing: mdlEaseOut, fill: 'backwards' }, extra || {}));
  });
}
