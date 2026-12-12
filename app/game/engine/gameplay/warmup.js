/* ==========================================================================
   WARMUP
   --------------------------------------------------------------------------
   Pemanasan HUD, audio dan efek sebelum lagu mulai (mencegah patah di awal).
   ========================================================================== */

function prewarmHud() {
  const still = (el, tf) => { try { el.animate([{ transform: tf }, { transform: tf }], { duration: 40 }); } catch (e) {  } };
  vsEach(() => {
    still(judgementEl, 'translateX(-50%)'); still(timingEl, 'translateX(-50%)'); still(tierBanner, 'translateX(-50%)');
    still(scoreEl, 'scale(1)'); still(comboEl, 'translateX(-50%) scale(1)');
  });
}
function warmAudio() {
  try {
    ensureAudio();
    const A = audioCtx, t = A.currentTime;
    const comp = A.createDynamicsCompressor();
    comp.connect(A.destination);
    const g = A.createGain(); g.gain.value = 0.00005; g.connect(comp);
    ['sine', 'triangle', 'sawtooth', 'square'].forEach((type) => {
      const o = A.createOscillator(); o.type = type; o.frequency.value = 440; o.connect(g); o.start(t); o.stop(t + 0.03);
    });
    uTone(440, { vol: 0.00011, dur: 0.03, type: 'triangle', lp: 3000 });
    uNoise({ vol: 0.0002, dur: 0.02, type: 'highpass', from: 4500 });
    setTimeout(() => { try { comp.disconnect(); g.disconnect(); } catch (e) {  } }, 400);
  } catch (e) {  }
}
let warmFxPending = false;
function warmFx() {
  if (mode !== 'starting' || fxLite()) return;
  try {
    vsEach(() => {
      spawnShockwave(1, 'perfect', 2); spawnShockwave(2, 'great', 2);
      spawnParticles(1, 'perfect', 8); spawnParticles(2, 'great', 6); spawnParticles(3, 'good', 4);
      spawnFlare(1, 'PERFECT'); spawnFlare(2, 'GREAT');
      releaseFx();
    });
  } catch (e) {  }
  warmFxPending = true;
}
function warmFxDraw() {
  const F = FIELD, c = ctx;
  if (!F.W || !c) return;
  try {
    c.save();
    c.setTransform(F.dpr, 0, 0, F.dpr, 0, 0);
    c.globalAlpha = 0.003;
    const x = laneX(1, 1), y = F.hitY;
    c.strokeStyle = '#ffffff'; c.lineWidth = 3.5;
    rr(c, x - F.noteW * 0.9, y - F.recH, F.noteW * 1.8, F.recH * 2, F.recH * 0.8); c.stroke();
    [fxColor('perfect'), fxColor('great'), fxColor('good'), '#ffffff'].forEach((col) => {
      c.drawImage(particleSprite(col, false), x - 8, y - 8, 16, 16);
      c.drawImage(particleSprite(col, true), x - 8, y - 8, 16, 16);
    });
    if (FLARE_SPR.perfect) {
      c.globalCompositeOperation = 'lighter';
      const sz = F.noteW;
      c.drawImage(FLARE_SPR.col, x - sz / 4, y - sz, sz / 2, sz);
      c.drawImage(FLARE_SPR.perfect, x - sz / 2, y - sz * 0.35, sz, sz * 0.7);
      c.drawImage(FLARE_SPR.great, x - sz / 2, y - sz * 0.35, sz, sz * 0.7);
      if (FLARE_SPR.core) c.drawImage(FLARE_SPR.core, x - sz / 2, y - sz * 0.35, sz, sz * 0.7);
      c.globalCompositeOperation = 'source-over';
    }
    const sp = NOTE_SPR[(TH && TH.byLane) ? 1 : tierVariant()];
    if (sp) c.drawImage(sp.cv, x - sp.w / 2, y - sp.h / 2, sp.w, sp.h);
    c.restore();
  } catch (e) { try { c.restore(); } catch (e2) {  } }
}
