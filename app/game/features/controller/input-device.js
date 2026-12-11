/* ==========================================================================
   INPUT DEVICE + BUTTON GLYPHS
   --------------------------------------------------------------------------
   Peta ikon tombol Xbox / PlayStation / keyboard dan deteksi perangkat input
   terakhir yang dipakai (keyboard, controller, mouse, sentuhan).
   Dimuat setelah mesin game; memakai global game seperti mode, OPT, KEY_TO_LANE.
   State bersama antar file controller disimpan di window.PadKit.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  Object.assign(kit, { labelOfKey, esc, img, padGlyphHTML, kbGlyphHTML, setDevice });

  if (window.__JEKETI_PAD) return;
  window.__JEKETI_PAD = true;
  kit.ready = true;

  var IMG = '/images/controller/';
  var PAD_KEY = 'jeketi.padkeys';
  var BTN_MENU = 9;

  /* ---------------------------------------------------------------------- *
   * 1. Peta ikon
   * ---------------------------------------------------------------------- */
  // indeks tombol standar (Gamepad API "standard" mapping)
  // 0 A/Cross  1 B/Circle  2 X/Square  3 Y/Triangle  4 LB/L1  5 RB/R1  6 LT/L2  7 RT/R2
  // 8 View/Share  9 Menu/Options  10 L3  11 R3  12-15 D-pad (atas, bawah, kiri, kanan)  16 Guide  17 Touchpad
  // 100-103 stik kiri (kiri, kanan, atas, bawah)   104-107 stik kanan (kiri, kanan, atas, bawah)
  var GLYPH = {
    xbox: {
      0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'lb', 5: 'rb', 6: 'lt', 7: 'rt', 8: 'view', 9: 'menu',
      10: 'l_stick_click', 11: 'r_stick_click', 12: 'dpad_up', 13: 'dpad_down', 14: 'dpad_left', 15: 'dpad_right',
      100: 'l_stick_L', 101: 'l_stick_R', 102: 'l_stick_U', 103: 'l_stick_D',
      104: 'r_stick_L', 105: 'r_stick_R', 106: 'r_stick_U', 107: 'r_stick_D'
    },
    ps: {
      0: 'cross', 1: 'circle', 2: 'square', 3: 'triangle', 4: 'l1', 5: 'r1', 6: 'l2', 7: 'r2', 8: 'share', 9: 'options',
      10: 'l_stick_click', 11: 'r_stick_click', 12: 'dpad_up', 13: 'dpad_down', 14: 'dpad_left', 15: 'dpad_right', 17: 'touch_pad',
      100: 'l_stick_L', 101: 'l_stick_R', 102: 'l_stick_U', 103: 'l_stick_D',
      104: 'r_stick_L', 105: 'r_stick_R', 106: 'r_stick_U', 107: 'r_stick_D'
    }
  };
  var BTN_NAME = {
    xbox: { 16: 'XBOX', 17: 'SHARE' },
    ps: { 16: 'PS' }
  };
  var DEFAULT_LANES = [[2, 14], [0, 13], [1, 15], [3, 12]]; // X/Square+Left, A/Cross+Down, B/Circle+Right, Y/Triangle+Up

  var KB_FILE = {
    Space: 'space', Semicolon: 'semicolon', Quote: 'apostrophe', Comma: 'comma', Period: 'period', Slash: 'forward_slash',
    Backslash: 'slash', BracketLeft: 'bracket_left', BracketRight: 'bracket_right', Minus: 'minus', Equal: 'equals',
    Backquote: 'backtick', ArrowUp: 'arrow_up', ArrowDown: 'arrow_down', ArrowLeft: 'arrow_left', ArrowRight: 'arrow_right',
    Enter: 'enter', NumpadEnter: 'enter', Escape: 'esc', Tab: 'tab', Backspace: 'backspace', CapsLock: 'caps_lock',
    ShiftLeft: 'shift', ShiftRight: 'shift', ControlLeft: 'ctrl', ControlRight: 'ctrl', AltLeft: 'alt', AltRight: 'alt',
    MetaLeft: 'win', MetaRight: 'win', Delete: 'del', Home: 'home', End: 'end', PageUp: 'page_up', PageDown: 'page_down',
    Insert: 'insert', NumLock: 'num_lock', PrintScreen: 'print_screen', NumpadAdd: 'plus', NumpadSubtract: 'minus',
    NumpadMultiply: 'asterisk', NumpadDivide: 'forward_slash', NumpadDecimal: 'period', IntlBackslash: 'mark_left'
  };
  function kbFile(code) {
    var m;
    if ((m = /^Key([A-Z])$/.exec(code))) return m[1].toLowerCase();
    if ((m = /^(?:Digit|Numpad)(\d)$/.exec(code))) return m[1];
    if ((m = /^F(\d{1,2})$/.exec(code)) && +m[1] >= 1 && +m[1] <= 12) return 'f' + m[1];
    return KB_FILE[code] || null;
  }
  function labelOfKey(code) {
    try { if (typeof keyLabel === 'function') return keyLabel(code); } catch (e) { /* abaikan */ }
    return String(code || '').replace(/^(Key|Digit)/, '').toUpperCase();
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(src, alt, cls) {
    return '<img class="gp-g ' + (cls || '') + '" src="' + src + '" alt="' + esc(alt || '') + '" draggable="false" decoding="async">';
  }
  function capText(t) { return '<span class="gp-cap">' + esc(t) + '</span>'; }

  kit.padType = 'xbox';           // 'xbox' | 'ps'
  function padGlyphHTML(idx, cls) {
    var name = GLYPH[kit.padType][idx];
    if (name) return img(IMG + kit.padType + '/' + name + '.png', name.replace(/_/g, ' '), cls);
    return capText((BTN_NAME[kit.padType] && BTN_NAME[kit.padType][idx]) || ('BTN ' + idx));
  }
  function kbGlyphHTML(code, cls) {
    var f = kbFile(code);
    if (f) return img(IMG + 'keyboard/' + f + '.png', labelOfKey(code), cls);
    return capText(labelOfKey(code));
  }

  /* ---------------------------------------------------------------------- *
   * 2. Perangkat input terakhir (keyboard / pad / mouse / touch)
   * ---------------------------------------------------------------------- */
  var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  kit.device = coarse ? 'touch' : 'mouse';
  // perangkat TOMBOL terakhir ('pad' / 'kb'); dipakai ikon di bawah lajur supaya gerakan mouse
  // saat bermain tidak mengganti ikon controller / keyboard
  kit.lastKeyDevice = '';
  function setDevice(d) {
    if (d === 'pad' || d === 'kb') kit.lastKeyDevice = d;
    if (d === kit.device) return;
    kit.device = d;
    document.documentElement.setAttribute('data-input', d);
    if (d !== 'pad') kit.ringHide();
    kit.layerSig = '';        // paksa render ulang petunjuk
    kit.refreshAll();
  }
  document.documentElement.setAttribute('data-input', kit.device);

  window.addEventListener('keydown', function (e) {
    if (!e.isTrusted) return;          // abaikan tombol sintetis buatan modul ini
    setDevice('kb');
  }, true);
  window.addEventListener('pointerdown', function (e) { setDevice(e.pointerType === 'touch' ? 'touch' : 'mouse'); }, true);
  window.addEventListener('mousemove', function (e) {
    if (Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) >= 3) setDevice('mouse');
  }, true);

  Object.assign(kit, { IMG, PAD_KEY, BTN_MENU, DEFAULT_LANES, coarse });
})();