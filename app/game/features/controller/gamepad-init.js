/* ==========================================================================
   GAMEPAD INIT
   --------------------------------------------------------------------------
   Getaran controller, keyboard tambahan, connect / disconnect, mulai loop
   dan API publik window.JeketiPad.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const {
    esc, padGlyphHTML, kbGlyphHTML, coarse, setDevice, typeOfPad, niceName, activePad, toast,
    modeNow, layer, clickId, songBegin, releaseAllPad, loop, buildOptionBlock, paintOptionBlock,
    decorateKeyButtons
  } = kit;

  /* ---------------------------------------------------------------------- *
   * 13. Getaran controller
   * ---------------------------------------------------------------------- */
  var lastRumble = 0;
  function rumble(ms) {
    try {
      if (kit.device !== 'pad') return;
      if (typeof OPT !== 'undefined' && !OPT.vib) return;
      var now = performance.now();
      if (now - lastRumble < 70) return;
      lastRumble = now;
      var gp = (window.Versus && Versus.padFor && Versus.padFor()) || activePad();   // 2 pemain: getar controller pemain yang bersangkutan
      var act = gp && (gp.vibrationActuator || (gp.hapticActuators && gp.hapticActuators[0]));
      if (!act || !act.playEffect) return;
      var d = Array.isArray(ms) ? ms.reduce(function (a, b) { return a + (+b || 0); }, 0) : (+ms || 30);
      d = Math.max(25, Math.min(220, d * 1.6));
      act.playEffect('dual-rumble', { startDelay: 0, duration: d, weakMagnitude: Math.min(1, 0.35 + d / 400), strongMagnitude: Math.min(1, 0.15 + d / 600) });
    } catch (e) { /* abaikan */ }
  }
  if (typeof buzz === 'function') {
    var origBuzz = buzz;
    window.buzz = function (ms) { rumble(ms); return origBuzz.apply(this, arguments); };
  }

  /* ---------------------------------------------------------------------- *
   * 14. Keyboard tambahan (Enter/Space di layar judul & pilih lagu)
   * ---------------------------------------------------------------------- */
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.repeat || !e.isTrusted) return;
    if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter') return;
    var t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, button, a, [role="button"], [role="tab"], [role="switch"]')) return;
    var L = layer();
    if (L === 'title') { e.preventDefault(); clickId('play-btn'); }
    else if (L === 'songs') { e.preventDefault(); songBegin(); }
  });

  /* ---------------------------------------------------------------------- *
   * 15. Connect / disconnect
   * ---------------------------------------------------------------------- */
  window.addEventListener('gamepadconnected', function (e) {
    var gp = e.gamepad;
    kit.activeIdx = gp.index;
    kit.padType = typeOfPad(gp);
    kit.lastPadName = niceName(gp);
    toast(padGlyphHTML(0, 'gp-g-sm') + '<span>' + esc(kit.lastPadName) + ' connected</span>');
    kit.layerSig = '';
    paintOptionBlock();
  });
  window.addEventListener('gamepaddisconnected', function (e) {
    releaseAllPad();
    if (kit.activeIdx === e.gamepad.index) kit.activeIdx = -1;
    toast('<span>Controller disconnected</span>');
    if (modeNow() === 'playing' || modeNow() === 'countdown') { try { pauseGame(); } catch (err) { /* abaikan */ } }
    if (kit.device === 'pad') setDevice(coarse ? 'touch' : 'mouse');
    paintOptionBlock();
  });
  window.addEventListener('blur', releaseAllPad);

  /* ---------------------------------------------------------------------- *
   * Mulai
   * ---------------------------------------------------------------------- */
  buildOptionBlock();
  decorateKeyButtons();
  requestAnimationFrame(loop);

  window.JeketiPad = {
    lanes: function () { return kit.lanes.map(function (l) { return l.slice(); }); },
    device: function () { return kit.device; },
    type: function () { return kit.padType; },
    glyph: padGlyphHTML,
    key: kbGlyphHTML
  };
})();
