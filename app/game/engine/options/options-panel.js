/* ==========================================================================
   OPTIONS PANEL
   --------------------------------------------------------------------------
   Panel OPTION: tab, slider, toggle, preview kecepatan dan pengaturan tombol.
   ========================================================================== */

const OI = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + d + '"/></svg>';
const OPT_ICONS = {
  gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  volume: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  bolt: 'M7 2v11h3v9l7-12h-4l4-8z',
  rocket: 'M13 2.05v3.03c3.39.49 6 3.39 6 6.92 0 .9-.18 1.75-.48 2.54l2.6 1.53c.56-1.24.88-2.62.88-4.07 0-5.18-3.95-9.45-9-9.95zM12 19c-3.87 0-7-3.13-7-7 0-3.53 2.61-6.43 6-6.92V2.05c-5.06.5-9 4.76-9 9.95 0 5.52 4.47 10 9.99 10 3.31 0 6.24-1.61 8.06-4.09l-2.6-1.53A6.95 6.95 0 0 1 12 19z',
  vib: 'M0 15h2V9H0v6zm3 2h2V7H3v10zm19-8v6h2V9h-2zm-3 8h2V7h-2v10zM16.5 3h-9C6.67 3 6 3.67 6 4.5v15c0 .83.67 1.5 1.5 1.5h9c.83 0 1.5-.67 1.5-1.5v-15c0-.83-.67-1.5-1.5-1.5zM16 19H8V5h8v14z',
  kb: 'M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z',
  skip: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  save: 'M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z',
  down: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  up: 'M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z',
};
/* ==========================================================================
   MENU OPTION
   Jendela pengaturan bertab (AUDIO / GAMEPLAY / CONTROLS / DISPLAY / SAVE DATA).
   Animasi buka/tutup murni CSS transition (lihat app/styles/options/options-panel.css) sehingga
   bisa berbalik mulus kalau ditekan di tengah jalan. Kartu "tumbuh" dari tombol
   OPTION dan menyusut kembali ke tombol itu saat ditutup.
   ========================================================================== */
