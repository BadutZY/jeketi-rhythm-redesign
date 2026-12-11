/* ==========================================================================
   SONG CAROUSEL
   --------------------------------------------------------------------------
   Mesin gulir kartu lagu: animasi halus, fokus kartu tengah, roda mouse,
   geser jari dan drag mouse.
   ========================================================================== */

let carouselSettle = null, lastWheelStep = 0;

function carouselCards() {
  return Array.from(songGrid.querySelectorAll('.song-card'));
}

function cardTargetLeft(card) {
  return card.offsetLeft + card.offsetWidth / 2 - songGrid.clientWidth / 2;
}

const maxScrollLeft = () => Math.max(0, songGrid.scrollWidth - songGrid.clientWidth);

/* ------------------------------------------------------------------ *
 *  Mesin scroll carousel (satu-satunya yang menggerakkan scrollLeft  *
 *  untuk mouse / wheel / keyboard / klik).                            *
 *  Memakai critically-damped spring (smooth damp) berbasis waktu:     *
 *  - kecepatan selalu kontinu (tidak ada start-stop / patah)          *
 *  - tidak tergantung frame-rate (60/120/144Hz sama halusnya)         *
 *  - scroll-snap dimatikan selama bergerak sehingga tidak ada lompatan*
 * ------------------------------------------------------------------ */
const eng = { raf: 0, t: 0, pos: 0, vel: 0, target: 0, st: 0.16, snapping: false, sel: true, held: false };
const SM = reduceMotion ? 0.02 : 1;

function smoothDamp(cur, target, vel, smoothTime, dt) {
  const omega = 2 / Math.max(0.0001, smoothTime), x = omega * dt;
  const ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (vel + omega * change) * dt;
  return { v: (vel - omega * temp) * ex, p: target + (change + temp) * ex };
}

function engineStop() {
  if (eng.raf) cancelAnimationFrame(eng.raf);
  eng.raf = 0; eng.vel = 0; eng.held = false;
}

function engineKick() {
  if (eng.raf) return;
  eng.t = performance.now();
  eng.raf = requestAnimationFrame(engineStep);
}

function engineBegin() {
  if (!eng.raf) { eng.pos = songGrid.scrollLeft; eng.vel = 0; }
  songGrid.style.scrollSnapType = 'none';
}

function nearestCenterLeft(pos) {
  const g = getFocusGeo();
  if (!g || !g.mid.length) return pos;
  const mid = pos + g.cw / 2, n = g.mid.length;
  let lo = 0, hi = n - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (g.mid[m] < mid) lo = m + 1; else hi = m; }
  if (lo > 0 && mid - g.mid[lo - 1] <= g.mid[lo] - mid) lo--;
  return Math.max(0, Math.min(maxScrollLeft(), g.mid[lo] - g.cw / 2));
}

function engineWrite(p) {
  songGrid.scrollLeft = p;
  engNear = updateCarouselFocus(p);
}
let engNear = null;

function engineStep(now) {
  eng.raf = 0;
  const dt = Math.min(0.05, Math.max(0.001, (now - eng.t) / 1000));
  eng.t = now;
  const r = smoothDamp(eng.pos, eng.target, eng.vel, eng.st * SM, dt);
  eng.pos = r.p; eng.vel = r.v;
  const max = maxScrollLeft();
  if (eng.pos < 0) { eng.pos = 0; if (eng.vel < 0) eng.vel = 0; }
  else if (eng.pos > max) { eng.pos = max; if (eng.vel > 0) eng.vel = 0; }
  const dist = Math.abs(eng.target - eng.pos);

  if (dist < 0.25 && Math.abs(eng.vel) < 10) {
    eng.pos = eng.target; eng.vel = 0;
    engineWrite(eng.pos);
    engineEnd();
    return;
  }
  engineWrite(eng.pos);
  if (eng.snapping && !eng.sel && dist < 14 && engNear && engNear._song) {
    eng.sel = true;
    wheelBrowsing = false;
    selectCard(engNear, engNear._song);
  }
  eng.raf = requestAnimationFrame(engineStep);
}

function engineEnd() {
  wheelBrowsing = false;
  songGrid.style.scrollSnapType = '';
  const near = updateCarouselFocus(eng.pos);
  engNear = near;
  if (!eng.sel && near && near._song) {
    eng.sel = true;
    selectCard(near, near._song);
  }
}

function engineAbort() {
  const was = !!eng.raf || wheelBrowsing;
  engineStop();
  if (was) { wheelBrowsing = false; songGrid.style.scrollSnapType = ''; }
}

function engineGoTo(left, st, snapping, needSelect) {
  engineBegin();
  eng.target = Math.max(0, Math.min(maxScrollLeft(), left));
  eng.st = st;
  eng.snapping = snapping;
  eng.sel = !needSelect;
  engineKick();
}

