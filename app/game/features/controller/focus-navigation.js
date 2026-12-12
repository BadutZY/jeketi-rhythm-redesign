/* ==========================================================================
   FOCUS NAVIGATION
   --------------------------------------------------------------------------
   Lapisan UI yang sedang aktif dan navigasi fokus spasial (D-pad / stik).
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const { ringEl } = kit;
  Object.assign(kit, {
    shown, overlaySig, modeNow, oshiState, layer, ringPlace, ringShow, ringHide, usable, candidates,
    pickDefault, navSound, ringStillValid, scrollRegion, moveFocus, sendKey, activate, goBack,
    tabStep
  });

  /* ---------------------------------------------------------------------- *
   * 6. Lapisan (layer) UI yang sedang aktif
   * ---------------------------------------------------------------------- */
  function shown(el) {
    return !!el && el.style.display !== 'none' && el.offsetWidth > 0 && el.offsetHeight > 0;
  }
  var OVERLAYS = [
    '#option-overlay.show', '#confirm-play.show', '#mods-panel.show', '#daily-screen.show', '#credits-screen.show',
    '.sh-screen.show', '#card-viewer.show', '#member-sheet.show', '#sell-confirm', '.sh-modal', '#center-stage.show', '#lineup-editor.show',
    '#lb-pop.show', '#lb-name.show', '#pause-overlay.show', '#results.show', '#gifts-overlay', '#vs-players.show', '#vs-results.show'
  ];
  function overlaySig() {
    var s = '';
    for (var i = 0; i < OVERLAYS.length; i++) {
      var el = document.querySelector(OVERLAYS[i]);
      if (el && el.offsetWidth > 0) s += i + ',';
    }
    if (shown(document.getElementById('cards-screen'))) s += 'cards,';
    // PICK CENTER sudah memilih kartu (konfirmasi YES / NO): ganti 'lapisan' supaya cincin fokus pindah ke tombol YES
    if (document.querySelector('#center-stage.show.confirm')) s += 'csc,';
    return s;
  }
  function modeNow() { try { return mode; } catch (e) { return 'idle'; } }
  // Layar PILIH OSHI (features/shop) membuka window.OshiPick selama tampil.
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
  kit.focusEl = null;

  function ringTarget(el) {
    if (el.matches && el.matches('input[type=range]')) return el.closest('.opt-set') || el;
    return el;
  }
  function ringPlace() {
    if (!kit.focusEl) return;
    var r = ringTarget(kit.focusEl).getBoundingClientRect();
    var pad = 5;
    ringEl.style.transform = 'translate(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px)';
    ringEl.style.width = (r.width + pad * 2) + 'px';
    ringEl.style.height = (r.height + pad * 2) + 'px';
    var br = parseFloat(getComputedStyle(ringTarget(kit.focusEl)).borderTopLeftRadius) || 10;
    ringEl.style.borderRadius = Math.min(br + pad, 40) + 'px';
  }
  function ringShow(el) {
    kit.focusEl = el;
    try { el.focus({ preventScroll: true }); } catch (e) { /* abaikan */ }
    ringPlace();
    ringEl.classList.add('on');
  }
  function ringHide() {
    kit.focusEl = null;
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
    if (el.closest('#gp-ring, #gp-hints, #gp-toast, #gp-lanes, #gp-pausehint, #gp-badges, #gp-optbadges, #gp-lebadges, #gp-cfbadges, [inert], [aria-hidden="true"]')) return null;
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
      if (kit.focusEl && (c.el === kit.focusEl || c.el.contains(kit.focusEl) || kit.focusEl.contains(c.el))) continue;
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

  var PREFER = ['.cp-yes', '.cs-yes', '.le-save', '.oc-yes', '.opt-tab[aria-selected="true"]', '#btn-resume', '#btn-go-play-again', '#btn-play-again',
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
    if (!kit.focusEl || !kit.focusEl.isConnected) return false;
    var root = activeRoot();
    if (root && !root.contains(kit.focusEl)) return false;
    var r = kit.focusEl.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(kit.focusEl);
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

  kit.lastMove = null;          // { from, to, dir }: supaya menekan arah sebaliknya selalu kembali ke asal
  function moveFocus(dir, filter) {
    // 1) slider: kiri/kanan mengubah nilai
    if (kit.focusEl && kit.focusEl.matches && kit.focusEl.matches('input[type=range]') && (dir === 'left' || dir === 'right')) {
      adjustRange(kit.focusEl, dir === 'right' ? 1 : -1);
      return;
    }
    // 2) pemutar kartu (viewer kartu / pilih pack di shop): kiri/kanan = panah keyboard bawaan game
    if ((dir === 'left' || dir === 'right') && keyBrowseActive()) {
      if (sendKey(dir === 'right' ? 'ArrowRight' : 'ArrowLeft')) return;
    }
    var list = candidates();
    if (filter) list = list.filter(filter);
    if (!list.length) return;
    if (!kit.focusEl || !ringStillValid()) {
      var d0 = pickDefault(list);
      if (d0) { ringShow(d0.el); navSound(); }
      return;
    }
    // balik arah = kembali persis ke elemen sebelumnya (kalau masih ada)
    if (kit.lastMove && kit.lastMove.to === kit.focusEl && OPP[kit.lastMove.dir] === dir && kit.lastMove.from.isConnected) {
      var back = null;
      for (var b = 0; b < list.length; b++) if (list[b].el === kit.lastMove.from) { back = list[b]; break; }
      if (back) { var prevEl = kit.focusEl; ringShow(back.el); kit.lastMove = { from: prevEl, to: back.el, dir: dir }; navSound(); return; }
    }
    var from = ringTarget(kit.focusEl).getBoundingClientRect();
    var next = pickDir(list, from, dir);
    if (next) {
      var oldEl = kit.focusEl;
      ringShow(next.el);
      kit.lastMove = { from: oldEl, to: next.el, dir: dir };
      keepVisible(next.el);
      navSound();
      return;
    }
    // tidak ada kandidat: coba gulir wadah, lalu cari lagi
    if (dir === 'up' || dir === 'down') {
      var sc = scrollRegion(kit.focusEl);
      if (sc) {
        var before = sc.scrollTop;
        sc.scrollBy({ top: (dir === 'down' ? 1 : -1) * Math.max(80, sc.clientHeight * 0.6), behavior: 'auto' });
        if (sc.scrollTop !== before) {
          setTimeout(function () {
            if (!kit.focusEl) return;
            var l2 = candidates();
            if (filter) l2 = l2.filter(filter);
            var n2 = pickDir(l2, ringTarget(kit.focusEl).getBoundingClientRect(), dir);
            if (n2) { var o2 = kit.focusEl; ringShow(n2.el); kit.lastMove = { from: o2, to: n2.el, dir: dir }; navSound(); }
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
    if (kit.focusEl && ringStillValid()) {
      var el = kit.focusEl;
      if (el.matches('input[type=range]')) return;
      if (el.matches('input[type=text], input[type=search], textarea')) { el.focus(); return; }
      el.click();
      return;
    }
    var list = candidates();
    var d = pickDefault(list);
    if (d) { ringShow(d.el); navSound(); }
  }

  var BACK_SEL = ['#btn-back', '#btn-go-back', '.cp-x', '.opt-x', '.md-x', '.sh-mx', '.sh-back', '#cards-back-btn', '.oc-no', '.cs-no', '.vp-x', '.le-cancel', '#back-to-main-btn',
    '[aria-label="Back"]', '[aria-label="Close"]', '.pk-done'];
  // Layar yang TIDAK punya handler Escape sendiri (Card Shop + modal-nya). Esc di sana hanya "ditelan" handler global
  // (lane-input.js: preventDefault tanpa efek), jadi sendKey() melapor 'handled' padahal tidak ada yang tertutup.
  // Layar seperti ini ditutup lewat tombol miliknya: [selector layar, tombol tutup]. Yang paling atas dicek lebih dulu.
  var NO_ESC = [['.sh-modal.in', '.sh-mx'], ['.sh-screen.show', '.sh-back']];
  // bila salah satu ini terbuka, ia punya handler Escape sendiri (atau berada di atas layar di atas)
  var ESC_ABOVE = '#pack-overlay, #tz, #center-stage.show, #lineup-editor.show, #card-viewer.show, #member-sheet.show, #sell-confirm, #option-overlay.show, #confirm-play.show, #mods-panel.show, #gifts-overlay, #pause-overlay.show, #results.show, #vs-players.show, #vs-results.show';
  function closeNoEsc() {
    if (document.querySelector(ESC_ABOVE)) return false;
    for (var i = 0; i < NO_ESC.length; i++) {
      var hosts = document.querySelectorAll(NO_ESC[i][0]);
      if (!hosts.length) continue;
      var host = hosts[hosts.length - 1];
      var btn = host.matches(NO_ESC[i][1]) ? host : host.querySelector(NO_ESC[i][1]);
      if (btn && usable(btn)) { btn.click(); return true; }
    }
    return false;
  }
  function goBack() {
    if (closeNoEsc()) return true;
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
      if (n && n !== tabs[idx]) { n.click(); navSound(); setTimeout(function () { if (kit.focusEl) ringPlace(); }, 50); return true; }
      return true;
    }
    return false;
  }
  function ringTabFocus() {
    setTimeout(function () {
      try { var t = optTabEls[optTabIdx]; if (t && usable(t)) ringShow(t); } catch (e) { /* abaikan */ }
    }, 30);
  }
})();