const OPT_TABS = [
  { id: 'audio', label: 'AUDIO', color: '#ff6ba6', ico: OI(OPT_ICONS.volume) },
  { id: 'play', label: 'GAMEPLAY', color: '#4aa8e8', ico: OI(OPT_ICONS.bolt) },
  { id: 'keys', label: 'CONTROLS', color: '#ff9a3c', ico: OI(OPT_ICONS.kb), pcOnly: true },
  { id: 'look', label: 'DISPLAY', color: '#2fb457', ico: Icon.svg('sparkle') },
  { id: 'data', label: 'SAVE DATA', color: '#8f7be0', ico: OI(OPT_ICONS.save) },
];
const optTabsDef = OPT_TABS.filter((t) => !(t.pcOnly && PHONE_FX));
const optionEl = document.createElement('div');
optionEl.id = 'option-overlay';
optionEl.innerHTML = `
  <div class="opt-backdrop"></div>
  <div class="opt-card" role="dialog" aria-modal="true" aria-labelledby="opt-title">
    <div class="opt-bg"></div>
    <button type="button" class="opt-x" aria-label="Close">${Icon.svg('close')}</button>
    <div class="opt-head">
      <span class="opt-gear">${OI(OPT_ICONS.gear)}</span>
      <div class="opt-head-t"><div class="opt-title" id="opt-title">OPTION</div><div class="opt-sub">Tune the game to your style</div></div>
    </div>
    <div class="opt-main">
      <nav class="opt-side" aria-label="Option sections">
        <div class="opt-tablist" role="tablist" aria-orientation="vertical">
          ${optTabsDef.map((t, i) => `<button type="button" class="opt-tab" role="tab" id="opt-tab-${t.id}" data-tab="${t.id}" aria-controls="opt-pane-${t.id}" aria-selected="${i === 0 ? 'true' : 'false'}" tabindex="${i === 0 ? 0 : -1}" style="--tc:${t.color};--i:${i}"><span class="opt-tab-ic">${t.ico}</span><span class="opt-tab-t">${t.label}</span></button>`).join('')}
          <i class="opt-ind" aria-hidden="true"></i>
        </div>
        <div class="opt-side-tip">ESC to close</div>
      </nav>
      <div class="opt-panes">

        <section class="opt-pane" id="opt-pane-audio" data-pane="audio" role="tabpanel" aria-labelledby="opt-tab-audio" style="--pc:#ff6ba6">
          <header class="opt-pane-h" style="--k:0"><b>AUDIO</b><span>Set how loud the music and sound effects are.</span></header>
          <div class="opt-set opt-slider" style="--k:1;--ic:#ff8fb0">
            <span class="opt-ico">${Icon.svg('note')}</span>
            <div class="opt-txt"><label class="opt-label" for="opt-music">Music</label><span class="opt-desc">Background music volume</span></div>
            <output class="opt-val" id="opt-music-v" for="opt-music"></output>
            <input id="opt-music" type="range" min="0" max="100" step="5">
          </div>
          <div class="opt-set opt-slider" style="--k:2;--ic:#ffb84a">
            <span class="opt-ico">${OI(OPT_ICONS.volume)}</span>
            <div class="opt-txt"><label class="opt-label" for="opt-sfx">Effects</label><span class="opt-desc">Hit sounds and button sounds</span></div>
            <output class="opt-val" id="opt-sfx-v" for="opt-sfx"></output>
            <input id="opt-sfx" type="range" min="0" max="100" step="5">
          </div>
        </section>

        <section class="opt-pane" id="opt-pane-play" data-pane="play" role="tabpanel" aria-labelledby="opt-tab-play" style="--pc:#4aa8e8">
          <header class="opt-pane-h" style="--k:0"><b>GAMEPLAY</b><span>How fast the notes fall. Timing and score stay the same.</span></header>
          <div class="opt-set opt-slider" style="--k:1;--ic:#6cc4ff">
            <span class="opt-ico">${OI(OPT_ICONS.bolt)}</span>
            <div class="opt-txt"><label class="opt-label" for="opt-speed">Note Speed</label><span class="opt-desc">Higher = notes fall faster</span></div>
            <output class="opt-val" id="opt-speed-v" for="opt-speed"></output>
            <input id="opt-speed" type="range" min="${SPEED_MIN}" max="${SPEED_MAX}" step="${SPEED_STEP}">
          </div>
          <div class="opt-set opt-slider" id="opt-extra-row" style="--k:2;--ic:#9a8cff">
            <span class="opt-ico">${OI(OPT_ICONS.rocket)}</span>
            <div class="opt-txt"><label class="opt-label" for="opt-extra">Extra Speed</label><span class="opt-desc">Unlocks when Note Speed is at max</span></div>
            <output class="opt-val" id="opt-extra-v" for="opt-extra"></output>
            <input id="opt-extra" type="range" min="0" max="${EXTRA_MAX}" step="${EXTRA_STEP}">
          </div>
          <div class="opt-set opt-demo-card" style="--k:3">
            <div class="opt-demo-head"><span class="opt-label">Live Preview</span><span class="opt-desc">Move the sliders to see the speed</span></div>
            <div class="opt-speed-demo" id="opt-speed-demo" aria-hidden="true">
              <span class="osd-tag">PREVIEW</span>
              <div class="osd-lanes"><i></i><i></i><i></i></div>
              <div class="osd-line"></div>
              <div class="osd-note n1"></div>
              <div class="osd-note n2"></div>
            </div>
          </div>
          <div class="opt-set opt-switch" id="opt-showkeys-row" style="--k:4;--ic:#ffb36b">
            <span class="opt-ico">${OI(OPT_ICONS.kb)}</span>
            <div class="opt-txt"><span class="opt-label">Show Key In Game</span><span class="opt-desc">ON = keyboard keys / controller buttons stay under the lanes during the song. OFF = shown only during the 3-2-1 countdown.</span></div>
            <button type="button" class="opt-toggle" id="opt-showkeys" role="switch" aria-label="Show Key In Game"></button>
          </div>
        </section>

        <section class="opt-pane" id="opt-pane-keys" data-pane="keys" role="tabpanel" aria-labelledby="opt-tab-keys" style="--pc:#ff9a3c">
          <header class="opt-pane-h" style="--k:0"><b>CONTROLS</b><span>Pick the keyboard key for each lane.</span></header>
          <div class="opt-subtabs" role="tablist" aria-label="Control profile" style="--k:0">
            <button type="button" class="opt-subtab" role="tab" id="opt-sub-p1" data-sub="p1" aria-selected="true" aria-controls="opt-subpane-p1" style="--sc:#ff6ba6">PLAYER 1</button>
            <button type="button" class="opt-subtab" role="tab" id="opt-sub-p2" data-sub="p2" aria-selected="false" tabindex="-1" aria-controls="opt-subpane-p2" style="--sc:#4da8ff">PLAYER 2</button>
          </div>
          <div class="opt-subpane" id="opt-subpane-p1" data-sub="p1" role="tabpanel" aria-labelledby="opt-sub-p1" style="--k:1">
          <div class="opt-set opt-keyset" id="opt-keys-block" style="--k:0;--ic:#ff6ba6">
            <span class="opt-ico">${OI(OPT_ICONS.kb)}</span>
            <div class="opt-txt"><span class="opt-label">PLAYER 1 Keyboard Keys</span><span class="opt-desc" id="opt-keys-msg">Also used for solo play. Click a lane, then press the key you want.</span></div>
            <button type="button" class="opt-toggle opt-keys-reset" id="opt-keys-reset">RESET</button>
            <div class="opt-keys" id="opt-keys">
              <button type="button" class="opt-key" data-lane="0"></button>
              <button type="button" class="opt-key" data-lane="1"></button>
              <button type="button" class="opt-key" data-lane="2"></button>
              <button type="button" class="opt-key" data-lane="3"></button>
            </div>
          </div>
          </div>
          <div class="opt-subpane" id="opt-subpane-p2" data-sub="p2" role="tabpanel" aria-labelledby="opt-sub-p2" style="--k:1" hidden></div>
        </section>

        <section class="opt-pane" id="opt-pane-look" data-pane="look" role="tabpanel" aria-labelledby="opt-tab-look" style="--pc:#2fb457">
          <header class="opt-pane-h" style="--k:0"><b>DISPLAY</b><span>Visual effects, feedback and card pack opening.</span></header>
          <div class="opt-set opt-switch" style="--k:1;--ic:#ffd23f">
            <span class="opt-ico">${Icon.svg('sparkle')}</span>
            <div class="opt-txt"><span class="opt-label">Graphics</span><span class="opt-desc">Beat glow, lane beams, screen shake and more particles. Can lag on phones.</span></div>
            <button type="button" class="opt-toggle" id="opt-gfx" role="switch" aria-label="Graphics"></button>
          </div>
          <div class="opt-set opt-switch" id="opt-vib-row" style="--k:2;--ic:#7fdc8a">
            <span class="opt-ico">${OI(OPT_ICONS.vib)}</span>
            <div class="opt-txt"><span class="opt-label">Vibration</span><span class="opt-desc">Haptic feedback when you hit notes</span></div>
            <button type="button" class="opt-toggle" id="opt-vib" role="switch" aria-label="Vibration"></button>
          </div>
          <div class="opt-set opt-switch" id="opt-skip-row" style="--k:3;--ic:#c9a8ff">
            <span class="opt-ico">${OI(OPT_ICONS.skip)}</span>
            <div class="opt-txt"><span class="opt-label">Skip Pack Animation</span><span class="opt-desc">ON = all cards show at once, no ripping or reveal. OFF = normal opening (you can still tap Skip).</span></div>
            <button type="button" class="opt-toggle" id="opt-skip" role="switch" aria-label="Skip Pack Animation"></button>
          </div>
        </section>

        <section class="opt-pane" id="opt-pane-data" data-pane="data" role="tabpanel" aria-labelledby="opt-tab-data" style="--pc:#8f7be0">
          <header class="opt-pane-h" style="--k:0"><b>SAVE DATA</b><span>Move your progress to another device.</span></header>
          <div class="opt-save-btns" style="--k:1">
            <button type="button" class="opt-sbtn" id="opt-save-export">${OI(OPT_ICONS.down)}<span class="opt-sbtn-t"><b>EXPORT PROGRESS</b><small>Download a save file</small></span></button>
            <button type="button" class="opt-sbtn alt" id="opt-save-import">${OI(OPT_ICONS.up)}<span class="opt-sbtn-t"><b>IMPORT PROGRESS</b><small>Load a save from another device</small></span></button>
            <input type="file" id="opt-save-file" accept=".json,application/json,text/plain" style="display:none">
          </div>
          <div class="opt-note" style="--k:2">Your cards and best scores are saved in the file. Points, Daily rewards and the Daily Pack timer stay on this device.</div>
          <div class="opt-msg" id="opt-save-msg" aria-live="polite"></div>
        </section>

      </div>
    </div>
    <div class="opt-foot">
      <span class="opt-saved">${Icon.svg('check')}<span>AUTO-SAVED</span></span>
    </div>
  </div>`;