function centerCard(card, smooth) {
  const left = Math.max(0, cardTargetLeft(card));
  if (smooth && !reduceMotion) {
    engineGoTo(left, 0.17, false, false);
    return;
  }
  engineAbort();
  songGrid.scrollTo({ left, behavior: 'auto' });
  updateCarouselFocus(left);
}

let focusGeo = null, focusActive = [];
let lastTickCard = null;
const invalidateFocusGeo = () => { focusGeo = null; };
if ('ResizeObserver' in window) new ResizeObserver(() => { invalidateFocusGeo(); if (songGrid.clientWidth) updateCarouselFocus(); }).observe(songGrid);
if ('MutationObserver' in window) new MutationObserver(invalidateFocusGeo).observe(songGrid, { childList: true });
function getFocusGeo() {
  if (focusGeo) return focusGeo;
  if (!songGrid.clientWidth) return null;
  const cards = carouselCards();
  focusGeo = { cards, cw: songGrid.clientWidth, mid: cards.map(c => c.offsetLeft + c.offsetWidth / 2), w: cards.map(c => c.offsetWidth) };
  return focusGeo;
}
function updateCarouselFocus(pos) {
  const g = getFocusGeo();
  if (!g || !g.cards.length) return null;
  const n = g.mid.length, mid = (pos === undefined ? songGrid.scrollLeft : pos) + g.cw / 2;
  let lo = 0, hi = n - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (g.mid[m] < mid) lo = m + 1; else hi = m; }
  if (lo > 0 && mid - g.mid[lo - 1] <= g.mid[lo] - mid) lo--;
  const next = [];
  for (let i = Math.max(0, lo - 2); i <= Math.min(n - 1, lo + 2); i++) {
    const c = g.cards[i], f = Math.max(0, 1 - Math.abs(g.mid[i] - mid) / (g.w[i] * 1.15)).toFixed(2);
    if (c._f !== f) { c._f = f; c.style.setProperty('--f', f); }
    next.push(c);
  }
  for (const c of focusActive) if (next.indexOf(c) < 0 && c._f !== '0.00') { c._f = '0.00'; c.style.setProperty('--f', '0.00'); }
  focusActive = next;
  return g.cards[lo];
}
let scrollIdle = 0, lastScrollAt = 0;
function scrollIdleCheck() {
  const rest = 240 - (performance.now() - lastScrollAt);
  if (rest > 8) { scrollIdle = setTimeout(scrollIdleCheck, rest); return; }
  scrollIdle = 0;
  document.body.classList.remove('carousel-scrolling');
}
function markScrolling() {
  lastScrollAt = performance.now();
  if (scrollIdle) return;
  document.body.classList.add('carousel-scrolling');
  scrollIdle = setTimeout(scrollIdleCheck, 240);
}

let carouselDown = false;
function settleCarousel() {
  if (wheelBrowsing || eng.raf || carouselDown || mouseDrag) return;
  const near = updateCarouselFocus();
  if (near && near !== selectedCardEl && near._song) selectCard(near, near._song);
}

function stepCarousel(dir) {
  const cards = carouselCards();
  if (!cards.length) return;
  let i = cards.indexOf(selectedCardEl);
  if (i < 0) i = 0;
  const next = cards[Math.max(0, Math.min(cards.length - 1, i + dir))];
  if (next === selectedCardEl) return;
  selectCard(next, next._song);
  centerCard(next, true);
}

function initCarousel() {
  const cards = carouselCards();
  if (!cards.length) return;
  lastTickCard = null;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (menuScreen.style.display === 'none') return;
    const target = cards.find(c => c.dataset.songId === lastPlayedId) || cards[0];
    centerCard(target, false);
    updateCarouselFocus();
    selectCard(target, target._song, true);
  }));
}

songGrid.addEventListener('pointerdown', markScrolling, { passive: true });
songGrid.addEventListener('scroll', () => {
  markScrolling();
  const near = eng.raf || mouseDrag ? engNear : updateCarouselFocus();
  if (near && near !== lastTickCard) {
    if (lastTickCard) buzz(6);
    lastTickCard = near;
  }
  clearTimeout(carouselSettle);
  carouselSettle = setTimeout(settleCarousel, 110);
}, { passive: true });

songGrid.addEventListener('touchstart', () => { carouselDown = true; engineAbort(); }, { passive: true });
const carouselLift = () => { carouselDown = false; clearTimeout(carouselSettle); carouselSettle = setTimeout(settleCarousel, 110); };
songGrid.addEventListener('touchend', carouselLift, { passive: true });
songGrid.addEventListener('touchcancel', carouselLift, { passive: true });

