/* ==========================================================================
   SQUAD BAR
   --------------------------------------------------------------------------
   Bar kartu di bawah layar Pick a Song: kartu lineup, panel BEST SCORE,
   karakter maskot dan animasi ganti lagu.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const {
    songTeam, songOnly, slotCount, $, esc, h, fmt, C, GUESTS, bestT, mkCard, songGuests, getOshi,
    songSet, calc, rerollSquad, autoLineup, customLineup
  } = kit;
  Object.assign(kit, { warmSquad, renderSquad, renderBest, setSong });

  kit.curSong = null;
  const sqBar = h('div', 'sq-bar');
  sqBar.id = 'squad-bar';
  sqBar.innerHTML = '<div class="sq-best"></div><div class="sq-main"><div class="sq-cap"></div><div class="sq-grid"></div></div><div class="sq-tag"></div>';
  document.body.appendChild(sqBar);
  const SG_LEFT = '25vw';
  const SG_PEEK = 'clamp(70px, 25vh, 300px)';
  let sqGirlBad = false;
  const sqGirl = document.createElement('img');
  sqGirl.id = 'squad-girl';
  sqGirl.alt = '';
  sqGirl.draggable = false;
  sqGirl.style.cssText = 'position:fixed;z-index:39;display:none;max-width:none;width:auto;pointer-events:none;user-select:none;-webkit-user-select:none;' +
    'left:' + SG_LEFT + ';height:calc(' + SG_PEEK + ' * 1.2);bottom:calc(var(--sq-h, 0px) - ' + SG_PEEK + ' * .2);';
  sqGirl.onerror = () => { sqGirlBad = true; sqGirl.style.display = 'none'; };
  sqGirl.src = 'images/nata.png';
  { const m = $('menu-screen'); if (m && m.parentNode) m.parentNode.insertBefore(sqGirl, m); else document.body.appendChild(sqGirl); }
  function showSqGirl(on) {
    sqGirl.style.display = on && !sqGirlBad ? 'block' : 'none';
    if (on && !sqGirlBad && sqGirl.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      sqGirl.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.2, 1.2, .4, 1)' });
    }
  }
  const sqBest = sqBar.querySelector('.sq-best'), sqGrid = sqBar.querySelector('.sq-grid'), sqTag = sqBar.querySelector('.sq-tag'), sqCap = sqBar.querySelector('.sq-cap');

  let sqCache = new Map();
  kit.sqSig = '';
  let sqCapHTML = '', sqTagHTML = '', sqTimer = 0;
  function sqCardEl(id) {
    const ti = bestT(id), key = id + ':' + ti;
    let el = sqCache.get(key);
    if (!el) {
      el = mkCard(id, ti);
      el.style.setProperty('--cw', 'var(--sq-cw)');
      el.style.pointerEvents = 'none';
      el.classList.add('flat');
      const bk = el.querySelector('.tc-back'); if (bk) bk.remove();
      sqCache.set(key, el);
    }
    return el;
  }
  const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 150));
  function warmSquad() {
    if (!window.Cards || !C().ownedIds) return;
    const q = C().ownedIds().slice();
    const step = (dl) => {
      if (!sqOn) return;
      let n = 0;
      while (q.length && n < 3 && (!dl || !dl.timeRemaining || dl.timeRemaining() > 4)) {
        try { sqCardEl(q.shift()).querySelectorAll('img').forEach(im => { if (im.decode) im.decode().catch(() => {}); }); } catch (e) {  }
        n++;
      }
      if (q.length) idle(step);
    };
    idle(step);
  }
  /* ==========================================================================
     ANIMASI GANTI KARTU DI BAR BAWAH (hanya saat kartu / jumlah slot berubah)
     1) kartu lama TURUN & memudar satu per satu, dari kanan ke kiri
     2) setelah bersih, kartu baru NAIK & muncul satu per satu, dari kiri ke kanan
     Rangkaian ini hanya dipicu oleh pergantian lagu (setSong). Render lain (buka pack,
     menu baru tampil, dsb) tetap instan. Mendukung prefers-reduced-motion.
     ========================================================================== */
  const SQ_OUT_MS = 300, SQ_IN_MS = 560;
  let sqKey = '', sqTargetKey = '', sqAnimState = 0, sqApply = null, sqAnimTimer = 0, sqToken = 0;
  const sqAnims = [];
  const sqReduced = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  function sqCancelAnims() {
    sqToken++;
    sqAnims.forEach(a => { try { a.cancel(); } catch (e) {  } });
    sqAnims.length = 0;
  }
  // hentikan animasi & buang render yang tertunda (dipakai saat bar disembunyikan / render instan)
  function sqAbort() {
    clearTimeout(sqAnimTimer);
    sqCancelAnims();
    sqApply = null;
    sqAnimState = 0;
  }
  function sqExit() {
    const cells = Array.from(sqGrid.querySelectorAll('.sq-cell'));
    const n = cells.length;
    const step = Math.min(42, 280 / Math.max(1, n - 1));
    sqAnimState = 1;
    cells.slice().reverse().forEach((c, i) => {
      try {
        sqAnims.push(c.animate(
          [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate(-10px, 56px) scale(.78) rotate(5deg)' }],
          { duration: SQ_OUT_MS, delay: i * step, easing: 'cubic-bezier(.55, 0, .8, .35)', fill: 'both' }
        ));
      } catch (e) {  }
    });
    const tok = sqToken;
    sqAnimTimer = setTimeout(() => {
      if (tok !== sqToken) return;
      sqCancelAnims();
      const f = sqApply;
      sqApply = null;
      sqAnimState = 0;
      if (f) f(true);
    }, SQ_OUT_MS + (n - 1) * step + 50);
  }
  function sqEnter() {
    const cells = Array.from(sqGrid.querySelectorAll('.sq-cell'));
    const n = cells.length;
    if (!n || !sqGrid.animate) { sqAnimState = 0; return; }
    sqAnimState = 2;
    const step = Math.min(48, 360 / Math.max(1, n - 1));
    const list = [];
    cells.forEach((c, i) => {
      try {
        const a = c.animate(
          [{ opacity: 0, transform: 'translate(-28px, 56px) scale(.74) rotate(-5deg)' }, { opacity: 1, transform: 'none' }],
          { duration: SQ_IN_MS, delay: i * step, easing: 'cubic-bezier(.22, 1.2, .36, 1)', fill: 'backwards' }
        );
        a.pause(); // ditahan di frame awal (tersembunyi) sampai gambar kartu siap -> tidak ada pop-in
        list.push(a); sqAnims.push(a);
      } catch (e) {  }
    });
    const tok = sqToken;
    let started = false;
    const start = () => {
      if (started || tok !== sqToken) return;
      started = true;
      list.forEach(a => { try { a.play(); } catch (e) {  } });
      clearTimeout(sqAnimTimer);
      sqAnimTimer = setTimeout(() => {
        if (tok !== sqToken) return;
        sqAnims.length = 0;
        sqAnimState = 0;
      }, SQ_IN_MS + (n - 1) * step + 80);
    };
    const decs = Array.from(sqGrid.querySelectorAll('.sq-cell img')).slice(0, 40).filter(im => im.decode).map(im => im.decode().catch(() => {}));
    if (decs.length) { Promise.all(decs).then(start, start); sqAnimTimer = setTimeout(start, 260); } else start();
  }
  function renderSquad(animate) {
    if (!window.Cards || !C().MEMBERS) return;
    const ids = autoLineup(kit.curSong), slots = slotCount(kit.curSong), oshi = getOshi(), set = songSet(kit.curSong), tm = songTeam(kit.curSong), on = songOnly(kit.curSong), gn = songGuests(kit.curSong).map(g => (GUESTS[g].caption || GUESTS[g].name).toUpperCase()), bo = calc(ids, kit.curSong);
    const sig = [ids.map(id => id + ':' + bestT(id)).join(','), oshi || '', ids.filter(id => set.has(id)).join(','), tm || '', on ? 'only' : '', slots].join('|');
    const key = slots + '#' + ids.map(id => id + ':' + bestT(id)).join(',');
    const apply = (enter) => {
    sqKey = sqTargetKey = key;
    if (enter || sig !== kit.sqSig || !sqGrid.firstChild) {
      kit.sqSig = sig;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < slots; i++) {
        const id = ids[i];
        const cell = h('div', 'sq-cell');
        let ok = false;
        if (id) {
          try {
            cell.appendChild(sqCardEl(id));
            if (set.has(id) || id === oshi) cell.insertAdjacentHTML('beforeend', '<span class="sq-fl">' + (set.has(id) ? '<u>' + Icon.svg('note') + '</u>' : '') + (id === oshi ? '<u class="h">' + Icon.svg('heart') + '</u>' : '') + '</span>');
            ok = true;
          } catch (e) {  }
        }
        if (ok) cell.dataset.m = id;
        if (!ok) { cell.classList.add('empty'); cell.innerHTML = '<div class="sq-blank"><span>' + Icon.svg('lock') + '</span></div>'; }
        frag.appendChild(cell);
      }
      sqGrid.replaceChildren(frag);
    }
    sqBar.style.setProperty('--sq-n', slots);
    const tmName = tm ? tm.toUpperCase() : '';
    const duet = !!(kit.curSong && kit.curSong.duet) && gn.length > 0;
    const gtxt = gn.length > 3 ? gn.length + ' GUESTS' : gn.join(' & ');
    const allGuests = !!on && gn.length > 0 && gn.length === on.size;
    const custom = !!customLineup(kit.curSong);
    const capHTML = (custom ? 'YOUR LINEUP' : 'HIGHEST CARDS EQUIPPED') + (duet ? ' <em>· DUET WITH ' + esc(gtxt) + '</em>' : allGuests ? ' <em>· ' + esc(songGuests(kit.curSong).every(g => GUESTS[g].trainee) ? 'TRAINEE MEMBERS' : gn.length > 3 ? gn.length + ' SPECIAL GUESTS' : 'GUESTS ' + gtxt) + '</em>' : on ? ' <em>· CHOSEN MEMBERS' + (gn.length ? ' WITH ' + esc(gtxt) : '') + '</em>' : tm ? ' <em>· TEAM ' + esc(tmName) + ' ONLY</em>' : ' <em>· ALL MEMBERS' + (gn.length ? ' WITH ' + esc(gtxt) : '') + '</em>');
    sqBar.classList.toggle('sq-big', slots > 12);
    const tagHTML = ids.length ? 'TEAM <b>+' + bo.total + '%</b> <small>' + ids.length + '/' + slots + '</small>' : (on ? 'NO CARDS OF THE CHOSEN MEMBERS YET · OPEN A PACK IN THE SHOP' : tm ? 'NO ' + esc(tmName) + ' CARDS YET · OPEN A PACK IN THE SHOP' : 'NO CARDS YET · OPEN A PACK IN THE SHOP');
    if (capHTML !== sqCapHTML) { sqCapHTML = capHTML; sqCap.innerHTML = capHTML; }
    if (tagHTML !== sqTagHTML) { sqTagHTML = tagHTML; sqTag.innerHTML = tagHTML; }
    sqTag.classList.toggle('none', !ids.length);
    renderBest();
    measureSquad();
    if (kit.syncEditBtn) kit.syncEditBtn();
    if (enter) sqEnter();
    };
    const canAnim = animate === true && sqOn && sqBar.classList.contains('show') && !sqBar.classList.contains('sq-in') &&
      !document.body.classList.contains('sq-hold') && !sqReduced() && !!sqGrid.animate;
    if (!canAnim) { sqAbort(); apply(false); return; }
    bestSwap();
    const shown = sqAnimState ? sqTargetKey : sqKey;
    if (!sqGrid.querySelector('.sq-cell') || key === shown) {
      if (sqAnimState === 1) sqApply = apply;
      else if (sqAnimState === 0) apply(false);
      return;
    }
    sqTargetKey = key;
    sqApply = apply;
    if (sqAnimState === 1) return; // kartu lama sedang keluar: kartu baru terbaru dipakai setelahnya
    clearTimeout(sqAnimTimer);
    sqCancelAnims();
    sqExit();
  }
  /* ==========================================================================
     ANIMASI PANEL BEST SCORE (saat ganti lagu)
     Label "BEST SCORE" tetap diam; hanya isi di bawahnya yang berganti:
       1) isi lama turun kecil + memudar (cepat)
       2) isi baru masuk: huruf grade "pop" dengan pantulan, angka skor menghitung naik,
          badge FULL COMBO meluncur, kilau lewat satu kali, panel berpendar sekilas.
          Lagu yang belum dimainkan: tulisan NOT PLAYED YET naik pelan dari bawah.
     Bila kartu member ikut berganti, isi baru masuk tepat saat kartu baru mulai naik
     (satu irama dengan bar bawah); bila hanya skor yang berbeda, langsung masuk.
     Ganti lagu cepat-cepat aman: animasi sebelumnya dibatalkan dan diulang dari isi yang tampil.
     ========================================================================== */
  const SB_OUT_MS = 170;
  let sqBestHTML = '', sbPend = null, sbOutDone = false, sbToken = 0, sbRaf = 0, sbTimer = 0, sbSafe = 0;
  const sbAnims = [];
  function sbCancel() {
    sbToken++;
    cancelAnimationFrame(sbRaf);
    clearTimeout(sbTimer);
    clearTimeout(sbSafe);
    sbAnims.forEach(a => { try { a.cancel(); } catch (e) {  } });
    sbAnims.length = 0;
    sbPend = null;
    sbOutDone = false;
  }
  function bestInfo() {
    let b = null;
    try { b = kit.curSong && typeof loadBest === 'function' ? loadBest(kit.curSong.id) : null; } catch (e) { b = null; }
    const has = !!(b && Number(b.score) > 0);
    const html = has
      ? '<div class="sb-label">BEST SCORE</div><div class="sb-grade">' + esc(b.grade || '-') + '</div><div class="sb-score">' + fmt(b.score) + '</div>' + (b.fc ? '<div class="sb-fc">FULL COMBO</div>' : '')
      : '<div class="sb-label">BEST SCORE</div><div class="sb-none">NOT PLAYED YET</div>';
    return { html, b, has };
  }
  // pasang isi baru TANPA menyentuh label (supaya label tidak berkedip), lalu jalankan animasi masuk
  function sbCommit() {
    const r = sbPend;
    if (!r) return;
    sbCancel();
    const tmp = document.createElement('div');
    tmp.innerHTML = r.html;
    Array.from(sqBest.children).forEach(c => { if (!c.classList.contains('sb-label')) c.remove(); });
    Array.from(tmp.children).forEach(c => {
      if (c.classList.contains('sb-label') && sqBest.querySelector('.sb-label')) return;
      sqBest.appendChild(c);
    });
    const tok = sbToken;
    const run = (el, kf, o) => { if (!el || !el.animate) return null; try { const a = el.animate(kf, o); sbAnims.push(a); return a; } catch (e) { return null; } };
    const g = sqBest.querySelector('.sb-grade'), sc = sqBest.querySelector('.sb-score'), fc = sqBest.querySelector('.sb-fc'), no = sqBest.querySelector('.sb-none');
    if (g) {
      run(g, [
        { opacity: 0, transform: 'scale(.15) rotate(-16deg)', filter: 'brightness(2.4) blur(4px)' },
        { opacity: 1, transform: 'scale(1.24) rotate(5deg)', filter: 'brightness(1.6) blur(0)', offset: .55 },
        { opacity: 1, transform: 'scale(.95) rotate(-1deg)', filter: 'brightness(1.1)', offset: .78 },
        { opacity: 1, transform: 'none', filter: 'brightness(1)' }
      ], { duration: 680, easing: 'cubic-bezier(.3, .9, .4, 1)', fill: 'backwards' });
    }
    if (sc && r.b) {
      const target = Number(r.b.score) || 0, delay = 190, dur = 780, t0 = performance.now() + delay;
      sc.textContent = fmt(0);
      run(sc, [{ opacity: 0, transform: 'translateY(12px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 150, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
      const step = (now) => {
        if (tok !== sbToken) return;
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        sc.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 4))));
        if (p < 1) sbRaf = requestAnimationFrame(step); else sc.textContent = fmt(target);
      };
      sbRaf = requestAnimationFrame(step);
    }
    if (fc) {
      run(fc, [{ opacity: 0, transform: 'translateY(14px) scale(.6)' }, { opacity: 1, transform: 'translateY(-2px) scale(1.08)', offset: .65 }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 420, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
    }
    if (no) {
      run(no, [{ opacity: 0, transform: 'translateY(12px) scale(.94)' }, { opacity: .6, transform: 'none' }], { duration: 520, delay: 90, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
    }
    if (r.has) {
      const shine = document.createElement('i');
      shine.className = 'sb-shine';
      sqBest.appendChild(shine);
      const a = run(shine, [{ translate: '-160% 0', opacity: 1 }, { translate: '420% 0', opacity: 1 }], { duration: 760, delay: 260, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'both' });
      if (a) a.onfinish = () => { if (shine.parentNode) shine.remove(); };
      run(sqBest, [
        { boxShadow: 'inset 0 0 0 rgba(255, 226, 122, 0)' },
        { boxShadow: 'inset 0 0 26px rgba(255, 226, 122, .42)', offset: .35 },
        { boxShadow: 'inset 0 0 0 rgba(255, 226, 122, 0)' }
      ], { duration: 900, delay: 120, easing: 'ease-out' });
    }
  }
  // dipanggil dari renderSquad saat animasi diizinkan: isi lama keluar, isi baru menunggu giliran
  function bestSwap() {
    const r = bestInfo();
    if (r.html === sqBestHTML) return;
    sqBestHTML = r.html;
    sbCancel();
    sbPend = r;
    const tok = sbToken;
    const kids = Array.from(sqBest.children).filter(c => !c.classList.contains('sb-label'));
    kids.forEach((k, i) => {
      if (k.classList.contains('sb-shine')) { k.remove(); return; }
      try {
        sbAnims.push(k.animate(
          [{ opacity: getComputedStyle(k).opacity, transform: 'none', filter: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.8)', filter: 'blur(2px)' }],
          { duration: SB_OUT_MS, delay: i * 25, easing: 'cubic-bezier(.55, 0, .8, .35)', fill: 'forwards' }
        ));
      } catch (e) {  }
    });
    // pengaman: bagaimanapun isi baru pasti terpasang
    sbSafe = setTimeout(() => { if (tok === sbToken) sbCommit(); }, 1800);
    sbTimer = setTimeout(() => {
      if (tok !== sbToken) return;
      sbOutDone = true;
      if (sqAnimState !== 1) sbCommit(); // kartu member tidak sedang keluar: isi baru langsung masuk
      // bila kartu member sedang keluar: tunggu apply() -> renderBest() memasang isi baru
    }, SB_OUT_MS + kids.length * 25 + 30);
  }
  function renderBest() {
    if (sbPend) { if (sbOutDone) sbCommit(); return; } // isi lama masih keluar: tunggu dulu
    const r = bestInfo();
    if (r.html !== sqBestHTML) { sbCancel(); sqBestHTML = r.html; sqBest.innerHTML = r.html; }
  }
  function measureSquad() {
    const hgt = sqBar.classList.contains('show') ? sqBar.offsetHeight : 0;
    document.documentElement.style.setProperty('--sq-h', hgt + 'px');
  }

  let sqOn = false, menuWasShown = false;
  function syncSquad() {
    const menu = $('menu-screen');
    const shown = !!menu && menu.style.display !== 'none';
    if (shown && !menuWasShown) { rerollSquad(); sqCache.clear(); kit.sqSig = ''; }
    menuWasShown = shown;
    let on = false;
    if (menu && !kit.openName && !document.querySelector('.oshi-pick')) {
      const cs = getComputedStyle(menu);
      on = cs.display !== 'none' && cs.visibility !== 'hidden' && menu.getClientRects().length > 0;
    }
    if (on === sqOn) return;
    sqOn = on;
    sqBar.classList.toggle('show', on);
    document.body.classList.toggle('squad-on', on);
    showSqGirl(on);
    sqAbort();
    if (on) { renderSquad(); warmSquad(); }
    else {
      measureSquad();
      const g = $('game');
      if (g && g.style.display !== 'none') { sqCache.clear(); kit.sqSig = ''; sqGrid.replaceChildren(); }
    }
  }
  (() => {
    const menu = $('menu-screen');
    if (menu && window.MutationObserver) new MutationObserver(syncSquad).observe(menu, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    setInterval(() => {
      const g = $('game');
      if (g && g.style.display !== 'none') return;
      if (!document.body.classList.contains('carousel-scrolling')) syncSquad();
    }, 600);
    window.addEventListener('resize', measureSquad);
    window.addEventListener('orientationchange', () => setTimeout(measureSquad, 250));
    syncSquad();
  })();
  function setSong(song) {
    if (kit.cpick) return;
    kit.curSong = song || null;
    if (kit.syncEditBtn) kit.syncEditBtn();
    if (!sqOn) return;
    clearTimeout(sqTimer);
    sqTimer = setTimeout(() => idle(() => { if (sqOn && !document.body.classList.contains('carousel-scrolling')) renderSquad(true); else if (sqOn) setSong(kit.curSong); }), 220);
  }

  Object.assign(kit, { sqBar, sqGrid, sqCache });
})();