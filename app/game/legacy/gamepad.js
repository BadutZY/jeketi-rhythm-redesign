/* ==========================================================================
   CONTROLLER SUPPORT  (Xbox / PlayStation / Keyboard prompts)
   --------------------------------------------------------------------------
   Dimuat SETELAH game.js (lihat app/game/scripts.ts). Memakai global milik game:
   mode, OPT, KEY_TO_LANE, laneDown, laneUp, pauseGame, resumeGame, stepCarousel,
   selectedCardEl, pressedLanes, FIELD, optionEl, confirmEl, hsView, exitBusy, dst.

   Isi:
   1. Pembaca Gamepad API (Xbox, PlayStation, generic) + deteksi jenis controller
   2. Main game: tombol controller -> lajur (bisa diatur di Option > CONTROLS)
   3. Navigasi menu: D-pad / stik kiri (fokus spasial), A/Cross pilih, B/Circle kembali
   4. Prompt tombol (ikon dari public/images/controller/{xbox,ps,keyboard})
      - bar petunjuk di bawah layar mengikuti perangkat terakhir yang dipakai
      - ikon tombol di bawah tiap lajur saat bermain
      - ikon keycap di Option > CONTROLS
   5. Getaran controller (rumble) mengikuti pengaturan Vibration
   ========================================================================== */