document.body.appendChild(optionEl);
const optCard = optionEl.querySelector('.opt-card');
const optBackdrop = optionEl.querySelector('.opt-backdrop');
const optTabList = optionEl.querySelector('.opt-tablist');
const optTabEls = Array.from(optionEl.querySelectorAll('.opt-tab'));
const optPaneEls = Array.from(optionEl.querySelectorAll('.opt-pane'));
const optSavedEl = optionEl.querySelector('.opt-saved');
const optMusic = optionEl.querySelector('#opt-music'), optMusicV = optionEl.querySelector('#opt-music-v');
const optSfx = optionEl.querySelector('#opt-sfx'), optSfxV = optionEl.querySelector('#opt-sfx-v');
const optVib = optionEl.querySelector('#opt-vib'), optGfx = optionEl.querySelector('#opt-gfx'), optSkip = optionEl.querySelector('#opt-skip'), optShowKeys = optionEl.querySelector('#opt-showkeys');
const optRanges = [optionEl.querySelector('#opt-music'), optionEl.querySelector('#opt-sfx'), optionEl.querySelector('#opt-speed'), optionEl.querySelector('#opt-extra')];
function paintRange(el) { const lo = Number(el.min) || 0, hi = Number(el.max) || 100; el.style.setProperty('--fill', (hi > lo ? (Number(el.value) - lo) / (hi - lo) * 100 : 0).toFixed(1) + '%'); }
const optSpeed = optionEl.querySelector('#opt-speed'), optSpeedV = optionEl.querySelector('#opt-speed-v');
const optExtra = optionEl.querySelector('#opt-extra'), optExtraV = optionEl.querySelector('#opt-extra-v'), optExtraRow = optionEl.querySelector('#opt-extra-row');
const speedDemo = optionEl.querySelector('#opt-speed-demo'), speedDemoNotes = speedDemo.querySelectorAll('.osd-note');
const optKeyBtns = Array.from(optionEl.querySelectorAll('.opt-key'));
const optKeysMsg = optionEl.querySelector('#opt-keys-msg'), optKeysReset = optionEl.querySelector('#opt-keys-reset');
const KEYS_MSG = 'Also used for solo play. Click a lane, then press the key you want.';
let rebindLane = -1;
let speedAnims = [];
let optTabIdx = 0;
let optReadyT = 0;

