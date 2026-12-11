/* ==========================================================================
   CENTER STAGE
   --------------------------------------------------------------------------
   Pilih center sebelum bermain: kartu lineup naik ke panggung, hover / tilt,
   pilih center lalu YES untuk mulai atau BACK untuk kembali.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const {
    CENTER_BONUS, esc, h, C, GUESTS, guestCenter, guestLabel, member, bestT, mkCard, autoLineup,
    songKey, sqBar, sqGrid, renderSquad
  } = kit;
  Object.assign(kit, { openLineup });

  /* ==========================================================================
     CENTER STAGE - pilih center.
     Kartu lineup "naik" dari bar bawah ke tengah layar (FLIP + stagger dari
     tengah ke luar), baru setelah mendarat kartu bisa di-hover. Hover, tilt,
     dorongan ke kartu sebelah, dan "napas" idle digerakkan satu loop rAF
     dengan lerp, jadi mulus. Memilih kartu -> kartu itu terbang ke tengah
     panggung & membesar, yang lain meredup. NO mengembalikan, BACK/X
     menerbangkan semua kartu kembali ke bar, YES meluncurkan lagu.
     ========================================================================== */
  const centerBonusFor = (ti) => CENTER_BONUS[ti] || 0;
  const csEase = { out: 'cubic-bezier(.22, 1, .36, 1)', fly: 'cubic-bezier(.25, .9, .3, 1)', inout: 'cubic-bezier(.55, 0, .2, 1)', spring: 'cubic-bezier(.34, 1.32, .5, 1)', glide: 'cubic-bezier(.28, 1.06, .38, 1)', in: 'cubic-bezier(.5, 0, .9, .4)' };
  const csReduced = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  const csSnd = (name, arg) => { try { if (typeof UI_SND !== 'undefined' && UI_SND[name]) { if (typeof ensureAudio === 'function') ensureAudio(); UI_SND[name](arg); } } catch (e) {  } };
  const csCancelList = (l) => { l.forEach(a => { try { a.cancel(); } catch (e) {  } }); l.length = 0; };
  const csInAnims = [], csSelAnims = [], csPickAnims = [], csOutAnims = [];
  const csAnim = (list, el, kf, o) => { if (!el || !el.animate) return null; try { const a = el.animate(kf, o); list.push(a); return a; } catch (e) { return null; } };
  let csEl = null, csState = 'closed', csReady = false, csTimer = 0, csRaf = 0, csLast = 0, csBob = 0;
  let csSlots = [], csSel = null, csPtrHot = null, csFocusHot = null, csSelTilt = false;

  function csBuild() {
    if (csEl) return;
    csEl = h('div');
    csEl.id = 'center-stage';
    csEl.setAttribute('role', 'dialog');
    csEl.setAttribute('aria-modal', 'true');
    csEl.setAttribute('aria-labelledby', 'cs-title');
    csEl.innerHTML =
      '<div class="cs-backdrop"></div><div class="cs-glow"></div>' +
      '<button type="button" class="cs-x" aria-label="Close">' + Icon.svg('close') + '</button>' +
      '<div class="cs-head">' +
        '<div class="cs-song"><span class="cs-cover"><img alt=""></span><span class="cs-songtxt"><small>YOUR LINEUP FOR</small><b></b></span></div>' +
        '<div class="cs-title" id="cs-title"></div>' +
        '<div class="cs-sub"></div>' +
      '</div>' +
      '<div class="cs-row" role="listbox" aria-label="Equipped cards"></div>' +
      '<div class="cs-foot">' +
        '<div class="cs-foot-pick"><div class="cs-hint"></div></div>' +
        '<div class="cs-foot-confirm"><button type="button" class="cs-yes">' + Icon.svg('play') + '<span>YES</span></button><button type="button" class="cs-no"><span>NO</span></button></div>' +
      '</div>';
    document.body.appendChild(csEl);
    csEl.querySelector('.cs-yes').addEventListener('click', csGo);
    csEl.querySelector('.cs-no').addEventListener('click', csNo);
    csEl.querySelector('.cs-x').addEventListener('click', csLeave);
    csEl.addEventListener('pointermove', csOnMove);
    csEl.addEventListener('pointerdown', csOnDown);
    csEl.addEventListener('pointerup', csOnUp);
    csEl.addEventListener('pointercancel', csOnUp);
    csEl.addEventListener('pointerleave', () => { csPtrHot = null; csSelTilt = false; });
    csEl.addEventListener('focusin', (e) => {
      const el = e.target.closest ? e.target.closest('.cs-slot') : null;
      if (el && csState === 'pick' && csReady && e.target.matches && e.target.matches(':focus-visible')) csFocusHot = csSlots.find(s => s.slot === el) || null;
    });
    csEl.addEventListener('focusout', () => { csFocusHot = null; });
    csEl.addEventListener('click', (e) => {
      const el = e.target.closest ? e.target.closest('.cs-slot') : null;
      if (el) { if (csState === 'pick' && csReady) { const s = csSlots.find(x => x.slot === el); if (s) csSelect(s); } return; }
      if (e.target.closest('button, .cs-head, .cs-foot')) return;
      if (csState === 'pick' && csReady) csLeave(); else if (csState === 'confirm') csNo();
    });
    window.addEventListener('resize', csOnResize);
    window.addEventListener('orientationchange', () => setTimeout(csOnResize, 250));
  }

  function csFill() {
    const row = csEl.querySelector('.cs-row');
    row.replaceChildren();
    csSlots = [];
    const cells = Array.from(sqGrid.querySelectorAll('.sq-cell')).filter(c => c.dataset.m);
    cells.forEach((cell, i) => {
      const id = cell.dataset.m;
      let card;
      try { card = mkCard(id, bestT(id)); } catch (e) { return; }
      card.style.setProperty('--cw', 'var(--cs-cw)');
      card.style.pointerEvents = 'none';
      card.classList.add('tilting');
      const bk = card.querySelector('.tc-back'); if (bk) bk.remove();
      const slot = h('div', 'cs-slot');
      slot.dataset.m = id;
      slot.tabIndex = 0;
      slot.setAttribute('role', 'option');
      slot.setAttribute('aria-label', String((member(id) || {}).name || id));
      const float = h('div', 'cs-float'), lift = h('div', 'cs-lift'), pick = h('div', 'cs-pick');
      pick.appendChild(card);
      const fl = cell.querySelector('.sq-fl');
      if (fl) pick.appendChild(fl.cloneNode(true));
      pick.insertAdjacentHTML('beforeend', '<b class="cs-center">' + Icon.svg('star') + 'CENTER</b>');
      lift.appendChild(pick); float.appendChild(lift); slot.appendChild(float);
      row.appendChild(slot);
      csSlots.push({ id, i: csSlots.length, cell, slot, float, lift, pick, card, h: 0, d: 0, px: 0, rx: 0, ry: 0, trx: 0, try: 0, mx: 50, my: 50, tmx: 50, tmy: 50, sh: 0, bamp: 1, q: 0, fk: '', phase: Math.random() * 6.28, sel: false, cx: 0, cy: 0, w: 1, rect: null, key: '' });
    });
    return csSlots.length > 0;
  }

  function csLayout() {
    const row = csEl.querySelector('.cs-row'), rr = row.getBoundingClientRect(), n = csSlots.length;
    const gap = Math.max(8, Math.min(18, window.innerWidth * .012));
    const padX = 6, padY = 10;
    let best = { cw: 0, cols: Math.max(1, n) };
    for (let rows = 1; rows <= 3; rows++) {
      const cols = Math.ceil(n / rows);
      const cwW = (rr.width - 2 * padX - (cols - 1) * gap) / cols;
      const cwH = ((rr.height - 2 * padY - (rows - 1) * gap) / rows) * .75;
      const cw = Math.min(cwW, cwH, 240);
      if (cw > best.cw) best = { cw, cols };
    }
    const cw = Math.max(36, best.cw);
    csEl.style.setProperty('--cs-cw', cw.toFixed(1) + 'px');
    csEl.style.setProperty('--cs-gap', gap + 'px');
    row.style.setProperty('--cs-maxw', (best.cols * cw + (best.cols - 1) * gap + 2).toFixed(1) + 'px');
  }
  function csMeasure() {
    csSlots.forEach(s => {
      const r = s.slot.getBoundingClientRect();
      s.rect = r; s.cx = r.left + r.width / 2; s.cy = r.top + r.height / 2; s.w = r.width || 1;
    });
  }

  function csSwap(el, html, instant) {
    const tok = el._csTok = (el._csTok || 0) + 1;
    if (instant || csReduced() || !el.animate) { el.innerHTML = html; return; }
    const a = el.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 130, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => {
      if (el._csTok !== tok) return;
      el.innerHTML = html;
      const b = el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 300, easing: csEase.out });
      b.onfinish = () => { try { a.cancel(); } catch (e) {  } };
    };
  }
  function csRenderText(instant) {
    const title = csEl.querySelector('.cs-title'), sub = csEl.querySelector('.cs-sub');
    if (!kit.cpick || !kit.cpick.sel) {
      csSwap(title, 'PICK THE CENTER', instant);
      csSwap(sub, 'Choose one card. A higher tier card gives a bigger <b>CENTER</b> bonus.', instant);
    } else {
      const ti = bestT(kit.cpick.sel), t = C().TIERS && C().TIERS[ti], isG = !!GUESTS[kit.cpick.sel];
      const pct = isG ? (GUESTS[kit.cpick.sel].secret ? '???' : guestCenter(kit.cpick.sel)) : centerBonusFor(ti), lab = isG ? guestLabel(kit.cpick.sel) : (t ? t.id : '');
      csSwap(title, 'PICK ' + esc(String(member(kit.cpick.sel).name || '').toUpperCase()) + ' AS CENTER?', instant);
      csSwap(sub, '<b>CENTER</b> bonus <b>+' + pct + '%</b>' + (lab ? ' <small>(' + esc(lab) + ' card)</small>' : ''), instant);
    }
  }

  /* ----- loop: hover, tilt, push, idle bob (semua di-lerp) ----- */
  function csTick(t) {
    csRaf = requestAnimationFrame(csTick);
    const dt = Math.min(.05, csLast ? (t - csLast) / 1000 : .016); csLast = t;
    const kf = 1 - Math.exp(-dt * 13), ks = 1 - Math.exp(-dt * 8), kb = 1 - Math.exp(-dt * 2.2);
    if (csReady && csState === 'pick') csBob += (1 - csBob) * kb; else if (csState !== 'pick') csBob += (0 - csBob) * kb;
    const hot = csState === 'pick' && csReady ? (csPtrHot || csFocusHot) : null;
    const sec = t / 1000, reduced = csReduced();
    for (let i = 0; i < csSlots.length; i++) {
      const s = csSlots[i];
      const isHot = s === hot, isSelTilt = s === csSel && csSelTilt;
      s.h += ((isHot ? 1 : 0) - s.h) * kf;
      s.d += ((hot && !isHot ? 1 : 0) - s.d) * ks;
      const tilt = isHot || isSelTilt;
      s.rx += ((tilt ? s.trx : 0) - s.rx) * kf;
      s.ry += ((tilt ? s.try : 0) - s.ry) * kf;
      s.mx += (s.tmx - s.mx) * kf; s.my += (s.tmy - s.my) * kf;
      s.sh += ((tilt ? 1 : 0) - s.sh) * kf;
      let tp = 0;
      if (hot && !isHot && s.w > 1 && Math.abs(s.cy - hot.cy) < s.w * .7) {
        const dx = s.cx - hot.cx;
        tp = Math.sign(dx) * s.w * .17 * Math.exp(-Math.abs(dx) / (s.w * 1.3));
      }
      s.px += (tp - s.px) * ks;
      s.bamp += ((s.sel ? 0 : 1) - s.bamp) * kb;
      const qt = (csSel && csState === 'confirm' && s !== csSel) ? 1 : 0;
      const kq = 1 - Math.exp(-dt * (qt ? 4.4 : 4.0) * (1 - Math.min(csSel ? Math.abs(s.i - csSel.i) : 0, 7) * .045));
      s.q += (qt - s.q) * kq;
      if (Math.abs(qt - s.q) < .0005) s.q = qt;
      const fkey = s.q.toFixed(3);
      if (fkey !== s.fk) {
        s.fk = fkey;
        if (s.q === 0) { s.float.style.opacity = ''; s.float.style.transform = ''; }
        else {
          s.float.style.opacity = (1 - s.q * .84).toFixed(3);
          s.float.style.transform = 'translateY(' + (s.q * 14).toFixed(2) + 'px) scale(' + (1 - s.q * .1).toFixed(4) + ')';
        }
      }
      const bob = reduced ? 0 : Math.sin(sec * 1.7 + s.phase) * s.w * .022 * csBob * s.bamp * (1 - s.h);
      const ty = bob - s.h * s.w * .14;
      const sc = 1 + s.h * .13 - s.d * .035;
      const key = s.px.toFixed(2) + '|' + ty.toFixed(2) + '|' + sc.toFixed(3) + '|' + s.d.toFixed(3) + '|' + s.h.toFixed(3) + '|' + s.rx.toFixed(2) + '|' + s.ry.toFixed(2) + '|' + s.sh.toFixed(2) + '|' + s.mx.toFixed(0) + s.my.toFixed(0);
      if (key === s.key) continue;
      s.key = key;
      s.lift.style.transform = 'translate3d(' + s.px.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')';
      s.lift.style.opacity = (1 - s.d * .28).toFixed(3);
      s.lift.style.setProperty('--h', s.h.toFixed(3));
      const st = s.card.style;
      st.setProperty('--rx', s.rx.toFixed(2)); st.setProperty('--ry', s.ry.toFixed(2));
      st.setProperty('--mx', s.mx.toFixed(0) + '%'); st.setProperty('--my', s.my.toFixed(0) + '%');
      st.setProperty('--shine', s.sh.toFixed(2));
      const was = s.slot.classList.contains('hot');
      if (isHot && !was) s.slot.classList.add('hot'); else if (!isHot && was && s.h < .05) s.slot.classList.remove('hot');
      const z = (s.h > .04 && !s.sel) ? '4' : '';
      if (s.slot.style.zIndex !== z) s.slot.style.zIndex = z;
    }
  }
  function csStartLoop() { if (csRaf) return; csLast = 0; csRaf = requestAnimationFrame(csTick); }
  function csStopLoop() { if (csRaf) cancelAnimationFrame(csRaf); csRaf = 0; }

  function csSlotFrom(e) {
    const el = e.target && e.target.closest ? e.target.closest('.cs-slot') : null;
    return el ? csSlots.find(s => s.slot === el) || null : null;
  }
  function csTiltFrom(s, e) {
    const r = csState === 'confirm' ? s.pick.getBoundingClientRect() : (s.rect || s.slot.getBoundingClientRect());
    if (!r.width) return;
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    s.try = (x - .5) * 28; s.trx = (.5 - y) * 28; s.tmx = x * 100; s.tmy = y * 100;
  }
  function csOnMove(e) {
    if (csState === 'pick') {
      if (!csReady) return;
      const s = csSlotFrom(e);
      csPtrHot = s;
      if (s) csTiltFrom(s, e);
    } else if (csState === 'confirm' && csSel) {
      const s = csSlotFrom(e);
      csSelTilt = s === csSel;
      if (csSelTilt) csTiltFrom(csSel, e);
    }
  }
  function csOnDown(e) { if (e.pointerType !== 'mouse') csOnMove(e); }
  function csOnUp(e) { if (e.pointerType !== 'mouse') { csPtrHot = null; csSelTilt = false; } }
  function csOnResize() {
    if (!csEl || (csState !== 'pick' && csState !== 'confirm')) return;
    csCancelList(csPickAnims);
    csLayout(); csMeasure();
    if (csSel) csPlaceSel(false);
  }

  /* ----- masuk: kartu naik dari bar ke tengah ----- */
  function csFlyKeys(s, fromRect, extra) {
    const to = s.rect;
    const dx = fromRect.left + fromRect.width / 2 - s.cx, dy = fromRect.top + fromRect.height / 2 - s.cy;
    const sc = Math.max(.05, fromRect.width / (to.width || 1));
    return { dx, dy, sc, rot: extra || 0 };
  }
  /* Masuk: tunggu gambar kartu siap (decode) selagi bar masih terlihat, lalu dalam
     SATU frame: panggung ditampilkan + sel bar disembunyikan + semua kartu mulai naik
     dari posisi persis di bar ke tengah. Jadi tidak ada kedipan / loncatan. */
  let csEnterTok = 0;
  function csEnter() {
    csState = 'in'; csReady = false; csBob = 0;
    const tok = ++csEnterTok;
    csEl.classList.remove('confirm', 'out', 'ready');
    csEl.style.visibility = 'hidden';
    csEl.classList.add('show');
    csLayout();
    csMeasure();
    csStartLoop();
    csEl.querySelector('.cs-hint').textContent = (window.matchMedia && matchMedia('(hover: hover)').matches) ? 'Hover over a card, click to choose' : 'Tap a card to choose';
    const decodes = [];
    csSlots.forEach(o => o.card.querySelectorAll('img').forEach(im => { if (im.decode) decodes.push(im.decode().catch(() => {})); }));
    let started = false;
    const start = () => {
      if (started) return; started = true;
      requestAnimationFrame(() => { if (tok === csEnterTok && csState === 'in') csRunEnter(); });
    };
    Promise.all(decodes).then(start, start);
    setTimeout(start, 200);
  }
  function csRunEnter() {
    csEl.style.visibility = '';
    sqBar.classList.add('cs-covered');
    csMeasure();
    const n = csSlots.length, mid = (n - 1) / 2, reduced = csReduced();
    csSnd('cards');
    if (reduced) {
      csAnim(csInAnims, csEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      csTimer = setTimeout(csFinishEnter, 170);
      return;
    }
    const bd = csEl.querySelector('.cs-backdrop'), glow = csEl.querySelector('.cs-glow'), head = csEl.querySelector('.cs-head'), foot = csEl.querySelector('.cs-foot'), x = csEl.querySelector('.cs-x');
    csAnim(csInAnims, bd, [{ opacity: 0 }, { opacity: 1 }], { duration: 560, easing: 'ease-out', fill: 'backwards' });
    csAnim(csInAnims, glow, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 1100, delay: 120, easing: csEase.out, fill: 'backwards' });
    csAnim(csInAnims, head, [{ opacity: 0, transform: 'translateY(-20px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 560, delay: 220, easing: csEase.out, fill: 'backwards' });
    csAnim(csInAnims, foot, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 560, delay: 420, easing: csEase.out, fill: 'backwards' });
    csAnim(csInAnims, x, [{ opacity: 0, transform: 'scale(.4) rotate(-90deg)' }, { opacity: 1, transform: 'scale(1) rotate(0)' }], { duration: 480, delay: 360, easing: csEase.out, fill: 'backwards' });
    const dur = 820, maxStag = 140;
    let end = 0;
    csSlots.forEach(s => {
      const fr = s.cell.getBoundingClientRect();
      if (!fr.width) return;
      const f = csFlyKeys(s, fr);
      const delay = (Math.abs(s.i - mid) / Math.max(1, mid)) * maxStag;
      end = Math.max(end, delay + dur);
      csAnim(csInAnims, s.slot, [
        { transform: 'translate(' + f.dx + 'px,' + f.dy + 'px) scale(' + f.sc + ')' },
        { transform: 'translate(0px,0px) scale(1)' },
      ], { duration: dur, delay, easing: 'cubic-bezier(.25, .85, .25, 1)', fill: 'backwards' });
    });
    csTimer = setTimeout(csFinishEnter, end + 40);
  }
  function csFinishEnter() {
    if (csState !== 'in') return;
    csCancelList(csInAnims);
    csState = 'pick'; csReady = true;
    csMeasure();
    csEl.classList.add('ready');
    csRenderText(true);
  }

  /* ----- pilih / batal pilih ----- */
  function csSelect(s) {
    if (csState !== 'pick' || !csReady || !s) return;
    csState = 'confirm'; csSel = s; csSelTilt = false;
    kit.cpick.sel = s.id;
    s.sel = true; s.slot.classList.add('sel', 'ring');
    csPtrHot = null; csFocusHot = null;
    csEl.classList.add('confirm');
    csRenderText(false);
    csSnd('chip', Math.max(0, s.i));
    csMeasure();
    csPlaceSel(true);
    if (csReduced()) csSlots.forEach(o => { if (o !== s) o.q = 1; });
    setTimeout(() => { const y = csEl && csEl.querySelector('.cs-yes'); if (csState === 'confirm' && y) y.focus({ preventScroll: true }); }, 120);
  }
  function csPlaceSel(animate) {
    const s = csSel; if (!s) return;
    const row = csEl.querySelector('.cs-row').getBoundingClientRect();
    const sc = Math.max(1.15, Math.min(row.height * .76 / (s.rect.height || 1), row.width * .42 / (s.rect.width || 1), 2.3));
    const dx = row.left + row.width / 2 - s.cx, dy = row.top + row.height / 2 - s.cy - s.rect.height * sc * .03;
    const cur = getComputedStyle(s.pick).transform;
    csCancelList(csPickAnims);
    csAnim(csPickAnims, s.pick, [{ transform: cur && cur !== 'none' ? cur : 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')' }],
      { duration: animate && !csReduced() ? 1150 : 1, easing: csEase.glide, fill: 'forwards' });
  }
  function csNo() {
    if (csState !== 'confirm' || !csSel) return;
    const s = csSel;
    csState = 'pick'; csSel = null; csSelTilt = false;
    kit.cpick.sel = null;
    csEl.classList.remove('confirm');
    s.slot.classList.remove('ring');
    csRenderText(false);
    /* kartu lain kembali ke ukuran + opacity awal lewat lerp di csTick (selalu kontinu,
       bisa diinterupsi kapan saja); kartu terpilih terbang kembali ke slotnya. */
    const gp = getComputedStyle(s.pick).transform;
    csCancelList(csPickAnims);
    const done = csAnim(csPickAnims, s.pick, [{ transform: gp }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.33, 1, .4, 1)', fill: 'forwards' });
    const fin = () => { if (s.sel && csSel !== s) { s.sel = false; s.slot.classList.remove('sel'); } if (csState === 'pick' && !csSel) csCancelList(csPickAnims); };
    if (done) done.onfinish = fin; else fin();
  }

  /* ----- keluar: YES (luncurkan lagu) -----
     Urutan: (1) kartu lain berkumpul ke kartu CENTER, (2) kartu CENTER menarik napas
     (menciut sedikit), (3) PUNCH: kartu melesat membesar + kilatan cahaya + gelombang
     kejut + percikan, lagu diluncurkan tepat di balik kilatan, (4) panggung memudar
     dan game terungkap. */
  const csGoTimers = [];
  const csFx = [];
  function csFxEl(cls, css) {
    const d = document.createElement('div');
    d.className = 'cs-fx ' + cls;
    if (css) d.style.cssText = css;
    csEl.appendChild(d); csFx.push(d);
    return d;
  }
  function csGo() {
    if (csState !== 'confirm' || !csSel || !kit.cpick) return;
    const q = kit.cpick, s = csSel;
    csState = 'out';
    kit.centerPick = { song: songKey(q.song), id: q.sel };
    kit.cpick = null;
    csPtrHot = null; csFocusHot = null; csSelTilt = false;
    csEl.classList.add('out');
    const reduced = csReduced();
    if (reduced) {
      csAnim(csOutAnims, csEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      setTimeout(() => { try { q.go(); } catch (e) {  } }, 80);
      csTimer = setTimeout(csFinish, 200);
      return;
    }
    const cur = getComputedStyle(s.pick).transform;
    const base = cur && cur !== 'none' ? cur : 'none';
    const sc = (k) => (base === 'none' ? '' : base + ' ') + 'scale(' + k + ')';
    const pr = s.pick.getBoundingClientRect();
    const tx = pr.left + pr.width / 2, ty = pr.top + pr.height / 2;
    csCancelList(csPickAnims);
    s.pick.style.transform = base;

    ['.cs-head', '.cs-foot', '.cs-x'].forEach(sel => csAnim(csOutAnims, csEl.querySelector(sel), [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }));

    /* (1) kumpul */
    const gdur = 480, step = 16;
    let gEnd = 0;
    csSlots.forEach(o => {
      if (o === s) return;
      const r = o.slot.getBoundingClientRect();
      if (!r.width) return;
      const dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
      const rank = Math.min(Math.abs(o.i - s.i), 6), delay = 30 + rank * step;
      const lift = Math.min(80, window.innerHeight * .09), rot = (o.i - s.i) * 1.2;
      gEnd = Math.max(gEnd, delay + gdur);
      const cf = getComputedStyle(o.float);
      csAnim(csOutAnims, o.float, [{ opacity: cf.opacity, transform: cf.transform === 'none' ? 'none' : cf.transform }, { opacity: 1, transform: 'none' }],
        { duration: 220, delay, easing: 'ease-out', fill: 'forwards' });
      csAnim(csOutAnims, o.slot, [
        { transform: 'translate(0px,0px) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
        { transform: 'translate(' + (dx * .22) + 'px,' + (dy * .22 - lift) + 'px) scale(1.05) rotate(' + rot + 'deg)', opacity: 1, offset: .32 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.5) rotate(0deg)', opacity: 1, offset: .86 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.5) rotate(0deg)', opacity: 0, offset: 1 },
      ], { duration: gdur, delay, easing: csEase.inout, fill: 'forwards' });
    });
    gEnd = Math.max(gEnd, 280);

    /* (2) napas  (3) punch */
    const tCharge = gEnd, tPunch = gEnd + 150, tEnd = tPunch + 560;
    const o = (t) => t / tEnd;
    csAnim(csPickAnims, s.pick, [
      { transform: base, opacity: 1, offset: 0, easing: 'ease-in-out' },
      { transform: base, opacity: 1, offset: o(tCharge) },
      { transform: sc(.94), opacity: 1, offset: o(tPunch - 10), easing: 'cubic-bezier(.2, .8, .2, 1)' },
      { transform: sc(1.16), opacity: 1, offset: o(tPunch + 170), easing: 'cubic-bezier(.4, 0, .9, .5)' },
      { transform: sc(1.9), opacity: 0, offset: 1 },
    ], { duration: tEnd, fill: 'forwards' });

    /* kilatan */
    const flash = csFxEl('cs-flash', '--fx:' + tx.toFixed(0) + 'px;--fy:' + ty.toFixed(0) + 'px;opacity:0');
    csAnim(csOutAnims, flash, [{ opacity: 0 }, { opacity: 1, offset: .16 }, { opacity: 0 }], { duration: 520, delay: tPunch, easing: 'ease-out', fill: 'both' });
    /* gelombang kejut */
    const big = Math.max(window.innerWidth, window.innerHeight) * 1.5;
    [0, 110].forEach((extra, k) => {
      const ring = csFxEl('cs-shock', 'left:' + tx.toFixed(0) + 'px;top:' + ty.toFixed(0) + 'px;opacity:0');
      csAnim(csOutAnims, ring, [
        { transform: 'translate(-50%,-50%) scale(.2)', opacity: .95 - k * .3 },
        { transform: 'translate(-50%,-50%) scale(' + (big / 160).toFixed(2) + ')', opacity: 0 },
      ], { duration: 760 + k * 80, delay: tPunch + extra, easing: 'cubic-bezier(.12, .7, .3, 1)', fill: 'both' });
    });
    /* percikan */
    const reach = Math.min(window.innerWidth, window.innerHeight);
    for (let k = 0; k < 22; k++) {
      const ang = (k / 22) * Math.PI * 2 + (Math.random() - .5) * .35, dist = reach * (.22 + Math.random() * .38), sz = 6 + Math.random() * 10;
      const sp = csFxEl('cs-spark', 'left:' + tx.toFixed(0) + 'px;top:' + ty.toFixed(0) + 'px;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;opacity:0');
      csAnim(csOutAnims, sp, [
        { transform: 'translate(-50%,-50%) rotate(45deg) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + (Math.cos(ang) * dist).toFixed(1) + 'px), calc(-50% + ' + (Math.sin(ang) * dist + reach * .06).toFixed(1) + 'px)) rotate(' + (200 + Math.random() * 200).toFixed(0) + 'deg) scale(0)', opacity: 0 },
      ], { duration: 620 + Math.random() * 380, delay: tPunch + Math.random() * 60, easing: 'cubic-bezier(.12, .75, .3, 1)', fill: 'both' });
    }
    /* latar & glow: pudar setelah punch */
    const tFade = tPunch + 130;
    csAnim(csOutAnims, csEl.querySelector('.cs-glow'), [{ opacity: 1, filter: 'brightness(1.5)' }, { opacity: 1, filter: 'brightness(2.4)', offset: .3 }, { opacity: 0, filter: 'brightness(1)' }], { duration: 560, delay: tPunch - 80, easing: 'ease-out', fill: 'forwards' });
    csAnim(csOutAnims, csEl.querySelector('.cs-backdrop'), [{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: tFade, easing: 'ease-in', fill: 'forwards' });

    csGoTimers.push(setTimeout(() => { try { q.go(); } catch (e) {  } }, tPunch + 90));
    csTimer = setTimeout(csFinish, tPunch + 90 + 760);
  }

  /* ----- keluar: BACK / X / ESC (kartu terbang kembali ke bar) ----- */
  function csLeave() {
    if (csState === 'closed' || csState === 'back' || csState === 'out') return;
    csState = 'back'; csReady = false; csPtrHot = null; csFocusHot = null; csSelTilt = false;
    kit.centerPick = null; kit.cpick = null;
    clearTimeout(csTimer);
    csEl.classList.remove('confirm', 'ready'); csEl.classList.add('out');
    if (csSel) csSel.slot.classList.remove('ring');
    const reduced = csReduced(), n = csSlots.length, mid = (n - 1) / 2;
    const g = (el) => { const c = getComputedStyle(el); return { t: c.transform, o: c.opacity }; };
    const cur = csSlots.map(s => g(s.slot)), gp = csSel ? g(csSel.pick) : null, gf = csSlots.map(s => g(s.float));
    csCancelList(csInAnims); csCancelList(csSelAnims); csCancelList(csPickAnims);
    csMeasure();
    if (reduced) {
      csAnim(csOutAnims, csEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      csTimer = setTimeout(csFinish, 200);
      return;
    }
    csAnim(csOutAnims, csEl.querySelector('.cs-backdrop'), [{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 260, easing: 'ease-in', fill: 'forwards' });
    csAnim(csOutAnims, csEl.querySelector('.cs-glow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
    ['.cs-head', '.cs-foot', '.cs-x'].forEach(sel => csAnim(csOutAnims, csEl.querySelector(sel), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: sel === '.cs-foot' ? 'translateY(16px)' : 'translateY(-12px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));
    const step = Math.min(42, 300 / Math.max(1, n / 2)), dur = 620;
    let end = 0;
    csSlots.map(s => ({ s, d: Math.abs(s.i - mid) })).sort((a, b) => b.d - a.d).forEach((o, rank) => {
      const s = o.s, fr = s.cell.getBoundingClientRect();
      if (csSel === s && gp) csAnim(csOutAnims, s.pick, [{ transform: gp.t }, { transform: 'none' }], { duration: 480, easing: csEase.out, fill: 'forwards' });
      if (csSel && s !== csSel) csAnim(csOutAnims, s.float, [{ opacity: gf[s.i].o, transform: gf[s.i].t }, { opacity: 1, transform: 'none' }], { duration: 360, easing: csEase.out, fill: 'forwards' });
      if (!fr.width) return;
      const f = csFlyKeys(s, fr), rot = (s.i - mid) * -1.2, delay = 40 + rank * step;
      end = Math.max(end, delay + dur);
      csAnim(csOutAnims, s.slot, [
        { transform: cur[s.i].t },
        { transform: 'translate(' + f.dx + 'px,' + f.dy + 'px) scale(' + f.sc + ') rotate(' + rot + 'deg)' },
      ], { duration: dur, delay, easing: csEase.inout, fill: 'both' });
    });
    csTimer = setTimeout(csFinish, end + 80);
  }

  function csFinish() {
    clearTimeout(csTimer);
    csGoTimers.forEach(clearTimeout); csGoTimers.length = 0;
    csFx.forEach(e => { try { e.remove(); } catch (x) {  } }); csFx.length = 0;
    csStopLoop();
    [csInAnims, csSelAnims, csPickAnims, csOutAnims].forEach(csCancelList);
    if (csEl) {
      csEl.classList.remove('show', 'confirm', 'out', 'ready');
      csEl.style.visibility = '';
      csEl.querySelector('.cs-row').replaceChildren();
    }
    sqBar.classList.remove('cs-covered');
    csSlots = []; csSel = null; csPtrHot = null; csFocusHot = null; csSelTilt = false; csReady = false;
    csState = 'closed';
  }

  window.addEventListener('keydown', (e) => {
    if (csState === 'closed' || csState === 'back' || csState === 'out') return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (csState === 'confirm') csNo(); else csLeave(); return; }
    if (csState === 'pick' && csReady) {
      const idx = csSlots.findIndex(s => s.slot === document.activeElement);
      const move = (to) => { e.preventDefault(); e.stopPropagation(); const t = csSlots[(to + csSlots.length) % csSlots.length]; if (t) t.slot.focus({ preventScroll: true }); };
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') return move(idx < 0 ? 0 : idx + 1);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') return move(idx < 0 ? 0 : idx - 1);
      if (e.key === 'Home') return move(0);
      if (e.key === 'End') return move(csSlots.length - 1);
      if ((e.key === 'Enter' || e.key === ' ') && idx >= 0) { e.preventDefault(); e.stopPropagation(); csSelect(csSlots[idx]); return; }
    }
    if (e.key && e.key.indexOf('Arrow') === 0) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  function openLineup(song, go) {
    if (kit.cpick) return true;
    if (csState !== 'closed') csFinish();
    if (!song || typeof go !== 'function') return false;
    kit.centerPick = null;
    kit.curSong = song;
    if (!sqBar.classList.contains('show')) return false;
    renderSquad();
    if (!autoLineup(song).length) return false;
    csBuild();
    if (!csFill()) return false;
    kit.cpick = { song, go, sel: null };
    const img = csEl.querySelector('.cs-cover img'), nm = csEl.querySelector('.cs-songtxt b');
    nm.textContent = song.title || song.id || '';
    img.style.display = 'none';
    img.onload = () => { img.style.display = 'block'; };
    img.onerror = () => { img.style.display = 'none'; };
    img.removeAttribute('src');
    if (song.cover) img.src = song.cover;
    csRenderText(true);
    csEnter();
    return true;
  }
})();