(function () {
  'use strict';
  if (window.__JEKETI_PAD) return;
  window.__JEKETI_PAD = true;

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

  var padType = 'xbox';           // 'xbox' | 'ps'
  function padGlyphHTML(idx, cls) {
    var name = GLYPH[padType][idx];
    if (name) return img(IMG + padType + '/' + name + '.png', name.replace(/_/g, ' '), cls);
    return capText((BTN_NAME[padType] && BTN_NAME[padType][idx]) || ('BTN ' + idx));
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
  var device = coarse ? 'touch' : 'mouse';
  var listeners = [];
  function setDevice(d) {
    if (d === device) return;
    device = d;
    document.documentElement.setAttribute('data-input', d);
    if (d !== 'pad') ringHide();
    layerSig = '';        // paksa render ulang petunjuk
    refreshAll();
  }
  document.documentElement.setAttribute('data-input', device);

  window.addEventListener('keydown', function (e) {
    if (!e.isTrusted) return;          // abaikan tombol sintetis buatan modul ini
    setDevice('kb');
  }, true);
  window.addEventListener('pointerdown', function (e) { setDevice(e.pointerType === 'touch' ? 'touch' : 'mouse'); }, true);
  window.addEventListener('mousemove', function (e) {
    if (Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) >= 3) setDevice('mouse');
  }, true);

  /* ---------------------------------------------------------------------- *
   * 3. Pengikatan tombol controller -> lajur
   * ---------------------------------------------------------------------- */
  var lanes = loadLanes();
  function loadLanes() {
    try {
      var o = JSON.parse(localStorage.getItem(PAD_KEY) || 'null');
      if (Array.isArray(o) && o.length === 4 && o.every(function (l) { return Array.isArray(l) && l.length && l.every(function (n) { return typeof n === 'number'; }); })) return o;
    } catch (e) { /* abaikan */ }
    return DEFAULT_LANES.map(function (l) { return l.slice(); });
  }
  function saveLanes() { try { localStorage.setItem(PAD_KEY, JSON.stringify(lanes)); } catch (e) { /* abaikan */ } }
  function lanesOf(btn) {
    var r = [];
    for (var i = 0; i < 4; i++) if (lanes[i].indexOf(btn) >= 0) r.push(i);
    return r;
  }
  function bindLane(lane, btn) {
    var old = lanes[lane].slice();
    for (var i = 0; i < 4; i++) {
      if (i === lane) continue;
      var k = lanes[i].indexOf(btn);
      if (k >= 0) {
        lanes[i].splice(k, 1);
        if (!lanes[i].length) lanes[i] = old.filter(function (b) { return b !== btn; }).slice(0, 1);
        if (!lanes[i].length) lanes[i] = DEFAULT_LANES[i].filter(function (b) { return b !== btn; }).slice(0, 1);
      }
    }
    lanes[lane] = [btn];
    saveLanes();
  }

  /* ---------------------------------------------------------------------- *
   * 4. Pembaca Gamepad API
   * ---------------------------------------------------------------------- */
  var NB = 108;
  var states = {};                // index -> { cur:[], prev:[], hat:..., type }
  var activeIdx = -1;
  var lastPadName = '';

  function typeOfPad(gp) {
    var id = (gp.id || '').toLowerCase();
    if (/054c|playstation|dualshock|dualsense|sony|wireless controller/.test(id)) return 'ps';
    return 'xbox';
  }
  function niceName(gp) {
    var id = gp.id || '';
    var m = /^(.*?)\s*\((?:STANDARD GAMEPAD )?Vendor/i.exec(id);
    var s = (m ? m[1] : id).replace(/\s+/g, ' ').trim();
    return s.length > 38 ? s.slice(0, 36) + '…' : (s || 'Controller');
  }

  function readPad(gp, st) {
    var out = st.cur, prev = st.prev, i;
    for (i = 0; i < NB; i++) out[i] = false;
    var std = gp.mapping === 'standard';
    var ps = typeOfPad(gp) === 'ps';
    var B = gp.buttons, n = Math.min(B.length, 18);
    if (std || !ps) {
      for (i = 0; i < n; i++) out[i] = !!(B[i].pressed || B[i].value > 0.5);
    } else {
      // DualShock/DualSense tanpa mapping standar (mis. sebagian Firefox): urutan Sony asli
      var SONY = [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 17]; // indeks mentah -> indeks standar
      for (i = 0; i < n && i < SONY.length; i++) out[SONY[i]] = !!(B[i].pressed || B[i].value > 0.5);
    }
    var A = gp.axes || [];
    var lx = A[0] || 0, ly = A[1] || 0;
    var rx = A[2] || 0, ry = (std || !ps) ? (A[3] || 0) : (A[5] || 0);
    if (!std && ps && A.length > 9) { // D-pad sebagai "hat" di axes[9]
      var h = A[9];
      if (h < 1.1) {
        var k = Math.round((h + 1) * 3.5); // 0=atas 1=atas-kanan 2=kanan 3=bawah-kanan 4=bawah 5=bawah-kiri 6=kiri 7=atas-kiri
        out[12] = k === 0 || k === 1 || k === 7; out[15] = k >= 1 && k <= 3; out[13] = k >= 3 && k <= 5; out[14] = k >= 5 && k <= 7;
      }
    }
    var on = 0.55, off = 0.35;
    function dirs(x, y, base) {
      var ax = Math.abs(x), ay = Math.abs(y);
      var wasH = prev[base] || prev[base + 1], wasV = prev[base + 2] || prev[base + 3];
      var horiz;
      if (wasH && ax > off) horiz = true;            // tetap di sumbu yang sedang dipakai
      else if (wasV && ay > off) horiz = false;
      else if (ax >= ay * 1.15) horiz = true;        // butuh dominan jelas untuk memilih sumbu
      else if (ay >= ax * 1.15) horiz = false;
      else horiz = ax >= ay;
      out[base] = horiz && (x < -(prev[base] ? off : on));
      out[base + 1] = horiz && (x > (prev[base + 1] ? off : on));
      out[base + 2] = !horiz && (y < -(prev[base + 2] ? off : on));
      out[base + 3] = !horiz && (y > (prev[base + 3] ? off : on));
    }
    dirs(lx, ly, 100);
    dirs(rx, ry, 104);
    st.lx = lx; st.ly = ly; st.rx = rx; st.ry = ry;
  }

  function getPads() {
    try { return (navigator.getGamepads && navigator.getGamepads()) || []; } catch (e) { return []; }
  }
  function activePad() {
    var ps = getPads();
    var gp = ps[activeIdx];
    if (gp && gp.connected) return gp;
    for (var i = 0; i < ps.length; i++) if (ps[i] && ps[i].connected) return ps[i];
    return null;
  }
  function anyPad() { return !!activePad(); }

  /* ---------------------------------------------------------------------- *
   * 5. Toast + cincin fokus + bar petunjuk (DOM)
   * ---------------------------------------------------------------------- */
  var toastEl = document.createElement('div');
  toastEl.id = 'gp-toast';
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  var toastT = 0;
  function toast(html) {
    toastEl.innerHTML = html;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  var ringEl = document.createElement('div');
  ringEl.id = 'gp-ring';
  ringEl.setAttribute('aria-hidden', 'true');
  ringEl.innerHTML = '<i></i><i></i><i></i><i></i>';
  document.body.appendChild(ringEl);

  var hintsEl = document.createElement('div');
  hintsEl.id = 'gp-hints';
  hintsEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(hintsEl);

  var pauseHintEl = document.createElement('div');
  pauseHintEl.id = 'gp-pausehint';
  pauseHintEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pauseHintEl);

  // lencana tombol yang menempel di sudut kiri atas tombol header layar pilih lagu
  // [id atau selector (diawali '.'), indeks tombol, layer]. Layer bawaan 'songs'; 'pack' = tombol Skip buka kartu
  // (Y menempel di sudut tombol Skip, sama seperti tombol-tombol menu utama).
  var BADGES = [['shop-btn', 2], ['my-cards-btn', 3], ['option-btn', BTN_MENU], ['daily-btn', 4], ['sort-btn', 8], ['back-to-main-btn', 1], ['.pk-skip', 3, 'pack']];
  var badgesEl = document.createElement('div');
  badgesEl.id = 'gp-badges';
  badgesEl.setAttribute('aria-hidden', 'true');
  var badgeCells = BADGES.map(function () {
    var c = document.createElement('div');
    c.className = 'gp-badge';
    badgesEl.appendChild(c);
    return c;
  });
  document.body.appendChild(badgesEl);
  var badgeSig = '';

  // lencana controller di menu Option: LB / RB di sudut atas sidebar (ganti tab), B di sebelah tombol X (tutup)
  var OPT_BADGES = [4, 5, 1];
  var optBadgesEl = document.createElement('div');
  optBadgesEl.id = 'gp-optbadges';
  optBadgesEl.setAttribute('aria-hidden', 'true');
  var optBadgeCells = OPT_BADGES.map(function () {
    var c = document.createElement('div');
    c.className = 'gp-badge';
    optBadgesEl.appendChild(c);
    return c;
  });
  document.body.appendChild(optBadgesEl);
  var optBadgeSig = '';
  var optTipEl = null, optTipOrig = '', optTipSig = '';

  var laneHintsEl = document.createElement('div');
  laneHintsEl.id = 'gp-lanes';
  laneHintsEl.setAttribute('aria-hidden', 'true');
  var laneHintCells = [];
  for (var li = 0; li < 4; li++) {
    var c = document.createElement('div');
    c.className = 'gp-lane';
    c.style.setProperty('--lc', ['#ff6ba6', '#4da8ff', '#ffcc33', '#c040a8'][li]);
    laneHintsEl.appendChild(c);
    laneHintCells.push(c);
  }
  document.body.appendChild(laneHintsEl);

  var probes = [];
  function ensureProbes() {
    var pf = document.getElementById('playfield');
    if (!pf) return false;
    if (probes.length === 4 && probes[0].parentNode === pf) return true;
    probes.forEach(function (p) { if (p.parentNode) p.parentNode.removeChild(p); });
    probes = [];
    for (var i = 0; i < 4; i++) {
      var p = document.createElement('i');
      p.className = 'gp-probe';
      p.style.cssText = 'position:absolute;width:2px;height:2px;left:0;top:0;pointer-events:none;visibility:hidden;';
      pf.appendChild(p);
      probes.push(p);
    }
    return true;
  }

  /* ---------------------------------------------------------------------- *
   * 6. Lapisan (layer) UI yang sedang aktif
   * ---------------------------------------------------------------------- */
  function shown(el) {
    return !!el && el.style.display !== 'none' && el.offsetWidth > 0 && el.offsetHeight > 0;
  }
  var OVERLAYS = [
    '#option-overlay.show', '#confirm-play.show', '#mods-panel.show', '#daily-screen.show', '#credits-screen.show',
    '.sh-screen.show', '#card-viewer.show', '#member-sheet.show', '#sell-confirm', '.sh-modal', '#center-stage.show',
    '#lb-pop.show', '#lb-name.show', '#pause-overlay.show', '#results.show', '#gifts-overlay'
  ];
  function overlaySig() {
    var s = '';
    for (var i = 0; i < OVERLAYS.length; i++) {
      var el = document.querySelector(OVERLAYS[i]);
      if (el && el.offsetWidth > 0) s += i + ',';
    }
    if (shown(document.getElementById('cards-screen'))) s += 'cards,';
    return s;
  }
  function modeNow() { try { return mode; } catch (e) { return 'idle'; } }
  // Layar PILIH OSHI (shop.js) membuka window.OshiPick selama tampil.
  function oshiOpen() { try { return !!(window.OshiPick && window.OshiPick.open()); } catch (e) { return false; } }
  function oshiState() { try { return window.OshiPick ? window.OshiPick.state() : 'done'; } catch (e) { return 'done'; } }
  function layer() {
    try { if (exitBusy) return 'busy'; } catch (e) { /* abaikan */ }
    var m = modeNow();
    if (m === 'playing' || m === 'countdown') return 'play';
    if (m === 'starting') return 'busy';
    if (oshiOpen()) return 'oshi'; // layar PILIH OSHI (di atas starter pack & menu lagu)
    if (document.getElementById('pack-overlay')) return 'pack';
    if (document.getElementById('tz')) return 'tz';
    try { if (hsView) return 'ui'; } catch (e) { /* abaikan */ }
    if (overlaySig()) return 'ui';
    if (m === 'paused') return 'ui';
    if (m === 'idle') {
      var menu = document.getElementById('menu-screen');
      if (shown(menu)) return 'songs';
      if (shown(document.getElementById('main-menu-screen'))) return 'title';
    }
    return 'ui';
  }

  /* ---------------------------------------------------------------------- *
   * 7. Fokus spasial
   * ---------------------------------------------------------------------- */
  var SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [tabindex]:not([tabindex="-1"])';
  var focusEl = null;

  function ringTarget(el) {
    if (el.matches && el.matches('input[type=range]')) return el.closest('.opt-set') || el;
    return el;
  }
  function ringPlace() {
    if (!focusEl) return;
    var r = ringTarget(focusEl).getBoundingClientRect();
    var pad = 5;
    ringEl.style.transform = 'translate(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px)';
    ringEl.style.width = (r.width + pad * 2) + 'px';
    ringEl.style.height = (r.height + pad * 2) + 'px';
    var br = parseFloat(getComputedStyle(ringTarget(focusEl)).borderTopLeftRadius) || 10;
    ringEl.style.borderRadius = Math.min(br + pad, 40) + 'px';
  }
  function ringShow(el) {
    focusEl = el;
    try { el.focus({ preventScroll: true }); } catch (e) { /* abaikan */ }
    ringPlace();
    ringEl.classList.add('on');
  }
  function ringHide() {
    focusEl = null;
    ringEl.classList.remove('on');
  }

  function hitOK(el, r) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width * 0.2, r.top + r.height / 2],
      [r.left + r.width * 0.8, r.top + r.height / 2], [r.left + r.width / 2, r.top + r.height * 0.25], [r.left + r.width / 2, r.top + r.height * 0.75]];
    for (var i = 0; i < pts.length; i++) {
      var x = Math.min(vw - 1, Math.max(0, pts[i][0])), y = Math.min(vh - 1, Math.max(0, pts[i][1]));
      var h = document.elementFromPoint(x, y);
      if (h && (h === el || el.contains(h))) return true;
    }
    return false;
  }
  // Layar penuh yang dibuka DI ATAS menu lagu (Daily, Credits). Menu lagu tetap ada di belakangnya,
  // jadi selama layar itu tampil, fokus controller hanya boleh berada di dalamnya
  // (kalau tidak, cincin fokus bisa "nyangkut" di kartu lagu yang sudah tertutup).
  var ROOTS = ['#daily-screen.show', '#credits-screen.show'];
  var rootAt = 0, rootVal = null;
  function activeRoot() {
    var now = performance.now();
    if (now - rootAt < 40) return rootVal;
    rootAt = now; rootVal = null;
    for (var i = 0; i < ROOTS.length; i++) {
      var el = document.querySelector(ROOTS[i]);
      if (el && el.offsetWidth > 0) { rootVal = el; break; }
    }
    return rootVal;
  }
  function usable(el) {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
    var root = activeRoot();
    if (root && !root.contains(el)) return null;
    if (el.closest('#gp-ring, #gp-hints, #gp-toast, #gp-lanes, #gp-pausehint, #gp-badges, #gp-optbadges, [inert], [aria-hidden="true"]')) return null;
    if (el.classList && el.classList.contains('card-play-btn')) return null;
    if (/backdrop/.test(el.className && el.className.baseVal === undefined ? el.className : '')) return null;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    if (r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) return null;
    if (r.width * r.height > 0.45 * window.innerWidth * window.innerHeight) return null;
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none' || parseFloat(cs.opacity) < 0.05) return null;
    if (!hitOK(el, r)) return null;
    return r;
  }

  function candidates() {
    var set = [];
    var seen = new Set();
    var list = document.querySelectorAll(SEL);
    var i, el;
    for (i = 0; i < list.length; i++) { seen.add(list[i]); }
    // elemen yang bisa diklik mouse tetapi bukan <button> (kartu, slot, dll.): cursor: pointer
    var ptr = new Map();
    var all = document.body.getElementsByTagName('*');
    for (i = 0; i < all.length; i++) {
      el = all[i];
      var tg = el.tagName;
      if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'CANVAS' || tg === 'path' || tg === 'svg' || el.ownerSVGElement) continue;
      var cur = getComputedStyle(el).cursor === 'pointer';
      ptr.set(el, cur);
      if (cur && !(el.parentElement && ptr.get(el.parentElement))) seen.add(el);
    }
    seen.forEach(function (e) {
      var r = usable(e);
      if (r) set.push({ el: e, r: r });
    });
    // buang wadah yang berisi kandidat lain (pakai yang paling spesifik)
    return set.filter(function (a) {
      for (var j = 0; j < set.length; j++) if (set[j].el !== a.el && a.el.contains(set[j].el)) return false;
      return true;
    });
  }

  function overlapLen(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }
  var OPP = { left: 'right', right: 'left', up: 'down', down: 'up' };

  // Pilih tujuan berikutnya.
  // Tahap 1: elemen yang SEBARIS (kiri/kanan) atau SEKOLOM (atas/bawah) -> ambil yang terdekat.
  // Tahap 2: bila tidak ada, ambil yang ada di dalam kerucut arah tersebut.
  // Kiri/kanan tidak akan pernah memilih elemen yang jelas-jelas ada di atas/bawah (dan sebaliknya).
  function pickDir(list, from, dir) {
    var horiz = dir === 'left' || dir === 'right';
    var cx = from.left + from.width / 2, cy = from.top + from.height / 2;
    var row = null, rowScore = Infinity, cone = null, coneScore = Infinity;
    for (var i = 0; i < list.length; i++) {
      var c = list[i], r = c.r;
      if (focusEl && (c.el === focusEl || c.el.contains(focusEl) || focusEl.contains(c.el))) continue;
      var ccx = r.left + r.width / 2, ccy = r.top + r.height / 2;
      var dx = ccx - cx, dy = ccy - cy;
      var along, across, gap, overlap, minAcross;
      if (horiz) {
        along = dir === 'right' ? dx : -dx;
        gap = dir === 'right' ? r.left - from.right : from.left - r.right;
        overlap = overlapLen(from.top, from.bottom, r.top, r.bottom);
        minAcross = Math.min(from.height, r.height);
        across = Math.abs(dy);
      } else {
        along = dir === 'down' ? dy : -dy;
        gap = dir === 'down' ? r.top - from.bottom : from.top - r.bottom;
        overlap = overlapLen(from.left, from.right, r.left, r.right);
        minAcross = Math.min(from.width, r.width);
        across = Math.abs(dx);
      }
      if (along <= 2) continue;                                   // harus benar-benar di arah itu
      var sameLine = overlap >= minAcross * 0.3;
      if (sameLine) {
        var sc1 = Math.max(0, gap) + across * 0.02;
        if (sc1 < rowScore) { rowScore = sc1; row = c; }
      } else {
        // kiri/kanan: kerucut sempit (tidak boleh turun/naik ke baris lain); atas/bawah: kerucut lebih lebar
        if (horiz ? across > along * 0.5 + from.height * 0.25 : across > along * 1.4 + from.width * 0.5) continue;
        var sc2 = along + across * 2.4;
        if (sc2 < coneScore) { coneScore = sc2; cone = c; }
      }
    }
    return row || cone;
  }

  var PREFER = ['.cp-yes', '.cs-yes', '.oc-yes', '.opt-tab[aria-selected="true"]', '#btn-resume', '#btn-go-play-again', '#btn-play-again',
    '.pk-done', '.sh-pack', '.cards-tab.on', '.ct.on', '#cards-tabs .on', '.sh-back', '#cards-back-btn'];
  function pickDefault(list) {
    if (!list.length) return null;
    var ae = document.activeElement;
    var i, j;
    if (ae && ae !== document.body) for (i = 0; i < list.length; i++) if (list[i].el === ae) return list[i];
    for (j = 0; j < PREFER.length; j++) {
      for (i = 0; i < list.length; i++) if (list[i].el.matches && list[i].el.matches(PREFER[j])) return list[i];
    }
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, best = list[0], bd = Infinity;
    for (i = 0; i < list.length; i++) {
      var r = list[i].r, d = Math.hypot(r.left + r.width / 2 - cx, (r.top + r.height / 2 - cy) * 1.2);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return best;
  }

  function navSound() {
    try { if (typeof ensureAudio === 'function') ensureAudio(); if (typeof UI_SND !== 'undefined' && UI_SND.hover) UI_SND.hover(0); else if (typeof UI_SND !== 'undefined' && UI_SND.chip) UI_SND.chip(0); } catch (e) { /* abaikan */ }
  }
  function ringStillValid() {
    if (!focusEl || !focusEl.isConnected) return false;
    var root = activeRoot();
    if (root && !root.contains(focusEl)) return false;
    var r = focusEl.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(focusEl);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  function scrollRegion(from) {
    var el = from || document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    while (el && el !== document.body) {
      var cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4) return el;
      el = el.parentElement;
    }
    return null;
  }

  var lastMove = null;          // { from, to, dir }: supaya menekan arah sebaliknya selalu kembali ke asal
  function moveFocus(dir, filter) {
    // 1) slider: kiri/kanan mengubah nilai
    if (focusEl && focusEl.matches && focusEl.matches('input[type=range]') && (dir === 'left' || dir === 'right')) {
      adjustRange(focusEl, dir === 'right' ? 1 : -1);
      return;
    }
    // 2) pemutar kartu (viewer kartu / pilih pack di shop): kiri/kanan = panah keyboard bawaan game
    if ((dir === 'left' || dir === 'right') && keyBrowseActive()) {
      if (sendKey(dir === 'right' ? 'ArrowRight' : 'ArrowLeft')) return;
    }
    var list = candidates();
    if (filter) list = list.filter(filter);
    if (!list.length) return;
    if (!focusEl || !ringStillValid()) {
      var d0 = pickDefault(list);
      if (d0) { ringShow(d0.el); navSound(); }
      return;
    }
    // balik arah = kembali persis ke elemen sebelumnya (kalau masih ada)
    if (lastMove && lastMove.to === focusEl && OPP[lastMove.dir] === dir && lastMove.from.isConnected) {
      var back = null;
      for (var b = 0; b < list.length; b++) if (list[b].el === lastMove.from) { back = list[b]; break; }
      if (back) { var prevEl = focusEl; ringShow(back.el); lastMove = { from: prevEl, to: back.el, dir: dir }; navSound(); return; }
    }
    var from = ringTarget(focusEl).getBoundingClientRect();
    var next = pickDir(list, from, dir);
    if (next) {
      var oldEl = focusEl;
      ringShow(next.el);
      lastMove = { from: oldEl, to: next.el, dir: dir };
      keepVisible(next.el);
      navSound();
      return;
    }
    // tidak ada kandidat: coba gulir wadah, lalu cari lagi
    if (dir === 'up' || dir === 'down') {
      var sc = scrollRegion(focusEl);
      if (sc) {
        var before = sc.scrollTop;
        sc.scrollBy({ top: (dir === 'down' ? 1 : -1) * Math.max(80, sc.clientHeight * 0.6), behavior: 'auto' });
        if (sc.scrollTop !== before) {
          setTimeout(function () {
            if (!focusEl) return;
            var l2 = candidates();
            if (filter) l2 = l2.filter(filter);
            var n2 = pickDir(l2, ringTarget(focusEl).getBoundingClientRect(), dir);
            if (n2) { var o2 = focusEl; ringShow(n2.el); lastMove = { from: o2, to: n2.el, dir: dir }; navSound(); }
          }, 60);
        }
      }
    }
  }
  // gulir HANYA wadah yang memang bisa digulir (jangan menggeser halaman / modal)
  function keepVisible(el) {
    var sc = scrollRegion(el.parentElement);
    if (!sc) return;
    var r = el.getBoundingClientRect(), b = sc.getBoundingClientRect();
    if (r.top < b.top + 4) sc.scrollTop -= (b.top + 4 - r.top);
    else if (r.bottom > b.bottom - 4) sc.scrollTop += (r.bottom - (b.bottom - 4));
  }

  function adjustRange(inp, sign) {
    var step = Number(inp.step) || 1, min = Number(inp.min) || 0, max = Number(inp.max);
    if (!isFinite(max)) max = 100;
    var v = Math.min(max, Math.max(min, Number(inp.value) + sign * step));
    if (v === Number(inp.value)) return;
    inp.value = String(v);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    navSound();
  }

  function sendKey(code, key) {
    var t = (document.activeElement && document.activeElement !== document.body) ? document.activeElement : document.body;
    var init = { code: code, key: key || code, bubbles: true, cancelable: true, composed: true };
    var ev = new KeyboardEvent('keydown', init);
    t.dispatchEvent(ev);
    var handled = ev.defaultPrevented;
    try { t.dispatchEvent(new KeyboardEvent('keyup', init)); } catch (e) { /* abaikan */ }
    return handled;
  }
  function keyBrowseActive() {
    return !!(document.querySelector('#card-viewer.show') || (document.querySelector('.op-arrow.l') && document.querySelector('.op-arrow.l').offsetWidth > 0));
  }

  function activate() {
    if (focusEl && ringStillValid()) {
      var el = focusEl;
      if (el.matches('input[type=range]')) return;
      if (el.matches('input[type=text], input[type=search], textarea')) { el.focus(); return; }
      el.click();
      return;
    }
    var list = candidates();
    var d = pickDefault(list);
    if (d) { ringShow(d.el); navSound(); }
  }

  var BACK_SEL = ['#btn-back', '#btn-go-back', '.cp-x', '.opt-x', '.md-x', '.sh-mx', '.sh-back', '#cards-back-btn', '.oc-no', '.cs-no', '#back-to-main-btn',
    '[aria-label="Back"]', '[aria-label="Close"]', '.pk-done'];
  function goBack() {
    if (sendKey('Escape', 'Escape')) return true;
    for (var i = 0; i < BACK_SEL.length; i++) {
      var els = document.querySelectorAll(BACK_SEL[i]);
      for (var j = 0; j < els.length; j++) if (usable(els[j])) { els[j].click(); return true; }
    }
    return false;
  }

  function tabStep(dir) {
    try {
      if (optionEl && optionEl.classList.contains('show') && typeof selectOptTab === 'function') { selectOptTab(optTabIdx + dir, true); navSound(); ringTabFocus(); return true; }
    } catch (e) { /* abaikan */ }
    var groups = ['#cards-tabs', '[role="tablist"]'];
    for (var g = 0; g < groups.length; g++) {
      var box = document.querySelector(groups[g]);
      if (!box || !box.offsetWidth) continue;
      var tabs = Array.prototype.slice.call(box.children).filter(function (t) { return t.offsetWidth > 0; });
      if (tabs.length < 2) continue;
      var idx = -1;
      tabs.forEach(function (t, i) { if (t.classList.contains('on') || t.classList.contains('active') || t.getAttribute('aria-selected') === 'true') idx = i; });
      if (idx < 0) idx = 0;
      var n = tabs[Math.max(0, Math.min(tabs.length - 1, idx + dir))];
      if (n && n !== tabs[idx]) { n.click(); navSound(); setTimeout(function () { if (focusEl) ringPlace(); }, 50); return true; }
      return true;
    }
    return false;
  }
  function ringTabFocus() {
    setTimeout(function () {
      try { var t = optTabEls[optTabIdx]; if (t && usable(t)) ringShow(t); } catch (e) { /* abaikan */ }
    }, 30);
  }

  /* ---------------------------------------------------------------------- *
   * 8. Tombol di layar: aksi per lapisan
   * ---------------------------------------------------------------------- */
  function clickId(id) {
    var el = document.getElementById(id);
    if (el && usable(el)) { el.click(); return true; }
    return false;
  }
  function songStep(d) { try { stepCarousel(d); } catch (e) { /* abaikan */ } }
  function songBegin() {
    try {
      if (selectedCardEl && selectedCardEl._song) {
        var ev = new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true, cancelable: true });
        selectedCardEl.dispatchEvent(ev);
      }
    } catch (e) { /* abaikan */ }
  }
  function wakeAudio() {
    try {
      if (typeof ensureAudio === 'function') ensureAudio();
      if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if (typeof unlockMusic === 'function') unlockMusic();
    } catch (e) { /* abaikan */ }
  }

  var songRing = false; // di layar lagu: true bila fokus ada di tombol header (bukan carousel)

  function onPress(btn) {
    if (padRebind >= 0) { finishPadRebind(btn); return; }
    wakeAudio();
    var L = layer();

    if (L === 'play') {
      if (btn === BTN_MENU) { try { pauseGame(); } catch (e) { /* abaikan */ } return; }
      var ls = lanesOf(btn);
      for (var i = 0; i < ls.length; i++) { padLaneDown[ls[i]] = (padLaneDown[ls[i]] || 0) + 1; try { laneDown(ls[i]); } catch (e) { /* abaikan */ } }
      return;
    }
    if (L === 'busy') return;
    if (L === 'oshi') { oshiPress(btn); return; }
    if (L === 'pack') {
      if (btn === 0 || btn === 1 || btn === BTN_MENU || btn === 15) sendKey('Enter', 'Enter');
      else if (btn === 3 || btn === 2) { var sk = document.querySelector('.pk-skip'); if (sk && usable(sk)) sk.click(); }
      return;
    }
    if (L === 'tz') { if (btn === 0 || btn === 1 || btn === BTN_MENU) sendKey('Enter', 'Enter'); return; }
    if (L === 'title') {
      if (btn === 0 || btn === BTN_MENU) clickId('play-btn');
      return;
    }

    if (L === 'songs') {
      switch (btn) {
        case 0: if (songRing && focusEl && ringStillValid()) activate(); else songBegin(); return;
        case 1: if (songRing) { songRing = false; ringHide(); } else clickId('back-to-main-btn'); return;
        case 2: clickId('shop-btn'); return;
        case 3: clickId('my-cards-btn'); return;
        case 4: clickId('daily-btn'); return;
        case 5: clickId('sort-btn'); return;
        case 8: clickId('sort-btn'); return;
        case BTN_MENU: clickId('option-btn'); return;
        case 6: songStep(-5); return;
        case 7: songStep(5); return;
        default: break;
      }
    }

    // lapisan 'ui' (dan tombol arah di 'songs')
    var dir = btn === 12 ? 'up' : btn === 13 ? 'down' : btn === 14 ? 'left' : btn === 15 ? 'right'
      : btn === 100 ? 'left' : btn === 101 ? 'right' : btn === 102 ? 'up' : btn === 103 ? 'down' : null;
    if (dir) { navPress(dir, L, false); return; }

    if (L === 'ui') {
      if (btn === 0) activate();
      else if (btn === 1) goBack();
      else if (btn === BTN_MENU) { if (modeNow() === 'paused') goBack(); }
      else if (btn === 4) tabStep(-1);
      else if (btn === 5) tabStep(1);
      else if (btn === 3) { /* Y: cadangan */ }
    }
  }

  // PILIH OSHI: kiri/kanan = ganti kartu, LB/RB = ganti team, LT/RT = loncat 5, A = pilih, B = batal
  function oshiPress(btn) {
    var P = window.OshiPick;
    if (!P) return;
    var st = oshiState();
    if (st === 'intro' || st === 'done') return;
    var left = btn === 14 || btn === 100, right = btn === 15 || btn === 101;
    if (st === 'confirm') {
      if (left) P.move(-1);
      else if (right) P.move(1);
      else if (btn === 0 || btn === BTN_MENU) P.choose();
      else if (btn === 1) P.back();
      return;
    }
    if (left) P.step(-1);
    else if (right) P.step(1);
    else if (btn === 4) P.team(-1);
    else if (btn === 5) P.team(1);
    else if (btn === 6) P.step(-5);
    else if (btn === 7) P.step(5);
    else if (btn === 0 || btn === BTN_MENU) P.choose();
  }

  var lastNav = { axis: '', t: 0 };
  function navPress(dir, L, isRepeat) {
    if (L === 'oshi') {
      if (dir === 'left') oshiPress(14);
      else if (dir === 'right') oshiPress(15);
      return;
    }
    var axis = (dir === 'left' || dir === 'right') ? 'h' : 'v';
    var now = performance.now();
    // D-pad fisik sering menekan 2 arah sekaligus saat miring: abaikan sumbu lain yang muncul <70 ms setelahnya
    if (!isRepeat && lastNav.axis && lastNav.axis !== axis && now - lastNav.t < 70) return;
    lastNav = { axis: axis, t: now };

    if (L === 'songs') {
      if (!songRing) {
        if (dir === 'left') { songStep(-1); return; }
        if (dir === 'right') { songStep(1); return; }
        if (dir === 'up') { // naik ke tombol header
          songRing = true;
          lastMove = null;
          var list = candidates().filter(function (c) { return !c.el.closest('#song-grid'); });
          var d = pickDefault(list);
          if (d) { ringShow(d.el); navSound(); } else songRing = false;
        }
        return;
      }
      // fokus di header: kiri/kanan/atas hanya antar tombol header; bawah kembali ke carousel
      if (dir === 'down') {
        var before = focusEl;
        moveFocus('down');
        if (!focusEl || before === focusEl || (focusEl.closest && focusEl.closest('#song-grid'))) { songRing = false; ringHide(); lastMove = null; }
        return;
      }
      moveFocus(dir, function (c) { return !c.el.closest('#song-grid'); });
      return;
    }
    moveFocus(dir);
  }

  /* ---------------------------------------------------------------------- *
   * 9. Loop utama (polling)
   * ---------------------------------------------------------------------- */
  var padLaneDown = [0, 0, 0, 0];
  var held = {};                       // arah -> { t0, tl }
  var DIRS = [['up', 12, 102], ['down', 13, 103], ['left', 14, 100], ['right', 15, 101]];
  var padRebind = -1;
  var layerSig = '';
  var lastLayout = 0;

  function onRelease(btn) {
    var ls = lanesOf(btn);
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      if (padLaneDown[l] > 0) {
        padLaneDown[l]--;
        if (padLaneDown[l] === 0) { try { laneUp(l); } catch (e) { /* abaikan */ } }
      }
    }
  }
  function releaseAllPad() {
    for (var l = 0; l < 4; l++) {
      if (padLaneDown[l] > 0) { padLaneDown[l] = 0; try { laneUp(l); } catch (e) { /* abaikan */ } }
    }
  }

  function repeatNav(now, L, st) {
    if (L === 'play' || L === 'busy' || L === 'pack' || L === 'tz' || L === 'title') { held = {}; return; }
    var i, newest = null, newestT = -1;
    for (i = 0; i < DIRS.length; i++) {
      var d = DIRS[i], on = st.cur[d[1]] || st.cur[d[2]];
      if (!on) { delete held[d[0]]; continue; }
      var h = held[d[0]];
      if (!h) { held[d[0]] = { t0: now, tl: now }; h = held[d[0]]; }
      if (h.t0 > newestT) { newestT = h.t0; newest = d[0]; }
    }
    if (newest) {
      var hn = held[newest];
      var delay = hn.rep ? (L === 'oshi' ? (oshiState() === 'confirm' ? 260 : 135) : L === 'songs' && !songRing ? 120 : 105) : (L === 'oshi' ? 340 : 380);
      if (now - hn.tl >= delay) { hn.tl = now; hn.rep = true; navPress(newest, L, true); }
    }
    // stik kanan: gulir wadah yang bisa digulir
    var ry = st.ry || 0;
    if (Math.abs(ry) > 0.35 && (L === 'ui')) {
      var sc = scrollRegion(focusEl);
      if (sc) sc.scrollTop += ry * 18;
    }
    // stik kanan kiri/kanan di layar oshi = geser cepat
    if (L === 'oshi' && oshiState() === 'browse') {
      var orx = st.rx || 0;
      if (Math.abs(orx) > 0.6) {
        var oh = held.ors;
        if (!oh) { held.ors = { t0: now, tl: now }; oshiPress(orx > 0 ? 15 : 14); }
        else if (now - oh.tl > 95) { oh.tl = now; oshiPress(orx > 0 ? 15 : 14); }
      } else delete held.ors;
    } else delete held.ors;
    // stik kanan kiri/kanan di layar lagu = loncat cepat
    if (L === 'songs' && !songRing) {
      var rx = st.rx || 0;
      if (Math.abs(rx) > 0.7) {
        var key = 'rs';
        var hh = held[key];
        if (!hh) { held[key] = { t0: now, tl: now }; songStep(rx > 0 ? 1 : -1); }
        else if (now - hh.tl > 90) { hh.tl = now; songStep(rx > 0 ? 1 : -1); }
      } else delete held.rs;
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    var gps = getPads();
    var any = false;
    for (var gi = 0; gi < gps.length; gi++) {
      var gp = gps[gi];
      if (!gp || !gp.connected) { if (states[gi]) { delete states[gi]; } continue; }
      any = true;
      var st = states[gi];
      if (!st) { st = states[gi] = { cur: new Array(NB), prev: new Array(NB) }; for (var z = 0; z < NB; z++) { st.cur[z] = false; st.prev[z] = false; } }
      var t = st.prev; st.prev = st.cur; st.cur = t;
      readPad(gp, st);
      var changed = false;
      for (var b = 0; b < NB; b++) {
        if (st.cur[b] === st.prev[b]) continue;
        changed = true;
        if (st.cur[b]) {
          if (activeIdx !== gi || padType !== typeOfPad(gp)) { activeIdx = gi; padType = typeOfPad(gp); lastPadName = niceName(gp); layerSig = ''; }
          if (device !== 'pad') setDevice('pad');
          onPress(b);
        } else onRelease(b);
      }
      if (gi === activeIdx || activeIdx < 0) repeatNav(now, layer(), st);
    }
    if (!any && (padLaneDown[0] || padLaneDown[1] || padLaneDown[2] || padLaneDown[3])) releaseAllPad();

    // sinkronkan layer + petunjuk
    var L = layer();
    var osig = overlaySig();
    var sig = L + '|' + osig + '|' + device + '|' + padType + '|' + (any ? 1 : 0) + (L === 'oshi' ? '|' + oshiState() : '');
    if (sig !== layerSig) {
      var structural = (L + '|' + osig) !== lastStruct;   // lapisan/overlay berubah (bukan sekadar ganti perangkat)
      lastStruct = L + '|' + osig;
      layerSig = sig;
      onLayerChange(L, structural);
    }
    if (focusEl) {
      if (device !== 'pad') ringHide();
      else if (!focusEl.isConnected || !ringStillValid()) { ringHide(); autoTries = 0; }
      else ringPlace();
    }
    if (L === 'ui' && device === 'pad' && !focusEl && autoTries < 14 && now - autoT > 220) { autoT = now; autoTries++; autoFocus(); }
    if (L === 'play' || modeNow() === 'starting') updateLaneHints(now, L);
    else if (laneHintsEl.classList.contains('on')) laneHintsEl.classList.remove('on');
    if (hintsPending && L === 'songs' && !menuIntroBusy()) renderHints(L);
    updatePauseHint(L);
    updateBadges(L);
    updateOptBadges(L);
    refreshOptStatus(now);
  }
  var autoT = 0, autoTries = 0, lastStruct = '';
  function autoFocus() {
    if (padRebind >= 0) return;
    var list = candidates();
    var d = pickDefault(list);
    if (d) ringShow(d.el);
  }

  function onLayerChange(L, structural) {
    renderHints(L);
    if (!structural) return;          // hanya ganti ikon/perangkat: jangan reset fokus
    if (L !== 'ui') { if (!(L === 'songs' && songRing)) ringHide(); }
    if (L !== 'songs') songRing = false;
    lastMove = null;
    autoTries = 0;
    if (L === 'ui' && device === 'pad') { ringHide(); autoT = performance.now(); }
  }

  /* ---------------------------------------------------------------------- *
   * 10. Bar petunjuk tombol
   * ---------------------------------------------------------------------- */
  // setiap petunjuk: [aksi, label]; aksi -> ikon sesuai perangkat
  var PAD_ACT = {
    confirm: [0], back: [1], x: [2], y: [3], tabs: [4, 5], view: [8], menu: [BTN_MENU],
    nav: [12], hnav: [14, 15], lstick: [100], jump: [6, 7]
  };
  var KB_ACT = {
    confirm: ['Enter'], back: ['Escape'], hnav: ['ArrowLeft', 'ArrowRight'], nav: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
  };
  var HINTS_PAD = {
    title: [['confirm', 'Play']],
    songs: [['hnav', 'Browse'], ['jump', 'Skip 5'], ['confirm', 'Select']],
    ui: [['nav', 'Move'], ['confirm', 'Select'], ['back', 'Back']],
    pack: [['confirm', 'Next']], // Skip (Y) = lencana yang menempel di tombol Skip, lihat BADGES
    tz: [['confirm', 'Continue']],
    oshi: [['hnav', 'Browse'], ['tabs', 'Team'], ['confirm', 'Choose']],
    oshiConfirm: [['hnav', 'Move'], ['confirm', 'Select'], ['back', 'Cancel']]
  };
  var HINTS_KB = {
    title: [['confirm', 'Play']],
    songs: [['hnav', 'Browse'], ['confirm', 'Select']],
    ui: [['back', 'Back']],
    pack: [['confirm', 'Next']],
    tz: [['confirm', 'Continue']],
    oshi: [['hnav', 'Browse'], ['confirm', 'Choose']],
    oshiConfirm: [['hnav', 'Move'], ['confirm', 'Select'], ['back', 'Cancel']]
  };
  function actGlyphs(act, set) {
    if (set === 'kb') return (KB_ACT[act] || []).map(function (c) { return kbGlyphHTML(c, 'gp-g-sm'); }).join('');
    var ids = PAD_ACT[act] || [];
    if (act === 'nav' || act === 'hnav') return img(IMG + padType + '/dpad.png', 'D-pad', 'gp-g-sm');
    return ids.map(function (i) { return padGlyphHTML(i, 'gp-g-sm'); }).join('');
  }
  // Animasi masuk menu lagu (transitions.js): header turun -> kartu lagu naik -> panel member di bawah.
  // Selama itu berjalan, semua indikator controller (lencana tombol + bar petunjuk) ditahan,
  // baru muncul setelah SEMUA UI menu utama selesai tampil.
  var hintsPending = false;
  function menuIntroBusy() {
    var menu = document.getElementById('menu-screen');
    if (!menu || menu.style.display === 'none') return false;
    if (menu.classList.contains('mn-in') || menu.classList.contains('mn-hold')) return true;
    if (document.body.classList.contains('sq-hold')) return true;
    var bar = document.getElementById('squad-bar');
    if (bar && bar.classList.contains('sq-in')) return true;
    return false;
  }
  function renderHints(L) {
    var show = (device === 'pad' || device === 'kb') && L !== 'play' && L !== 'busy';
    if (show && L === 'songs' && menuIntroBusy()) { hintsPending = true; hintsEl.classList.remove('on'); return; }
    hintsPending = false;
    if (!show) { hintsEl.classList.remove('on'); return; }
    var set = device === 'kb' ? 'kb' : padType;
    var table = device === 'kb' ? HINTS_KB : HINTS_PAD;
    if (L === 'oshi') {
      var ost = oshiState();
      if (ost !== 'browse' && ost !== 'confirm') { hintsEl.classList.remove('on'); return; } // tunggu animasi masuk selesai
    }
    var rows = (L === 'oshi' && oshiState() === 'confirm' ? table.oshiConfirm : table[L] || table.ui).slice();
    if (L === 'ui' && device === 'pad') {
      try {
        if (optionEl && optionEl.classList.contains('show')) { rows = [['nav', 'Move'], ['confirm', 'Select'], ['back', 'Close'], ['tabs', 'Tab']]; }
        else if (modeNow() === 'paused') rows = [['nav', 'Move'], ['confirm', 'Select'], ['menu', 'Resume']];
        else if (document.querySelector('#cards-tabs') && shown(document.getElementById('cards-screen'))) rows = [['nav', 'Move'], ['confirm', 'Select'], ['back', 'Back'], ['tabs', 'Tab']];
      } catch (e) { /* abaikan */ }
    }
    if (L === 'ui' && device === 'kb') {
      if (modeNow() === 'paused') rows = [['back', 'Resume']];
      else if (document.querySelector('.sh-screen.show') && !document.querySelector('#center-stage.show, .sh-modal')) rows = [];
    }
    if (!rows.length) { hintsEl.classList.remove('on'); return; }
    var html = rows.map(function (r) {
      return '<span class="gp-h"><span class="gp-gs">' + actGlyphs(r[0], set) + '</span><b>' + esc(r[1]) + '</b></span>';
    }).join('');
    hintsEl.innerHTML = html;
    hintsEl.classList.add('on');
  }
  function refreshAll() {
    layerSig = '';
    paintOptionBlock();
    decorateKeyButtons();
  }

  function updatePauseHint(L) {
    var btn = document.getElementById('pause-btn');
    var on = L === 'play' && (device === 'pad' || device === 'kb') && btn && btn.offsetWidth > 0;
    if (!on) { pauseHintEl.classList.remove('on'); return; }
    var sig = device + padType;
    if (pauseHintEl.getAttribute('data-sig') !== sig) {
      pauseHintEl.setAttribute('data-sig', sig);
      pauseHintEl.innerHTML = device === 'kb' ? kbGlyphHTML('Escape', 'gp-g-sm') : padGlyphHTML(BTN_MENU, 'gp-g-sm');
    }
    var r = btn.getBoundingClientRect();
    pauseHintEl.style.transform = 'translate(' + (r.left + r.width / 2) + 'px,' + (r.bottom + 4) + 'px) translateX(-50%)';
    pauseHintEl.classList.add('on');
  }

  function updateBadges(L) {
    var onSongs = L === 'songs' && !menuIntroBusy();
    var onPack = L === 'pack';
    var on = device === 'pad' && (onSongs || onPack);
    if (!on) {
      if (badgesEl.classList.contains('on')) badgesEl.classList.remove('on');
      // reset supaya animasi pop-in lencana main lagi saat muncul setelah menu selesai
      for (var h = 0; h < badgeCells.length; h++) badgeCells[h].classList.remove('vis');
      return;
    }
    if (badgeSig !== padType) {
      badgeSig = padType;
      badgeCells.forEach(function (c, i) { c.innerHTML = padGlyphHTML(BADGES[i][1]); });
    }
    for (var i = 0; i < BADGES.length; i++) {
      var cell = badgeCells[i];
      var lay = BADGES[i][2] || 'songs';
      if ((lay === 'songs' && !onSongs) || (lay === 'pack' && !onPack)) { cell.classList.remove('vis'); continue; }
      var key = BADGES[i][0];
      var el = key.charAt(0) === '.' ? document.querySelector(key) : document.getElementById(key);
      var vis = false;
      if (el && el.offsetWidth > 0) {
        var r = el.getBoundingClientRect();
        var cs = getComputedStyle(el);
        // tombol Skip pack memudar masuk: lencana baru muncul saat tombolnya sudah terlihat jelas
        if (r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight && cs.visibility !== 'hidden' && (lay !== 'pack' || parseFloat(cs.opacity) > 0.7)) {
          var size = Math.max(26, Math.min(38, r.height * 0.5));
          var x = Math.max(3, r.left - size * 0.3);
          var y = Math.max(3, r.top - size * 0.5);
          cell.style.setProperty('--bs', size + 'px');
          cell.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
          vis = true;
        }
      }
      cell.classList.toggle('vis', vis);
    }
    badgesEl.classList.add('on');
  }

  // Menu Option: tampil hanya saat controller dipakai dan kartu Option sudah selesai animasi masuk ('ready').
  function updateOptBadges(L) {
    var ov = document.getElementById('option-overlay');
    var on = device === 'pad' && L === 'ui' && !!ov && ov.classList.contains('show') && ov.classList.contains('ready');
    syncOptTip(ov, on);
    if (!on) {
      if (optBadgesEl.classList.contains('on')) optBadgesEl.classList.remove('on');
      for (var h = 0; h < optBadgeCells.length; h++) optBadgeCells[h].classList.remove('vis');
      return;
    }
    if (optBadgeSig !== padType) {
      optBadgeSig = padType;
      optBadgeCells.forEach(function (c, i) { c.innerHTML = padGlyphHTML(OPT_BADGES[i]); });
    }
    var side = ov.querySelector('.opt-side');
    var xb = ov.querySelector('.opt-x');
    var size = Math.max(26, Math.min(36, window.innerHeight * 0.055));
    var spots = [null, null, null];
    if (side && side.offsetWidth > 0) {
      var sr = side.getBoundingClientRect();
      spots[0] = [sr.left - size * 0.15, sr.top - size * 0.5];                // LB: sudut kiri atas sidebar
      spots[1] = [sr.right - size * 0.9, sr.top - size * 0.5];                // RB: sudut kanan atas sidebar
    }
    if (xb && xb.offsetWidth > 0) {
      var xr = xb.getBoundingClientRect();
      spots[2] = [xr.left - size - 8, xr.top + xr.height / 2 - size / 2];     // B: di kiri tombol X
    }
    for (var i = 0; i < optBadgeCells.length; i++) {
      var cell = optBadgeCells[i], sp = spots[i];
      if (sp) {
        cell.style.setProperty('--bs', size + 'px');
        cell.style.transform = 'translate(' + Math.max(3, sp[0]).toFixed(1) + 'px,' + Math.max(3, sp[1]).toFixed(1) + 'px)';
      }
      cell.classList.toggle('vis', !!sp);
    }
    optBadgesEl.classList.add('on');
  }

  // teks "ESC to close" di sidebar Option disembunyikan saat controller dipakai (sudah ada lencana LB/RB/B);
  // dikembalikan bila memakai keyboard / mouse
  function syncOptTip(ov, on) {
    var tip = ov && ov.querySelector('.opt-side-tip');
    if (!tip) return;
    if (tip !== optTipEl) { optTipEl = tip; optTipOrig = tip.innerHTML; optTipSig = ''; }
    var want = on ? 'pad' : '';
    if (want === optTipSig) return;
    optTipSig = want;
    tip.innerHTML = on ? '' : optTipOrig;
  }

  /* ---------------------------------------------------------------------- *
   * 11. Ikon tombol di bawah lajur
   * ---------------------------------------------------------------------- */
  var laneSig = '', laneLayoutAt = 0, laneDimAt = 0, lastLaneMode = '';
  function updateLaneHints(now, L) {
    var wantPad = device === 'pad';
    var wantKb = device === 'kb' || device === 'mouse';
    if (!(wantPad || wantKb) || !ensureProbes()) { laneHintsEl.classList.remove('on'); return; }
    var sig = (wantPad ? 'p' + padType + lanes.map(function (l) { return l[0]; }).join('.') : 'k' + (typeof OPT !== 'undefined' ? OPT.keys.join('.') : ''));
    if (sig !== laneSig) {
      laneSig = sig;
      for (var i = 0; i < 4; i++) {
        laneHintCells[i].innerHTML = wantPad ? padGlyphHTML(lanes[i][0]) : kbGlyphHTML(OPT.keys[i]);
      }
    }
    if (modeNow() !== lastLaneMode) { lastLaneMode = modeNow(); laneDimAt = now; laneHintsEl.classList.remove('dim'); }
    if (now - laneDimAt > 7000) laneHintsEl.classList.add('dim');
    if (now - laneLayoutAt > 120) {
      laneLayoutAt = now;
      var F = FIELD;
      if (F && F.lw) {
        var rects = [];
        for (var k = 0; k < 4; k++) {
          probes[k].style.left = (F.cx + (k - 1.5) * F.lw) + 'px';
          probes[k].style.top = (F.hitY + F.recH * 1.25) + 'px';
          rects.push(probes[k].getBoundingClientRect());
        }
        var w = Math.abs(rects[1].left - rects[0].left);
        var size = Math.max(34, Math.min(84, w * 0.62));
        laneHintsEl.style.setProperty('--gs', size + 'px');
        for (var q = 0; q < 4; q++) {
          laneHintCells[q].style.transform = 'translate(' + rects[q].left + 'px,' + rects[q].top + 'px) translate(-50%,0)';
        }
      }
    }
    for (var p = 0; p < 4; p++) {
      var down = false;
      try { down = pressedLanes.has(p); } catch (e) { /* abaikan */ }
      laneHintCells[p].classList.toggle('down', down);
    }
    laneHintsEl.classList.add('on');
  }

  /* ---------------------------------------------------------------------- *
   * 12. Option > CONTROLS
   * ---------------------------------------------------------------------- */
  var optBlock = null, optBtns = [], optMsg = null, optStatus = null;
  var KB_MSG_DEFAULT = null;

  function buildOptionBlock() {
    var pane = document.getElementById('opt-pane-keys');
    if (!pane || optBlock) return;
    var tag = pane.querySelector('.opt-pane-h span');
    if (tag) tag.textContent = 'Pick the key or controller button for each lane.';
    optBlock = document.createElement('div');
    optBlock.className = 'opt-set opt-keyset gp-padset';
    optBlock.style.setProperty('--k', '2');
    optBlock.style.setProperty('--ic', '#9ad4ff');
    optBlock.innerHTML =
      '<span class="opt-ico"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21.58 16.09l-1.09-7.66A3.996 3.996 0 0 0 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/></svg></span>' +
      '<div class="opt-txt"><span class="opt-label">Controller Buttons</span><span class="opt-desc" id="gp-opt-msg"></span></div>' +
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
        padRebind = padRebind === i ? -1 : i;
        paintOptionBlock();
      });
    });
    optBlock.querySelector('#gp-opt-reset').addEventListener('click', function () {
      padRebind = -1; lanes = DEFAULT_LANES.map(function (l) { return l.slice(); }); saveLanes(); paintOptionBlock();
    });
    paintOptionBlock();
  }
  function lanesAreDefault() {
    return lanes.every(function (l, i) { return l.length === DEFAULT_LANES[i].length && l.every(function (b, k) { return b === DEFAULT_LANES[i][k]; }); });
  }
  function paintOptionBlock() {
    if (!optBlock) return;
    optBtns.forEach(function (b, i) {
      if (i === padRebind) { b.textContent = '...'; b.classList.add('waiting'); return; }
      b.classList.remove('waiting');
      b.innerHTML = '<span class="gp-bindrow">' + lanes[i].slice(0, 2).map(function (n) { return padGlyphHTML(n, 'gp-g-key'); }).join('') + '</span>';
    });
    var rs = optBlock.querySelector('#gp-opt-reset');
    if (rs) rs.style.visibility = lanesAreDefault() ? 'hidden' : '';
    optStatusText();
  }
  function optStatusText() {
    if (!optMsg) return;
    if (padRebind >= 0) { optMsg.textContent = 'Press a controller button for this lane (' + (padType === 'ps' ? 'Options' : 'Menu') + ' to cancel).'; return; }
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
    var i = padRebind;
    if (btn === BTN_MENU) { padRebind = -1; paintOptionBlock(); return; }
    padRebind = -1;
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

  /* ---------------------------------------------------------------------- *
   * 13. Getaran controller
   * ---------------------------------------------------------------------- */
  var lastRumble = 0;
  function rumble(ms) {
    try {
      if (device !== 'pad') return;
      if (typeof OPT !== 'undefined' && !OPT.vib) return;
      var now = performance.now();
      if (now - lastRumble < 70) return;
      lastRumble = now;
      var gp = activePad();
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
    activeIdx = gp.index;
    padType = typeOfPad(gp);
    lastPadName = niceName(gp);
    toast(padGlyphHTML(0, 'gp-g-sm') + '<span>' + esc(lastPadName) + ' connected</span>');
    layerSig = '';
    paintOptionBlock();
  });
  window.addEventListener('gamepaddisconnected', function (e) {
    releaseAllPad();
    if (activeIdx === e.gamepad.index) activeIdx = -1;
    toast('<span>Controller disconnected</span>');
    if (modeNow() === 'playing' || modeNow() === 'countdown') { try { pauseGame(); } catch (err) { /* abaikan */ } }
    if (device === 'pad') setDevice(coarse ? 'touch' : 'mouse');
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
    lanes: function () { return lanes.map(function (l) { return l.slice(); }); },
    device: function () { return device; },
    type: function () { return padType; },
    glyph: padGlyphHTML,
    key: kbGlyphHTML
  };
})();