function stopSpeedDemo() { speedAnims.forEach(a => a.cancel()); speedAnims = []; }
// Preview jatuhnya note: hanya berjalan selama tab GAMEPLAY yang tampil.
function startSpeedDemo() {
  stopSpeedDemo();
  if (reduceMotion || !speedDemoNotes[0] || !speedDemoNotes[0].animate) return;
  const tab = optTabEls[optTabIdx];
  if (!tab || tab.dataset.tab !== 'play') return;
  const H = speedDemo.clientHeight;
  if (!H) return;
  const hitY = H - 12;
  const ms = approachFor(effSpeed()), frames = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, sc = timeToScale(t);
    frames.push({
      transform: 'translateY(' + (((sc - S_FAR) / (1 - S_FAR)) * hitY).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')',
      opacity: Math.min(1, t / 0.12),
    });
  }
  speedDemoNotes.forEach((el, k) => {
    speedAnims.push(el.animate(frames, { duration: ms, iterations: Infinity, delay: -k * ms / 2 }));
  });
}
optionEl.querySelector('#opt-vib-row').style.display = navigator.vibrate ? '' : 'none';

function syncKeys() {
  optKeyBtns.forEach((b, i) => {
    const waiting = i === rebindLane;
    b.textContent = waiting ? '...' : keyLabel(OPT.keys[i]);
    b.classList.toggle('waiting', waiting);
  });
  optKeysMsg.textContent = rebindLane >= 0 ? 'Press a key for this lane (Esc to cancel).' : KEYS_MSG;
  optKeysReset.style.visibility = OPT.keys.every((k, i) => k === DEFAULT_KEYS[i]) ? 'hidden' : '';
}
function cancelRebind() { if (rebindLane >= 0) { rebindLane = -1; syncKeys(); } if (window.VersusOptions) VersusOptions.cancel(); }
function setLaneKey(lane, code) {
  const other = OPT.keys.indexOf(code);
  if (other >= 0 && other !== lane) OPT.keys[other] = OPT.keys[lane];
  OPT.keys[lane] = code;
  rebuildKeyMap();
  vsRebuildKeymap();   // Player 1 di mode 2 pemain memakai tombol yang sama
  saveOpt();
}
optKeyBtns.forEach((b, i) => b.addEventListener('click', () => { rebindLane = rebindLane === i ? -1 : i; syncKeys(); }));
optKeysReset.addEventListener('click', () => { rebindLane = -1; OPT.keys = DEFAULT_KEYS.slice(); rebuildKeyMap(); vsRebuildKeymap(); saveOpt(); syncKeys(); });
document.addEventListener('keydown', (e) => {
  if (rebindLane < 0) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.repeat) return;
  if (e.code === 'Escape') { cancelRebind(); return; }
  if (RESERVED_KEYS.indexOf(e.code) >= 0 || !e.code) return;
  if (VS.cfg.keys[1].indexOf(e.code) >= 0) { optKeysMsg.textContent = 'Already used by PLAYER 2. Pick another key.'; return; }
  setLaneKey(rebindLane, e.code);
  rebindLane = -1;
  syncKeys();
  document.addEventListener('keyup', (ev) => ev.preventDefault(), { capture: true, once: true });
}, true);

