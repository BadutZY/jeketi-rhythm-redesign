/* ==========================================================================
   OSHI PICKER
   --------------------------------------------------------------------------
   Layar Who is your oshi?: carousel kartu, filter team, konfirmasi,
   animasi masuk dari tombol PLAY dan animasi keluar. API controller: window.OshiPick.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const { esc, h, snd, C, getOshi, setOshi } = kit;
  Object.assign(kit, { pickOshi });

  // ------------------------------------------------------------------
  // PILIH OSHI
  // Carousel digerakkan pegas (requestAnimationFrame): posisi kartu dihitung terus-menerus dari
  // posisi pecahan, jadi geser jari / panah / controller selalu mulus dan tidak pernah "lompat".
  // Animasi masuk (pemain baru, dari tombol PLAY):
  //   kertas judul jatuh -> layar meredup -> hati keluar dari bekas tombol PLAY, melayang ke tengah,
  //   berdetak dua kali -> meledak jadi lingkaran warna yang menutup layar -> tumpukan kartu naik
  //   dan dikipas -> judul, filter, panel nama, panah menyusul.
  // Dari shop: lingkaran warna langsung mekar dari tengah lalu kartu dibagikan.
  // Animasi keluar: kartu lain jatuh, kartu oshi berkilau lalu mengecil, layar memudar.
  // window.OshiPick = API untuk controller (features/controller) selama layar ini terbuka.
  // ------------------------------------------------------------------
  function pickOshi(done, opts) {
    if (document.querySelector('.oshi-pick')) return;
    opts = opts || {};
    const reduceMo = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const canAnim = !reduceMo && typeof Element !== 'undefined' && !!Element.prototype.animate;
    const intro = canAnim ? (opts.intro || {}) : null;
    const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    const ov = h('div', 'oshi-pick' + (canAnim ? ' op-anim op-pre op-intro' : ''));
    ov.innerHTML =
      '<div class="op-dim"></div><div class="op-iris"></div><div class="op-ring"></div><div class="op-bg"></div><div class="op-fx"></div>' +
      '<div class="op-heart">' + HEART_SVG + '</div>' +
      '<div class="op-top"><div class="op-title"><span>' + Icon.svg('heart') + '</span> Who is your oshi?</div><div class="op-filters"></div></div>' +
      '<div class="op-main"><button class="op-arrow l" type="button" aria-label="Previous">' + Icon.svg('prev') + '</button><div class="op-car"></div><button class="op-arrow r" type="button" aria-label="Next">' + Icon.svg('play') + '</button>' +
      '<div class="op-side"><div class="op-count"></div><div class="op-name"></div><div class="op-team"></div><div class="op-hint">Swipe to browse.<br>Oshi card gets a bigger score bonus.</div><button class="sh-btn gold op-ok" type="button">' + Icon.svg('heart') + ' THIS IS MY OSHI</button></div></div>';
    document.body.appendChild(ov);
    const q = (s) => ov.querySelector(s);
    const car = q('.op-car'), fil = q('.op-filters'), nameEl = q('.op-name'), teamEl = q('.op-team'), countEl = q('.op-count'),
      ok = q('.op-ok'), fx = q('.op-fx'), topEl = q('.op-top'), sideEl = q('.op-side'), bgEl = q('.op-bg'), dimEl = q('.op-dim'),
      irisEl = q('.op-iris'), ringEl = q('.op-ring'), titleEl = q('.op-title'), heartEl = q('.op-heart'),
      arrows = Array.from(ov.querySelectorAll('.op-arrow'));
    let list = [], idx = 0, filter = 'all', done_ = false, dragMoved = false, introOn = !!intro;
    let fxBusy = false, fxGen = 0, fxAnims = [], fxEls = new Set(); // animasi ganti filter tim
    const els = new Map();

    for (let i = 0; i < 7; i++) fx.appendChild(h('i', '', Icon.svg('heart')));
    fx.querySelectorAll('i').forEach((el, i) => { el.style.left = (8 + i * 14) + '%'; el.style.animationDelay = (-i * 1.7) + 's'; el.style.fontSize = (12 + (i % 3) * 7) + 'px'; });

    // ---------------- posisi kartu (kontinu) ----------------
    // d = jarak kartu dari tengah (boleh pecahan). Kurva dibuat menyambung halus di d = 1
    // supaya kartu yang lewat tengah tidak terlihat "menyentak".
    const FAN = 4;
    const poseAt = (d) => {
      const a = Math.abs(d), sgn = d < 0 ? -1 : 1;
      const x = a <= 1 ? (.62 * a - .22 * a * a) : .40 + (Math.min(a, FAN + 1) - 1) * .18 + Math.max(0, a - FAN - 1) * .1;
      const s = a <= 1 ? (1 - .255 * a + .12 * a * a) : .88 - Math.min(a, 4) * .015;
      const r = Math.min(a, FAN + 1.5) * 6;
      return { x: sgn * x, r: sgn * r, s, a };
    };
    let pos = 0, vel = 0, target = 0, raf = 0, lastT = 0;
    const live = new Set();
    const clampI = (i) => Math.max(0, Math.min(list.length - 1, i));
    const place = () => {
      const lo = Math.floor(pos) - FAN - 2, hi = Math.ceil(pos) + FAN + 2;
      const now = new Set();
      for (let i = Math.max(0, lo); i <= Math.min(list.length - 1, hi); i++) {
        const el = els.get(list[i].id);
        if (!el) continue;
        const p = poseAt(i - pos);
        if (p.a > FAN + 1) continue;
        now.add(el);
        el.style.transform = 'translateX(calc(var(--pw) * ' + p.x.toFixed(4) + ')) rotate(' + p.r.toFixed(3) + 'deg) scale(' + p.s.toFixed(4) + ')';
        el.style.zIndex = String(1000 - Math.round(p.a * 20));
        el.style.opacity = p.a <= FAN ? '' : String(Math.max(0, FAN + 1 - p.a).toFixed(3));
        el._glow.style.opacity = String(Math.max(0, 1 - p.a * 1.8).toFixed(3));
        el._shade.style.opacity = String(Math.min(1, p.a * 1.4).toFixed(3));
        if (el.classList.contains('far')) el.classList.remove('far');
      }
      live.forEach(el => { if (!now.has(el)) { el.classList.add('far'); el.style.opacity = ''; } });
      live.clear(); now.forEach(el => live.add(el));
    };
    let sndAt = 0;
    const syncIdx = (sound) => {
      const c = clampI(Math.round(pos));
      if (c === idx && nameEl.textContent) return;
      idx = c;
      els.forEach(el => el.classList.remove('sel'));
      const m = list[idx];
      if (!m) return;
      const el = els.get(m.id);
      if (el) el.classList.add('sel');
      ov.style.setProperty('--tc', m.color);
      nameEl.textContent = m.name;
      fitName();
      teamEl.innerHTML = '<span>Team ' + esc(m.team) + '</span>';
      countEl.textContent = (idx + 1) + ' / ' + list.length;
      nameEl.classList.remove('pop'); void nameEl.offsetWidth; nameEl.classList.add('pop');
      const t = performance.now();
      if (sound && t - sndAt > 45) { sndAt = t; snd('hover'); }
    };
    // pegas sedikit di bawah kritis: berhenti lembut dengan pantulan yang hampir tak terlihat
    const K = 230, DAMP = 2 * Math.sqrt(K) * .86;
    const tick = (t) => {
      raf = 0;
      const dt = Math.min(.05, lastT ? (t - lastT) / 1000 : 1 / 60);
      lastT = t;
      if (!dragging) {
        let left = dt;
        while (left > 0) {
          const h_ = Math.min(left, 1 / 240);
          vel += (K * (target - pos) - DAMP * vel) * h_;
          pos += vel * h_;
          left -= h_;
        }
        if (Math.abs(target - pos) < .0008 && Math.abs(vel) < .002) { pos = target; vel = 0; }
      }
      place();
      syncIdx(true);
      if (dragging || pos !== target || vel !== 0) raf = requestAnimationFrame(tick);
      else lastT = 0;
    };
    const kick = () => { if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } };
    const snapTo = (i) => { if (raf) cancelAnimationFrame(raf); raf = 0; pos = target = i; vel = 0; place(); syncIdx(false); };
    const goTo = (i) => {
      if (introOn || done_ || fxBusy || !list.length) return;
      target = clampI(i);
      kick();
    };
    const step = (d) => goTo(Math.round(target) + d);

    const fitName = () => {
      nameEl.style.fontSize = '';
      const box = nameEl.parentNode, cs = getComputedStyle(box), avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      let fs = parseFloat(getComputedStyle(nameEl).fontSize), guard = 0;
      while (avail > 0 && nameEl.scrollWidth > avail && fs > 14 && guard++ < 50) { fs -= 2; nameEl.style.fontSize = fs + 'px'; }
    };

    // ---------------- geser (jari / mouse) ----------------
    let down = false, dragging = false, dragX = 0, dragPos = 0, pid = -1, hist = [];
    const stepPx = () => { const f = car.firstElementChild; return Math.max(40, (f ? f.offsetWidth : 200) * .34); };
    car.addEventListener('pointerdown', (e) => {
      if (introOn || done_ || fxBusy) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      down = true; dragging = false; dragMoved = false; dragX = e.clientX; dragPos = pos; pid = e.pointerId;
      hist = [{ x: e.clientX, t: performance.now() }];
    });
    car.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== pid) return;
      const dx = e.clientX - dragX;
      if (!dragging) {
        if (Math.abs(dx) < 8) return;
        dragging = true; dragMoved = true; vel = 0; dragX = e.clientX; dragPos = pos;
        car.classList.add('dragging');
        try { car.setPointerCapture(e.pointerId); } catch (er) {  }
      }
      let p = dragPos - (e.clientX - dragX) / stepPx();
      const max = list.length - 1;
      if (p < 0) p = p * .3; else if (p > max) p = max + (p - max) * .3; // karet di ujung
      pos = p;
      const t = performance.now();
      hist.push({ x: e.clientX, t });
      while (hist.length > 2 && t - hist[0].t > 90) hist.shift();
      kick();
    });
    const endDrag = (e) => {
      if (!down || (e && e.pointerId !== pid)) return;
      down = false;
      if (dragging) {
        dragging = false;
        car.classList.remove('dragging');
        const a = hist[0], b = hist[hist.length - 1], dt = Math.max(16, b.t - a.t);
        const v = -((b.x - a.x) / dt) * 1000 / stepPx(); // indeks per detik
        vel = Math.max(-40, Math.min(40, v));
        target = clampI(Math.round(pos + vel * .16));
        kick();
      }
      setTimeout(() => { dragMoved = false; }, 0);
    };
    car.addEventListener('pointerup', endDrag);
    car.addEventListener('pointercancel', endDrag);
    car.addEventListener('lostpointercapture', endDrag);
    let wheelAt = 0;
    car.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (introOn || done_ || fxBusy) return;
      const t = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (t - wheelAt < 70 || Math.abs(d) < 4) return;
      wheelAt = t; step(d > 0 ? 1 : -1);
    }, { passive: false });
    arrows[0].addEventListener('click', () => step(-1));
    arrows[1].addEventListener('click', () => step(1));

    // ---------------- filter team ----------------
    const teamKeys = () => ['all'].concat(C().TEAMS.map(t => t.id));
    const setFilter = (k) => {
      if (introOn || done_ || filter === k) return;
      // ganti tim: kartu tim lama jatuh ke bawah, kartu tim baru naik (lihat filterFx)
      const from = canAnim ? captureFx() : null;
      cancelFx();
      filter = k; build(); snd('hover');
      if (from) filterFx(from); else glint(els.get(list[idx] && list[idx].id));
    };
    const teamStep = (d) => { const ks = teamKeys(); const i = ks.indexOf(filter); setFilter(ks[(i + d + ks.length) % ks.length]); };

    // ---------------- konfirmasi ----------------
    let confirmEl = null, confirmSel = 0;
    const confirmBtns = () => confirmEl ? [confirmEl.querySelector('.oc-yes'), confirmEl.querySelector('.oc-no')] : [];
    const confirmFocus = (i) => {
      const b = confirmBtns(); if (!b.length) return;
      confirmSel = (i + 2) % 2;
      b.forEach((x, k) => x.classList.toggle('oc-focus', k === confirmSel));
      try { b[confirmSel].focus({ preventScroll: true }); } catch (er) {  }
    };
    const closeConfirm = () => { if (confirmEl) { confirmEl.remove(); confirmEl = null; } };
    const openConfirm = () => {
      const m = list[idx];
      if (!m || done_ || confirmEl || introOn || fxBusy) return;
      if (Math.abs(pos - idx) > .02) { target = idx; kick(); } // pastikan kartu sudah pas di tengah
      confirmEl = h('div', 'oshi-confirm');
      confirmEl.innerHTML =
        '<div class="oc-box" role="dialog" aria-modal="true"><div class="oc-title">PICK <b>' + esc(m.name.toUpperCase()) + '</b> AS YOUR OSHI?</div>' +
        '<div class="oc-btns"><button type="button" class="sh-btn gold oc-yes">YES</button><button type="button" class="sh-btn alt oc-no">NO</button></div></div>';
      confirmEl.querySelector('.oc-yes').addEventListener('click', () => { closeConfirm(); choose(m); });
      confirmEl.querySelector('.oc-no').addEventListener('click', () => { closeConfirm(); snd('hover'); });
      confirmEl.addEventListener('click', (e) => { if (e.target === confirmEl) closeConfirm(); });
      document.body.appendChild(confirmEl);
      const tt = confirmEl.querySelector('.oc-title'), bx = confirmEl.querySelector('.oc-box');
      const avail = bx.clientWidth - parseFloat(getComputedStyle(bx).paddingLeft) - parseFloat(getComputedStyle(bx).paddingRight);
      let fs = parseFloat(getComputedStyle(tt).fontSize), guard = 0;
      while (avail > 0 && tt.scrollWidth > avail && fs > 10 && guard++ < 60) { fs -= 1; tt.style.fontSize = fs + 'px'; }
      snd('hover');
      confirmFocus(0);
    };
    ok.addEventListener('click', openConfirm);

    const onKey = (e) => {
      if (!ov.isConnected) return;
      if (confirmEl) {
        const c = e.code;
        if (c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); e.stopPropagation(); confirmBtns()[confirmSel].click(); }
        else if (c === 'Escape') { e.preventDefault(); e.stopPropagation(); closeConfirm(); }
        else if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'Tab') { e.preventDefault(); e.stopPropagation(); confirmFocus(confirmSel + 1); snd('hover'); }
        return;
      }
      const mine = ['ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter', 'PageUp', 'PageDown', 'Home', 'End'];
      if (mine.indexOf(e.code) < 0) return;
      e.preventDefault(); e.stopPropagation();
      if (introOn || done_ || fxBusy) return;
      if (e.code === 'ArrowLeft') step(-1);
      else if (e.code === 'ArrowRight') step(1);
      else if (e.code === 'PageUp') step(-5);
      else if (e.code === 'PageDown') step(5);
      else if (e.code === 'Home') goTo(0);
      else if (e.code === 'End') goTo(list.length - 1);
      else openConfirm();
    };
    window.addEventListener('keydown', onKey, true);

    window.OshiPick = {
      open: () => ov.isConnected && !done_,
      state: () => (!ov.isConnected || done_) ? 'done' : introOn ? 'intro' : confirmEl ? 'confirm' : 'browse',
      step: (d) => { if (!confirmEl) step(d); },
      team: (d) => { if (!confirmEl) teamStep(d); },
      choose: () => { if (confirmEl) confirmBtns()[confirmSel].click(); else openConfirm(); },
      back: () => { if (confirmEl) { closeConfirm(); return true; } return false; },
      move: (d) => { if (confirmEl) { confirmFocus(confirmSel + d); snd('hover'); } }
    };

    // ---------------- kartu ----------------
    const makeItem = (m) => {
      const c = h('div', 'op-item far'); c.style.setProperty('--tc', m.color);
      const glow = h('i', 'op-glow');
      const pic = h('div', 'op-pic');
      const im = new Image(); im.alt = m.name; im.draggable = false; im.decoding = 'async';
      im.onerror = () => im.replaceWith(h('div', 'op-ph', '<b>' + esc(m.name) + '</b><small>Team ' + esc(m.team) + '</small>'));
      im.src = m.front;
      const shade = h('i', 'op-shade');
      pic.appendChild(im); pic.appendChild(shade);
      c.appendChild(glow); c.appendChild(pic);
      c._glow = glow; c._shade = shade;
      c.addEventListener('click', () => { if (dragMoved || introOn || done_) return; const i = list.findIndex(x => x.id === m.id); if (i >= 0 && i !== idx) goTo(i); });
      return c;
    };
    const build = (keepId) => {
      const cur = keepId || (list[idx] && list[idx].id) || getOshi();
      list = C().MEMBERS.filter(m => filter === 'all' || m.team === filter);
      list.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
      if (!els.size) {
        const frag = document.createDocumentFragment();
        C().MEMBERS.forEach(m => { const c = makeItem(m); els.set(m.id, c); frag.appendChild(c); });
        car.appendChild(frag);
      }
      els.forEach(el => { el.classList.add('far'); el.style.opacity = ''; });
      live.clear();
      if (!fil.children.length) {
        teamKeys().forEach((k) => {
          const b = h('button', '', k === 'all' ? 'ALL' : k.toUpperCase()); b.type = 'button'; b.dataset.k = k;
          b.addEventListener('click', () => setFilter(k));
          fil.appendChild(b);
        });
      }
      Array.from(fil.children).forEach((b) => b.classList.toggle('on', b.dataset.k === filter));
      nameEl.textContent = '';
      snapTo(Math.max(0, list.findIndex(m => m.id === cur)));
    };

    // ---------------- animasi ----------------
    const run = (el, frames, o) => {
      if (!el || !el.animate) return null;
      try { return el.animate(frames, Object.assign({ fill: 'backwards' }, o)); } catch (er) { return null; }
    };
    const glint = (el) => {
      if (!el) return;
      el.classList.remove('op-glint'); void el.offsetWidth; el.classList.add('op-glint');
      setTimeout(() => el.classList.remove('op-glint'), 1100);
    };
    const visibleCards = () => {
      const out = [];
      list.forEach((m, i) => { const el = els.get(m.id); if (el && !el.classList.contains('far')) out.push({ m, i, el }); });
      return out;
    };
    const tf = (x, y, r, s) => 'translate(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px) rotate(' + r.toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')';
    // ---------------- animasi ganti filter tim ----------------
    // Semua kartu yang tidak termasuk tim terpilih JATUH ke bawah layar (yang paling pinggir dulu),
    // kartu tim terpilih yang masih terlihat bergeser mulus ke susunan kipas barunya, dan kartu tim
    // baru NAIK dari bawah (dari tengah ke pinggir). Pindah tim (love -> passion): kartu love jatuh
    // dulu, lalu kartu passion naik. Perubahan filter di tengah animasi langsung disambung dari posisi
    // kartu saat itu (tidak melompat).
    const cancelFx = () => {
      fxGen++;
      fxAnims.forEach(a => { try { a.cancel(); } catch (er) {  } });
      fxAnims = []; fxEls.clear(); fxBusy = false;
    };
    // keadaan visual kartu SEKARANG (termasuk yang sedang beranimasi) sebelum daftar diganti
    const captureFx = () => {
      const from = { c: idx, ids: new Map(), items: [] };
      list.forEach((m, i) => from.ids.set(m.id, i));
      els.forEach((el, id) => {
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden') return;
        from.items.push({ el, id, t: cs.transform, o: cs.opacity, i: from.ids.has(id) ? from.ids.get(id) : null });
      });
      return from;
    };
    const filterFx = (from) => {
      const gen = ++fxGen;
      const H = window.innerHeight || document.documentElement.clientHeight || 800;
      const car0 = car.getBoundingClientRect();
      const dropY = Math.max(H - car0.top, H * .6) + 60;           // sampai benar-benar keluar layar
      const ni = new Map(); list.forEach((m, i) => ni.set(m.id, i));
      // pose di tepi kipas (di belakang kartu lain, transparan): tempat kartu keluar / masuk dengan bergeser
      const edgeT = (side) => {
        const p = poseAt(side * (FAN + 1));
        return 'translateX(calc(var(--pw) * ' + p.x.toFixed(4) + ')) rotate(' + p.r.toFixed(3) + 'deg) scale(' + p.s.toFixed(4) + ')';
      };
      const seen = new Set();
      const stay = [], goneAll = [];
      from.items.forEach(o => {
        seen.add(o.el);
        if (o.el.classList.contains('far')) goneAll.push(o); else stay.push(o);
      });
      // kartu yang tersaring habis (bukan anggota daftar baru) -> JATUH
      // kartu yang masih anggota daftar baru tapi urutannya bergeser keluar dari kipas -> BERGESER keluar
      const gone = goneAll.filter(o => !ni.has(o.id));
      const slideOut = goneAll.filter(o => ni.has(o.id));
      const enter = [];
      list.forEach((m, i) => {
        const el = els.get(m.id);
        if (el && !el.classList.contains('far') && !seen.has(el)) enter.push({ el, id: m.id, i });
      });
      // daftar baru memuat semua kartu lama (mis. TEAM -> ALL): tidak ada yang jatuh, semuanya bergeser
      const superset = !gone.length;
      const anims = [];
      const add = (a) => { if (a) anims.push(a); return a; };
      const rise = 'cubic-bezier(.2,.95,.25,1.04)';
      const glide = 'cubic-bezier(.3,.85,.25,1)';
      // 1) kartu yang tidak cocok jatuh (pinggir dulu, tengah terakhir)
      const gDist = (o) => Math.abs((o.i == null ? 0 : o.i) - from.c);
      gone.sort((a, b) => gDist(b) - gDist(a));
      let dropEnd = 0;
      gone.forEach((o, n) => {
        const d = (o.i == null ? 0 : o.i) - from.c, sg = d < 0 ? -1 : 1;
        const delay = Math.min(n * 32, 260), dur = 520 + Math.min(Math.abs(d), 4) * 25;
        dropEnd = Math.max(dropEnd, delay + dur);
        fxEls.add(o.el);
        const a = add(run(o.el, [
          { transform: o.t, opacity: o.o, visibility: 'visible', offset: 0, easing: 'cubic-bezier(.55,.05,.9,.45)' },
          { transform: 'translateY(' + dropY.toFixed(0) + 'px) rotate(' + (sg * (8 + Math.min(Math.abs(d), 4) * 2)) + 'deg) ' + (o.t === 'none' ? '' : o.t), opacity: 1, visibility: 'visible', offset: .82 },
          { transform: 'translateY(' + dropY.toFixed(0) + 'px) rotate(' + (sg * 14) + 'deg) ' + (o.t === 'none' ? '' : o.t), opacity: 0, visibility: 'visible' }
        ], { delay, duration: dur, fill: 'both' }));
        if (a) a.onfinish = () => { try { a.cancel(); } catch (er) {  } fxEls.delete(o.el); };
      });
      // 2) kartu yang bergeser keluar dari kipas: meluncur ke tepi, mengecil & memudar di belakang kartu lain
      let slideEnd = 0;
      slideOut.sort((a, b) => Math.abs(ni.get(b.id) - idx) - Math.abs(ni.get(a.id) - idx));
      slideOut.forEach((o, n) => {
        const side = ni.get(o.id) < idx ? -1 : 1;
        const delay = Math.min(n * 26, 220), dur = 640;
        slideEnd = Math.max(slideEnd, delay + dur);
        fxEls.add(o.el);
        const a = add(run(o.el, [
          { transform: o.t, opacity: o.o, visibility: 'visible', offset: 0 },
          { transform: edgeT(side), opacity: 0, visibility: 'visible' }
        ], { delay, duration: dur, easing: glide, fill: 'both' }));
        if (a) a.onfinish = () => { try { a.cancel(); } catch (er) {  } fxEls.delete(o.el); };
      });
      const gap = gone.length ? Math.min(dropEnd * .52, 340) : (slideOut.length ? 130 : 0);
      // 3) kartu yang tetap terlihat bergeser ke susunan kipas baru
      let riseEnd = 0;
      stay.forEach(o => {
        const to = getComputedStyle(o.el), toT = to.transform, toO = to.opacity;
        const d = Math.abs((from.ids.has(o.id) ? from.ids.get(o.id) : 0) - from.c);
        const delay = gone.length ? Math.min(120 + d * 18, 300) : Math.min(d * 20, 160), dur = 700;
        riseEnd = Math.max(riseEnd, delay + dur);
        add(run(o.el, [{ transform: o.t, opacity: o.o }, { transform: toT, opacity: toO }],
          { delay, duration: dur, easing: glide, fill: 'backwards' }));
      });
      // 4) kartu yang baru masuk ke kipas:
      //    - urutannya menggantikan kartu yang bergeser keluar (atau daftar hanya bertambah) -> MELUNCUR masuk dari tepi
      //    - pindah tim (kartu tim lain jatuh) -> NAIK dari bawah, dari kartu tengah ke pinggir
      enter.sort((a, b) => Math.abs(a.i - idx) - Math.abs(b.i - idx));
      enter.forEach((o, n) => {
        const cs = getComputedStyle(o.el), toT = cs.transform, toO = cs.opacity;
        const d = o.i - idx, sg = d < 0 ? -1 : 1;
        const delay = gap + Math.min(n * 55, 440), dur = 760;
        riseEnd = Math.max(riseEnd, delay + dur);
        const base = toT === 'none' ? '' : toT;
        if (superset || from.ids.has(o.id)) {
          add(run(o.el, [
            { transform: edgeT(sg), opacity: 0, offset: 0 },
            { opacity: toO, offset: .45 },
            { transform: toT, opacity: toO }
          ], { delay: gap + Math.min(n * 40, 360), duration: 720, easing: glide, fill: 'backwards' }));
          return;
        }
        add(run(o.el, [
          { transform: 'translateY(' + (dropY * .8).toFixed(0) + 'px) rotate(' + (-sg * 9) + 'deg) scale(.9) ' + base, opacity: 0, offset: 0 },
          { opacity: toO, offset: .3 },
          { transform: toT, opacity: toO }
        ], { delay, duration: dur, easing: rise, fill: 'backwards' }));
      });
      // kartu tengah berkilau setelah semuanya tertata
      fxAnims = anims;
      fxBusy = anims.length > 0;
      const settle = Math.max(dropEnd, slideEnd, riseEnd, gap + 720);
      setTimeout(() => {
        if (gen !== fxGen) return;
        fxBusy = false; fxAnims = [];
        glint(els.get(list[idx] && list[idx].id));
      }, Math.max(0, settle - 80));
    };
    const endIntro = () => {
      if (!introOn) return;
      introOn = false;
      ov.classList.remove('op-pre', 'op-intro');
      glint(els.get(list[idx] && list[idx].id));
    };
    const playIntro = () => {
      const W = window.innerWidth || document.documentElement.clientWidth;
      const H = window.innerHeight || document.documentElement.clientHeight;
      const now = performance.now();
      const fromPlay = typeof intro.x === 'number' && typeof intro.y === 'number';
      const t0 = fromPlay && typeof intro.t0 === 'number' ? Math.min(intro.t0, now) : now;
      const at = (ms) => Math.max(0, t0 + ms - performance.now());
      const cx = W / 2, cy = H / 2;

      // ---- tahap 1 (hanya dari PLAY): tunggu kertas judul jatuh, lalu hati keluar & berdetak ----
      let B = 0; // saat lingkaran warna mekar
      if (fromPlay) {
        // kertas judul (features/transitions) selesai jatuh ±1230 ms setelah klik
        const DIM = 820, HEART = 1180, BEAT = 1660;
        B = 2260;
        const core = heartEl.firstChild; // detak & ledakan di elemen dalam, gerak masuk di elemen luar
        run(dimEl, [{ opacity: 0 }, { opacity: 1 }], { delay: at(DIM), duration: 520, easing: 'ease-out', fill: 'both' });
        const hx = intro.x - cx, hy = intro.y - cy;
        run(heartEl, [
          { translate: hx + 'px ' + hy + 'px', scale: '.15', rotate: '-24deg', opacity: 0, offset: 0, easing: 'cubic-bezier(.2,.8,.25,1)' },
          { translate: (hx * .35) + 'px ' + (hy * .35 - 40) + 'px', scale: '.8', rotate: '-8deg', opacity: 1, offset: .5, easing: 'cubic-bezier(.3,1.5,.5,1)' },
          { translate: '0px 0px', scale: '1', rotate: '0deg', opacity: 1, offset: 1 }
        ], { delay: at(HEART), duration: 500, fill: 'both' });
        // detak "lub-dub"
        run(core, [
          { scale: '1', offset: 0 }, { scale: '1.16', offset: .16 }, { scale: '.98', offset: .34 },
          { scale: '1.26', offset: .54 }, { scale: '1', offset: .86 }, { scale: '1', offset: 1 }
        ], { delay: at(BEAT), duration: 460, easing: 'ease-in-out', fill: 'none' });
        setTimeout(() => { if (!done_ && ov.isConnected) snd('hover'); }, at(BEAT));
        // meledak: menyusut sedikit (ancang-ancang) lalu membesar & hilang jadi lingkaran warna
        run(core, [
          { scale: '1', opacity: 1, offset: 0, easing: 'cubic-bezier(.5,0,.6,1)' },
          { scale: '.8', opacity: 1, offset: .28, easing: 'cubic-bezier(.2,.8,.3,1)' },
          { scale: '3.4', opacity: 0, offset: 1 }
        ], { delay: at(B - 140), duration: 520, fill: 'forwards' });
        // percikan hati kecil
        for (let i = 0; i < 10; i++) {
          const sp = h('i', 'op-spark', HEART_SVG);
          sp.style.fontSize = (12 + (i % 4) * 5) + 'px';
          ov.insertBefore(sp, topEl);
          const ang = (i / 10) * Math.PI * 2 + .3, dist = Math.min(W, H) * (.28 + (i % 3) * .07);
          const an = run(sp, [
            { translate: '0px 0px', scale: '.2', opacity: 0, offset: 0 },
            { translate: (Math.cos(ang) * dist * .5).toFixed(1) + 'px ' + (Math.sin(ang) * dist * .5).toFixed(1) + 'px', scale: '1', opacity: 1, offset: .35 },
            { translate: (Math.cos(ang) * dist).toFixed(1) + 'px ' + (Math.sin(ang) * dist + 30).toFixed(1) + 'px', scale: '.6', opacity: 0, offset: 1 }
          ], { delay: at(B), duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
          if (an) an.onfinish = () => sp.remove(); else sp.remove();
        }
      }

      // ---- tahap 2: lingkaran warna menutup layar ----
      const R = Math.hypot(W / 2, H / 2) + 30;
      [irisEl, ringEl].forEach(el => { el.style.left = (cx - R) + 'px'; el.style.top = (cy - R) + 'px'; el.style.width = el.style.height = (R * 2) + 'px'; });
      const IRIS_D = fromPlay ? 720 : 560;
      run(irisEl, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { delay: at(B), duration: IRIS_D, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'both' });
      run(ringEl, [
        { transform: 'scale(0)', opacity: 1 },
        { transform: 'scale(.75)', opacity: 1, offset: .7 },
        { transform: 'scale(1.04)', opacity: 0 }
      ], { delay: at(B + 20), duration: IRIS_D, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'both' });
      run(bgEl, [{ opacity: 0 }, { opacity: 1 }], { delay: at(B + IRIS_D * .55), duration: 520, easing: 'ease-out' });

      // ---- tahap 3: kartu dibagikan + UI ----
      const D = B + (fromPlay ? 320 : 170);
      const vis = visibleCards();
      const waits = vis.map(o => { const im = o.el.querySelector('img'); return im && im.decode ? im.decode().catch(() => {}) : Promise.resolve(); });
      let fired = false;
      const go = () => {
        if (fired || !ov.isConnected) return;
        fired = true;
        if (done_) return;
        let longest = 0;
        vis.forEach(o => {
          const d = o.i - idx, a = Math.abs(d), p = poseAt(d);
          const pw = parseFloat(getComputedStyle(o.el).width) || o.el.offsetWidth;
          const jx = d * 4, jr = d * 1.4;
          const RISE = 640, SPREAD = 680, hold = a ? 50 + (a - 1) * 70 : 0, dur = RISE + hold + SPREAD;
          const stack = tf(jx, -a * 3, jr, .9);
          const kf = [{ transform: tf(jx * 3, H * 1.08 + a * 18, jr - 10, .84), offset: 0, easing: 'cubic-bezier(.16,1,.3,1)' }];
          if (hold) {
            kf.push({ transform: stack, offset: RISE / dur, easing: 'linear' });
            kf.push({ transform: stack, offset: (RISE + hold) / dur, easing: 'cubic-bezier(.3,1.25,.5,1)' });
          } else {
            kf.push({ transform: stack, offset: RISE / dur, easing: 'cubic-bezier(.3,1.25,.5,1)' });
          }
          kf.push({ transform: tf(p.x * pw, 0, p.r, p.s), offset: 1 });
          run(o.el, kf, { delay: at(D), duration: dur });
          if (o.el._glow) run(o.el._glow, [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: a ? 0 : 1 }], { delay: at(D), duration: dur });
          longest = Math.max(longest, dur);
        });
        run(fx, [{ opacity: 0 }, { opacity: 1 }], { delay: at(D + 500), duration: 900, easing: 'ease-out' });
        run(topEl, [{ opacity: 0 }, { opacity: 1 }], { delay: at(D + 400), duration: 200, easing: 'linear' });
        run(titleEl, [{ opacity: 0, translate: '0 -30px', scale: '.8' }, { opacity: 1, translate: '0 0', scale: '1' }], { delay: at(D + 420), duration: 680, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        Array.from(fil.children).forEach((b, i) => run(b, [{ opacity: 0, translate: '0 -16px', scale: '.6' }, { opacity: 1, translate: '0 0', scale: '1' }], { delay: at(D + 560 + i * 70), duration: 460, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
        run(sideEl, [{ opacity: 0, translate: '52px 0' }, { opacity: 1, translate: '0 0' }], { delay: at(D + 700), duration: 720, easing: 'cubic-bezier(.22,1.18,.36,1)' });
        Array.from(sideEl.children).forEach((c, i) => run(c, [{ opacity: 0, translate: '20px 0' }, { opacity: 1, translate: '0 0' }], { delay: at(D + 800 + i * 65), duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }));
        const arrowAt = D + Math.max(900, longest - 400);
        arrows.forEach((b, i) => run(b, [{ opacity: 0, scale: '.3' }, { opacity: 1, scale: '1' }], { delay: at(arrowAt + i * 60), duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
        // tampil di frame yang sama dengan mulainya animasi (posisi awal dipegang fill: backwards)
        ov.classList.remove('op-pre');
        setTimeout(endIntro, at(D + Math.max(longest, 1350)));
      };
      Promise.all(waits).then(() => setTimeout(go, Math.max(0, at(D) - 30)), () => setTimeout(go, Math.max(0, at(D) - 30)));
      setTimeout(go, at(D + 380));
      // pengaman: apa pun yang terjadi, layar ini pasti bisa dipakai
      setTimeout(() => { go(); endIntro(); }, at(D + 4200));
    };

    // ---------------- animasi keluar ----------------
    const choose = (m) => {
      if (done_) return;
      done_ = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (pos !== idx) { pos = target = idx; vel = 0; place(); }
      setOshi(m.id); snd('fanfare');
      try { if (navigator.vibrate) navigator.vibrate([20, 30, 60]); } catch (e) {  }
      const sel = els.get(m.id);
      if (sel) {
        const r = sel.getBoundingClientRect();
        for (let i = 0; i < 14; i++) {
          const hh = h('i', 'op-burst', Icon.svg('heart'));
          hh.style.left = (r.left + r.width / 2) + 'px'; hh.style.top = (r.top + r.height * .55) + 'px';
          hh.style.fontSize = (14 + Math.random() * 18) + 'px';
          ov.appendChild(hh);
          const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 150;
          hh.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 40}px)) scale(1)`, opacity: 0 }], { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => hh.remove();
        }
      }
      ov.classList.add('chosen');
      const finish = () => {
        window.removeEventListener('keydown', onKey, true);
        if (window.OshiPick && window.OshiPick.open === api.open) window.OshiPick = null;
        if (done) done();
      };

      if (!canAnim) {
        setTimeout(() => {
          finish();
          ov.classList.add('out'); setTimeout(() => ov.remove(), 280);
        }, 750);
        return;
      }

      const H = window.innerHeight || document.documentElement.clientHeight;
      const out = (el, frames, o) => { if (el && el.animate) { try { el.animate(frames, Object.assign({ fill: 'forwards' }, o)); } catch (er) {  } } };
      list.forEach((mm, i) => {
        const el = els.get(mm.id);
        if (!el || el === sel || el.classList.contains('far')) return;
        const d = i - idx, a = Math.abs(d), sgn = d < 0 ? -1 : 1;
        out(el, [
          { translate: '0px 0px', rotate: '0deg', opacity: 1 },
          { translate: (sgn * 10) + 'px -14px', rotate: (sgn * -2) + 'deg', opacity: 1, offset: .18 },
          { translate: (sgn * 40) + 'px ' + Math.round(H * 1.15) + 'px', rotate: (sgn * 16) + 'deg', opacity: .85 }
        ], { delay: 90 + (a - 1) * 60, duration: 640, easing: 'cubic-bezier(.5,0,.75,.35)' });
      });
      out(topEl, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -24px' }], { duration: 320, easing: 'cubic-bezier(.5,0,.75,0)' });
      out(sideEl, [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '48px 0' }], { delay: 60, duration: 360, easing: 'cubic-bezier(.5,0,.75,0)' });
      arrows.forEach(b => out(b, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.4' }], { duration: 220, easing: 'ease-in' }));
      if (sel) {
        const pic = sel.querySelector('.op-pic');
        if (pic) {
          const flash = h('i', 'op-flash');
          pic.appendChild(flash);
          out(flash, [{ opacity: .9 }, { opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
        }
        glint(sel);
        out(sel, [
          { scale: '1', translate: '0px 0px', opacity: 1, offset: 0, easing: 'cubic-bezier(.3,1.6,.5,1)' },
          { scale: '1.09', translate: '0px 0px', opacity: 1, offset: .16, easing: 'ease-in-out' },
          { scale: '1.05', translate: '0px 0px', opacity: 1, offset: .58, easing: 'cubic-bezier(.55,0,.75,.2)' },
          { scale: '.42', translate: '0px ' + Math.round(-H * .06) + 'px', opacity: 0, offset: 1 }
        ], { duration: 1220 });
      }
      out(ov, [{ opacity: 1 }, { opacity: 0 }], { delay: 780, duration: 440, easing: 'ease-in-out' });
      setTimeout(finish, 720);
      setTimeout(() => ov.remove(), 1260);
    };
    const api = window.OshiPick;

    build();
    if (intro) playIntro();
  }
})();