const isPCBrowser = () => !(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const WHEEL_SPEED = 1.4;
const WHEEL_IDLE_MS = 120;
let wheelBrowsing = false, wheelTimer = 0;

function beginBrowse() {
  if (wheelBrowsing) return;
  wheelBrowsing = true;
  songGrid.style.scrollSnapType = 'none';
  document.querySelectorAll('.song-card.selected').forEach(c => deselectCard(c));
  clearTimeout(previewDelay);
  stopPreview();
}

function wheelSnap() {
  wheelTimer = 0;
  if (mouseDrag && mouseDrag.on) return;
  engineGoTo(nearestCenterLeft(eng.target), 0.15, true, true);
}

songGrid.addEventListener('wheel', (e) => {
  let d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (!d) return;
  e.preventDefault();
  markScrolling();

  if (isPCBrowser()) {
    if (e.deltaMode === 1) d *= 16; else if (e.deltaMode === 2) d *= songGrid.clientWidth;
    beginBrowse();
    const base = (eng.raf && !eng.snapping) ? eng.target : (eng.raf ? eng.pos : songGrid.scrollLeft);
    engineBegin();
    eng.target = Math.max(0, Math.min(maxScrollLeft(), base + d * WHEEL_SPEED));
    eng.st = 0.1;
    eng.snapping = false;
    eng.sel = true;
    engineKick();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(wheelSnap, WHEEL_IDLE_MS);
    return;
  }

  const t = performance.now();
  if (t - lastWheelStep < 160) return;
  lastWheelStep = t;
  stepCarousel(d > 0 ? 1 : -1);
}, { passive: false });

const DRAG_START_PX = 6;
const DRAG_PROJECT_S = 0.2;
const DRAG_MAX_V = 7000;
let mouseDrag = null;
songGrid.addEventListener('dragstart', (e) => e.preventDefault());
songGrid.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.card-play-btn')) return;
  const held = !!eng.raf;
  if (held) {
    if (eng.raf) cancelAnimationFrame(eng.raf);
    eng.raf = 0; eng.vel = 0;
  }
  clearTimeout(wheelTimer); wheelTimer = 0;
  mouseDrag = { id: e.pointerId, x0: e.clientX, left0: songGrid.scrollLeft, on: false, samples: [[e.timeStamp, e.clientX]], max: 0, cx: e.clientX, raf: 0, held };
});
songGrid.addEventListener('pointermove', (e) => {
  const d = mouseDrag;
  if (!d || e.pointerId !== d.id) return;
  if (!d.on) {
    if (Math.abs(e.clientX - d.x0) < DRAG_START_PX) return;
    d.on = true;
    d.left0 = songGrid.scrollLeft; d.x0 = e.clientX;
    d.max = maxScrollLeft();
    beginBrowse();
    try { songGrid.setPointerCapture(e.pointerId); } catch (err) {  }
    songGrid.classList.add('dragging');
    markScrolling();
  }
  d.cx = e.clientX;
  if (!d.raf) d.raf = requestAnimationFrame(() => { d.raf = 0; applyDrag(d); });
  d.samples.push([e.timeStamp, e.clientX]);
  while (d.samples.length > 2 && e.timeStamp - d.samples[0][0] > 100) d.samples.shift();
});
function applyDrag(d) {
  const p = Math.max(0, Math.min(d.max, d.left0 - (d.cx - d.x0)));
  eng.pos = p;
  songGrid.scrollLeft = p;
  engNear = updateCarouselFocus(p);
}
function endMouseDrag(e) {
  const d = mouseDrag;
  if (!d || e.pointerId !== d.id) return;
  if (!d.on) {
    mouseDrag = null;
    if (d.held) {
      eng.pos = songGrid.scrollLeft;
      eng.snapping = true; eng.sel = false; eng.st = 0.15;
      eng.target = nearestCenterLeft(eng.pos);
      engineKick();
    }
    return;
  }
  if (d.raf) { cancelAnimationFrame(d.raf); d.raf = 0; }
  applyDrag(d);
  mouseDrag = null;
  try { songGrid.releasePointerCapture(e.pointerId); } catch (err) {  }
  songGrid.classList.remove('dragging');
  const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  songGrid.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => songGrid.removeEventListener('click', swallow, true), 0);
  const a = d.samples[0], b = d.samples[d.samples.length - 1];
  let v = b[0] > a[0] && e.type === 'pointerup' ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;
  v = Math.max(-DRAG_MAX_V, Math.min(DRAG_MAX_V, -v));
  if (performance.now() - b[0] > 90) v = 0;
  engineBegin();
  eng.pos = songGrid.scrollLeft;
  eng.vel = v;
  eng.target = nearestCenterLeft(eng.pos + v * DRAG_PROJECT_S);
  eng.st = 0.2;
  eng.snapping = true;
  eng.sel = false;
  engineKick();
}
songGrid.addEventListener('pointerup', endMouseDrag);
songGrid.addEventListener('pointercancel', endMouseDrag);

window.addEventListener('resize', () => {
  if (menuScreen.style.display === 'none') return;
  invalidateFocusGeo();
  if (selectedCardEl) centerCard(selectedCardEl, false);
  updateCarouselFocus();
});