function syncExtra() {
  const on = OPT.speed >= SPEED_MAX;
  optExtra.disabled = !on;
  optExtraRow.classList.toggle('off', !on);
  optExtra.value = OPT.extra;
  optExtraV.textContent = OPT.extra.toFixed(1);
  paintRange(optExtra);
}
function syncOptions() {
  syncKeys();
  optMusic.value = Math.round(OPT.music * 100); optMusicV.textContent = Math.round(OPT.music * 100) + '%';
  optSfx.value = Math.round(OPT.sfx * 100); optSfxV.textContent = Math.round(OPT.sfx * 100) + '%';
  optSpeed.value = OPT.speed; optSpeedV.textContent = OPT.speed.toFixed(1);
  syncExtra();
  for (const [b, on] of [[optVib, OPT.vib], [optGfx, OPT.gfx], [optSkip, OPT.skipPack], [optShowKeys, OPT.showKeys]]) { b.setAttribute('aria-checked', on ? 'true' : 'false'); b.textContent = on ? 'ON' : 'OFF'; }
  optRanges.forEach(paintRange);
}

/* ---- tab: indikator geser + panel masuk dari atas/bawah sesuai arah ---- */
function optPaneOf(tab) { return optionEl.querySelector('#opt-pane-' + tab.dataset.tab); }
function optMoveInd(snap) {
  const t = optTabEls[optTabIdx];
  if (!t || !optTabList) return;
  if (snap) optTabList.classList.add('snap');
  optTabList.style.setProperty('--ix', t.offsetLeft + 'px');
  optTabList.style.setProperty('--iy', t.offsetTop + 'px');
  optTabList.style.setProperty('--iw', t.offsetWidth + 'px');
  optTabList.style.setProperty('--ih', t.offsetHeight + 'px');
  if (snap) { void optTabList.offsetWidth; optTabList.classList.remove('snap'); }
  if (optTabList.scrollWidth > optTabList.clientWidth + 2) {
    try { optTabList.scrollTo({ left: Math.max(0, t.offsetLeft - (optTabList.clientWidth - t.offsetWidth) / 2), behavior: snap ? 'auto' : 'smooth' }); } catch (e) {  }
  }
}
function selectOptTab(i, focus, force) {
  i = Math.max(0, Math.min(optTabEls.length - 1, i));
  if (i === optTabIdx && !force) { if (focus) optTabEls[i].focus({ preventScroll: true }); return; }
  optTabIdx = i;
  cancelRebind();
  optTabEls.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
  const active = optPaneOf(optTabEls[i]);
  optPaneEls.forEach((p) => {
    const on = p === active;
    p.classList.toggle('on', on);
    const pi = optTabEls.findIndex((t) => optPaneOf(t) === p);
    p.style.setProperty('--ty', on ? '0px' : (pi >= 0 && pi < i ? '-28px' : '28px'));
  });
  if (active) active.scrollTop = 0;
  optTabList.style.setProperty('--ac', optTabsDef[i].color);
  optMoveInd(false);
  startSpeedDemo();
  optionEl.classList.add('ready');
  if (focus) optTabEls[i].focus({ preventScroll: true });
}
optTabEls.forEach((t, i) => t.addEventListener('click', () => selectOptTab(i)));
optTabList.addEventListener('keydown', (e) => {
  const n = optTabEls.length;
  let ni = -1;
  if (e.code === 'ArrowDown' || e.code === 'ArrowRight') ni = (optTabIdx + 1) % n;
  else if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') ni = (optTabIdx - 1 + n) % n;
  else if (e.code === 'Home') ni = 0;
  else if (e.code === 'End') ni = n - 1;
  if (ni < 0) return;
  e.preventDefault();
  selectOptTab(ni, true);
});
if (window.ResizeObserver) new ResizeObserver(() => optMoveInd(true)).observe(optTabList);
window.addEventListener('resize', () => optMoveInd(true));

