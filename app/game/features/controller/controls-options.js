/* ==========================================================================
   CONTROLS OPTIONS
   --------------------------------------------------------------------------
   Blok pengaturan controller di Option > CONTROLS (ikat ulang tombol lajur).
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const {
    BTN_MENU, DEFAULT_LANES, labelOfKey, padGlyphHTML, kbGlyphHTML, saveLanes, bindLane, niceName,
    activePad, anyPad, navSound
  } = kit;
  Object.assign(kit, {
    buildOptionBlock, paintOptionBlock, refreshOptStatus, finishPadRebind, decorateKeyButtons
  });

  /* ---------------------------------------------------------------------- *
   * 12. Option > CONTROLS
   * ---------------------------------------------------------------------- */
  var optBlock = null, optBtns = [], optMsg = null;

  function buildOptionBlock() {
    var pane = document.getElementById('opt-pane-keys');
    if (!pane || optBlock) return;
    var tag = pane.querySelector('.opt-pane-h span');
    if (tag) tag.textContent = 'Pick the key or controller button for each lane. Player 1 is also your solo setup.';
    optBlock = document.createElement('div');
    optBlock.className = 'opt-set opt-keyset gp-padset';
    optBlock.style.setProperty('--k', '2');
    optBlock.style.setProperty('--ic', '#9ad4ff');
    optBlock.innerHTML =
      '<span class="opt-ico"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21.58 16.09l-1.09-7.66A3.996 3.996 0 0 0 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/></svg></span>' +
      '<div class="opt-txt"><span class="opt-label">PLAYER 1 Controller Buttons</span><span class="opt-desc" id="gp-opt-msg"></span></div>' +
      '<button type="button" class="opt-toggle opt-keys-reset" id="gp-opt-reset">RESET</button>' +
      '<div class="opt-keys" id="gp-opt-keys">' +
      '<button type="button" class="opt-key gp-bind" data-lane="0"></button><button type="button" class="opt-key gp-bind" data-lane="1"></button>' +
      '<button type="button" class="opt-key gp-bind" data-lane="2"></button><button type="button" class="opt-key gp-bind" data-lane="3"></button></div>';
    var anchor = document.getElementById('opt-keys-block');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(optBlock, anchor.nextSibling); else pane.appendChild(optBlock);
    optBtns = Array.prototype.slice.call(optBlock.querySelectorAll('.gp-bind'));
    optMsg = optBlock.querySelector('#gp-opt-msg');
    optBtns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        if (!anyPad()) { optMsg.textContent = 'No controller found. Connect one and press any button.'; return; }
        kit.padRebind = kit.padRebind === i ? -1 : i;
        paintOptionBlock();
      });
    });
    optBlock.querySelector('#gp-opt-reset').addEventListener('click', function () {
      kit.padRebind = -1; kit.lanes = DEFAULT_LANES.map(function (l) { return l.slice(); }); saveLanes(); paintOptionBlock();
    });
    paintOptionBlock();
  }
  function lanesAreDefault() {
    return kit.lanes.every(function (l, i) { return l.length === DEFAULT_LANES[i].length && l.every(function (b, k) { return b === DEFAULT_LANES[i][k]; }); });
  }
  function paintOptionBlock() {
    if (!optBlock) return;
    optBtns.forEach(function (b, i) {
      if (i === kit.padRebind) { b.textContent = '...'; b.classList.add('waiting'); return; }
      b.classList.remove('waiting');
      b.innerHTML = '<span class="gp-bindrow">' + kit.lanes[i].slice(0, 2).map(function (n) { return padGlyphHTML(n, 'gp-g-key'); }).join('') + '</span>';
    });
    var rs = optBlock.querySelector('#gp-opt-reset');
    if (rs) rs.style.visibility = lanesAreDefault() ? 'hidden' : '';
    optStatusText();
  }
  function optStatusText() {
    if (!optMsg) return;
    if (kit.padRebind >= 0) { optMsg.textContent = 'Press a controller button for this lane (' + (kit.padType === 'ps' ? 'Options' : 'Menu') + ' to cancel).'; return; }
    var gp = activePad();
    optMsg.textContent = gp ? ('Connected: ' + niceName(gp) + '. Click a lane, then press a button.') : 'No controller found. Connect one and press any button.';
  }
  var optStatusAt = 0;
  function refreshOptStatus(now) {
    if (!optBlock || now - optStatusAt < 500) return;
    optStatusAt = now;
    if (optionEl && optionEl.classList.contains('show')) optStatusText();
  }
  function finishPadRebind(btn) {
    var i = kit.padRebind;
    if (btn === BTN_MENU) { kit.padRebind = -1; paintOptionBlock(); return; }
    kit.padRebind = -1;
    bindLane(i, btn);
    paintOptionBlock();
    navSound();
  }

  // ikon keycap pada tombol keyboard bawaan Option
  function decorateKeyButtons() {
    try {
      if (typeof optKeyBtns === 'undefined' || !optKeyBtns.length) return;
      optKeyBtns.forEach(function (b, i) {
        if (typeof rebindLane !== 'undefined' && rebindLane === i) return;
        b.innerHTML = kbGlyphHTML(OPT.keys[i], 'gp-g-key');
        b.setAttribute('aria-label', 'Lane ' + (i + 1) + ': ' + labelOfKey(OPT.keys[i]));
      });
    } catch (e) { /* abaikan */ }
  }
  if (typeof syncKeys === 'function') {
    var origSync = syncKeys;
    window.syncKeys = function () { var r = origSync.apply(this, arguments); decorateKeyButtons(); return r; };
  }
})();