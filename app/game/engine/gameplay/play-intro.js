/* ==========================================================================
   PLAY INTRO
   --------------------------------------------------------------------------
   Animasi pembuka sebelum note turun dan indikator LOADING.
   ========================================================================== */

const INTRO_LANES_MS = 1000;
const INTRO_HUD_MS = 1000;
const INTRO_NOTES_AT = 400;
const INTRO_NOTES_MS = 600;
const INTRO_MAX_WAIT_MS = 8000;
const INTRO_NO_PROGRESS_MS = 1500;
let introT0 = 0;
let introNoteK = 1;
let startArm = null;
const START_ARM_MAX_MS = 600;

// Gaya body.intro-hud ada di app/styles/gameplay/play-intro.css

const introLoadingEl = mk('div', 'intro-loading');
introLoadingEl.style.cssText =
  'position:fixed;left:0;right:0;top:46%;text-align:center;z-index:60;pointer-events:none;display:none;' +
  'font:900 28px/1.2 system-ui,sans-serif;letter-spacing:.2em;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7);';
introLoadingEl.textContent = 'LOADING…';

function runIntro(token, done) {
  const alive = () => token === playToken && mode === 'starting';
  introT0 = performance.now();

  if (playfieldEl.animate) {
    const slide = reduceMotion ? [] : [{ transform: 'translateY(36px)' }, { transform: 'translateY(0)' }];
    const panes = VS.on ? [playfieldEl, VS.pane2] : [playfieldEl];
    panes.forEach((pf) => pf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' }));
    if (slide.length) for (const cv of fieldCanvases()) cv.animate(slide, { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  setTimeout(() => {
    if (!alive()) return;
    document.body.classList.add('intro-hud-in');
    document.body.classList.remove('intro-hud');
    setTimeout(() => document.body.classList.remove('intro-hud-in'), 800);
  }, INTRO_LANES_MS);

  setTimeout(() => {
    if (!alive()) return;
    const t0 = performance.now();
    const poll = () => {
      if (!alive()) return;
      const waited = performance.now() - t0;
      let ok = true;
      try {
        ok = music.readyState >= 3;
        if (!ok && waited > INTRO_NO_PROGRESS_MS && !(music.buffered && music.buffered.length)) ok = true;
      } catch (e) { ok = true; }
      if (ok || waited > INTRO_MAX_WAIT_MS) { introLoadingEl.style.display = 'none'; done(); return; }
      if (waited > 300) introLoadingEl.style.display = 'block';
      setTimeout(poll, 150);
    };
    poll();
  }, INTRO_LANES_MS + INTRO_HUD_MS);
}