/* ---- buka / tutup: kartu terbang dari / kembali ke tombol OPTION ---- */
function optSetOrigin() {
  const btn = document.getElementById('option-btn');
  const r = btn && btn.getBoundingClientRect();
  const cw = optCard.offsetWidth, ch = optCard.offsetHeight;
  if (typeof mdlRectOk === 'function' && mdlRectOk(r) && cw && ch) {
    const cx = optCard.offsetLeft + cw / 2, cy = optCard.offsetTop + ch / 2;
    const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
    const s = Math.min(.45, Math.max(.16, r.width / cw * 2.2));
    optionEl.style.setProperty('--fx', dx.toFixed(1) + 'px');
    optionEl.style.setProperty('--fy', dy.toFixed(1) + 'px');
    optionEl.style.setProperty('--fs', s.toFixed(3));
  } else {
    optionEl.style.setProperty('--fx', '0px');
    optionEl.style.setProperty('--fy', '28px');
    optionEl.style.setProperty('--fs', '.9');
  }
}
function openOptions() {
  syncOptions();
  clearTimeout(optReadyT);
  optionEl.classList.remove('ready');
  optSetOrigin();
  optMoveInd(true);
  optionEl.classList.add('show');
  startSpeedDemo();
  optReadyT = setTimeout(() => optionEl.classList.add('ready'), 1100);
  setTimeout(() => { if (optionEl.classList.contains('show')) optTabEls[optTabIdx].focus({ preventScroll: true }); }, 60);
}
function closeOptions() {
  if (!optionEl.classList.contains('show')) return;
  cancelRebind();
  optSetOrigin();
  optionEl.classList.remove('show');
}
// Preview & mode "tekan tombol" dihentikan setelah kartu benar-benar hilang (apa pun cara menutupnya).
optCard.addEventListener('transitionend', (e) => {
  if (e.target !== optCard || e.propertyName !== 'opacity' || optionEl.classList.contains('show')) return;
  stopSpeedDemo(); cancelRebind();
});

document.getElementById('option-btn').addEventListener('click', openOptions);
optionEl.querySelector('.opt-x').addEventListener('click', closeOptions);
optRanges.forEach((r) => r.addEventListener('input', () => {
  paintRange(r);
  const o = r.parentNode && r.parentNode.querySelector('.opt-val');
  if (o) { o.classList.remove('bump'); void o.offsetWidth; o.classList.add('bump'); }
}));
// Klik di luar kartu menutup, tapi hanya kalau tekannya juga dimulai di luar (geser slider lalu lepas di luar tidak menutup).
let optDownOnBg = false;
optionEl.addEventListener('pointerdown', (e) => { optDownOnBg = (e.target === optionEl || e.target === optBackdrop); });
optionEl.addEventListener('click', (e) => {
  if (optDownOnBg && (e.target === optionEl || e.target === optBackdrop)) closeOptions();
  optDownOnBg = false;
});
// Penanda "AUTO-SAVED" berdenyut tiap ada perubahan.
function optFlashSaved() { optSavedEl.classList.remove('pulse'); void optSavedEl.offsetWidth; optSavedEl.classList.add('pulse'); }
optionEl.addEventListener('input', optFlashSaved);
optionEl.addEventListener('click', (e) => { if (e.target.closest('.opt-toggle')) optFlashSaved(); });
selectOptTab(0, false, true);

optMusic.addEventListener('input', () => { OPT.music = optMusic.value / 100; optMusicV.textContent = optMusic.value + '%'; saveOpt(); });
optSfx.addEventListener('input', () => {
  OPT.sfx = optSfx.value / 100; optSfxV.textContent = optSfx.value + '%'; saveOpt();
  if (audioCtx && audioCtx.sfxBus) audioCtx.sfxBus.gain.value = SFX_VOLUME * OPT.sfx;
});
optSpeed.addEventListener('input', () => {
  OPT.speed = Number(optSpeed.value);
  APPROACH_TIME = approachFor(effSpeed());
  optSpeedV.textContent = OPT.speed.toFixed(1);
  syncExtra();
  saveOpt();
  startSpeedDemo();
});
optExtra.addEventListener('input', () => {
  if (OPT.speed < SPEED_MAX) return;
  OPT.extra = Number(optExtra.value);
  APPROACH_TIME = approachFor(effSpeed());
  optExtraV.textContent = OPT.extra.toFixed(1);
  saveOpt();
  startSpeedDemo();
});
optSfx.addEventListener('change', () => { try { ensureAudio(); UI_SND.chip(1); } catch (e) {  } });
optVib.addEventListener('click', () => { OPT.vib = !OPT.vib; saveOpt(); syncOptions(); if (OPT.vib) buzz(30); });
optGfx.addEventListener('click', () => { OPT.gfx = !OPT.gfx; saveOpt(); syncOptions(); applyGfx(); });
optSkip.addEventListener('click', () => { OPT.skipPack = !OPT.skipPack; saveOpt(); syncOptions(); });
optShowKeys.addEventListener('click', () => { OPT.showKeys = !OPT.showKeys; saveOpt(); syncOptions(); });