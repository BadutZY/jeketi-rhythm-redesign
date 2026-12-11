/* ==========================================================================
   LINEUP EDITOR
   --------------------------------------------------------------------------
   Pemain memilih sendiri kartu yang dipakai di sebuah lagu.
   - Tombol "EDIT LINEUP" / "FIXED LINEUP" ada di pojok kanan atas bar lineup
     (bar kartu di bawah layar Pick a Song), jadi selalu dekat dengan kartunya.
   - Aturan lagu (siapa yang boleh dipilih, maksimal berapa) ada di
     shop-core.js -> lineupRule(). File ini hanya tampilan + animasi.
   Animasi: kartu lineup terbang dari bar ke panggung editor, kartu yang dipilih
   terbang melengkung dari koleksi ke slot (mendarat dengan cincin emas + percikan),
   kartu yang dilepas terbang kembali ke koleksi, SAVE menerbangkan semua kartu
   kembali ke bar lalu bar berkilau.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const {
    esc, h, C, GUESTS, member, bestT, mkCard, sqBar, sqGrid, renderSquad, lineupRule, lineupPool,
    customLineup, setCustomLineup, bestLineup, calc, songGuests, MAX_LINEUP
  } = kit;
  Object.assign(kit, { openLineupEditor, syncEditBtn });

  const ease = { out: 'cubic-bezier(.22, 1, .36, 1)', fly: 'cubic-bezier(.3, .75, .25, 1)', inout: 'cubic-bezier(.55, 0, .2, 1)', spring: 'cubic-bezier(.34, 1.45, .5, 1)' };
  const reduced = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  const snd = (name, arg) => { try { if (typeof UI_SND !== 'undefined' && UI_SND[name]) { if (typeof ensureAudio === 'function') ensureAudio(); UI_SND[name](arg); } } catch (e) {  } };
  const anim = (list, el, kf, o) => { if (!el || !el.animate) return null; try { const a = el.animate(kf, o); if (list) list.push(a); return a; } catch (e) { return null; } };
  const cancelList = (l) => { l.forEach(a => { try { a.cancel(); } catch (e) {  } }); l.length = 0; };
  const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.21a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';

  /* ==========================================================================
     TOMBOL DI BAR LINEUP
     ========================================================================== */
  const btn = h('button', 'le-btn');
  btn.type = 'button';
  btn.id = 'lineup-edit-btn';
  btn.innerHTML = '<span class="le-btn-ic"></span><span class="le-btn-tx"></span>';
  sqBar.appendChild(btn);
  const btnIc = btn.querySelector('.le-btn-ic'), btnTx = btn.querySelector('.le-btn-tx');
  let btnState = '';

  const LOCK_MSG = {
    trainee: 'FIXED LINEUP · TRAINEE SONG, ALL TRAINEES PERFORM',
    fixed: 'FIXED LINEUP · THIS SONG HAS SET MEMBERS'
  };
  function syncEditBtn() {
    const song = kit.curSong, rule = song ? lineupRule(song) : null;
    const st = !song ? 'none' : rule.editable ? 'edit' : 'lock:' + rule.reason;
    btn.hidden = st === 'none';
    btn.classList.toggle('lock', st.indexOf('lock') === 0);
    btn.classList.toggle('custom', !!(song && customLineup(song)));
    if (st === btnState) return;
    const first = !btnState || btnState === 'none';
    btnState = st;
    if (st === 'none') return;
    btnIc.innerHTML = st === 'edit' ? PENCIL : Icon.svg('lock');
    btnTx.textContent = st === 'edit' ? 'EDIT LINEUP' : 'FIXED LINEUP';
    btn.setAttribute('aria-label', st === 'edit' ? 'Edit lineup: choose your cards for this song' : (LOCK_MSG[rule.reason] || 'Lineup is fixed'));
    btn.title = st === 'edit' ? 'Choose which cards you bring to this song' : (LOCK_MSG[rule.reason] || '');
    if (!first && !reduced()) anim(null, btn, [{ transform: 'translateY(-62%) rotateX(90deg)' }, { transform: 'translateY(-62%) rotateX(0)' }], { duration: 360, easing: ease.spring });
  }
  let toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = h('div', 'le-toast'); toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const song = kit.curSong;
    if (!song) return;
    const rule = lineupRule(song);
    if (rule.editable) { snd('shop'); openLineupEditor(song); return; }
    snd('no');
    toast(LOCK_MSG[rule.reason] || 'FIXED LINEUP');
    anim(null, btn, [{ translate: '0 0' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' });
  });

  /* ==========================================================================
     STATE EDITOR
     ========================================================================== */
  let el = null, state = 'closed';
  let song = null, rule = null, ids = [], orig = [], autoMode = true, filter = 'all', pool = [];
  let slots = [];                 // { el, id }  slot bebas (bukan guest)
  let guestSlots = [];            // { el, id }
  const lineEls = new Map();      // id -> wrapper kartu di slot
  const ownEls = new Map();       // id -> tombol kartu di koleksi
  const flyAnims = [], enterAnims = [], exitAnims = [];
  const timers = [];
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  const holding = new Map();       // id -> token: kartu koleksi yang menunggu kartunya mendarat kembali
  let holdTok = 0;
  let busy = 0, bonusShown = 0, bonusRaf = 0, tok = 0;
  const flips = new Map();         // id -> animasi FLIP yang sedang jalan (kartu lineup bergeser)
  let press = null;                // tekan awal (belum tentu drag)
  let drag = null;                 // drag aktif
  let landing = 0, noClick = 0, dragRaf = 0, lastTick = 0;
  const DRAG_PX = 6, HOLD_MS = 170;

  const q = (s) => el.querySelector(s);
  const ownerOf = (id) => ownEls.get(id);
  const teamOf = (id) => (member(id) || {}).team || '';
  const teamColor = (t) => { const T = (C().TEAMS || []).find(x => x.id === t); return (T && T.color) || '#ff8fc0'; };
  const nameOf = (id) => (member(id) || {}).name || id;

  function build() {
    if (el) return;
    el = h('div');
    el.id = 'lineup-editor';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'le-title');
    el.innerHTML =
      '<div class="le-backdrop"></div><div class="le-glow"></div>' +
      '<button type="button" class="le-x" aria-label="Close">' + Icon.svg('close') + '</button>' +
      '<div class="le-head">' +
        '<div class="le-song"><span class="le-cover"><img alt=""></span><span class="le-songtxt"><small>LINEUP FOR</small><b></b></span></div>' +
        '<div class="le-title" id="le-title">EDIT YOUR LINEUP</div>' +
        '<div class="le-sub"></div>' +
      '</div>' +
      '<div class="le-stage">' +
        '<div class="le-panel"></div>' +
        '<div class="le-meter">' +
          '<span class="le-count"><b>0</b>/<i>0</i><small>CARDS</small></span>' +
          '<span class="le-mode"></span>' +
          '<span class="le-bonus">TEAM <b>+0</b>%</span>' +
        '</div>' +
        '<div class="le-row" role="list" aria-label="Your lineup"></div>' +
        '<div class="le-note" role="status"></div>' +
      '</div>' +
      '<div class="le-pool">' +
        '<div class="le-droptip">DROP HERE TO REMOVE</div>' +
        '<div class="le-poolbar"><div class="le-tabs" role="tablist"></div><div class="le-hint"></div></div>' +
        '<div class="le-gridwrap"><div class="le-grid" role="listbox" aria-label="Your cards"></div><div class="le-empty"></div></div>' +
      '</div>' +
      '<div class="le-foot">' +
        '<div class="le-tools">' +
          '<button type="button" class="le-tool le-auto">' + Icon.svg('refresh') + '<span>AUTO BEST</span></button>' +
          '<button type="button" class="le-tool le-clear">' + Icon.svg('close') + '<span>CLEAR</span></button>' +
        '</div>' +
        '<div class="le-main">' +
          '<button type="button" class="le-cancel"><span>CANCEL</span></button>' +
          '<button type="button" class="le-save">' + Icon.svg('check') + '<span>SAVE LINEUP</span></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    q('.le-x').addEventListener('click', () => leave(false));
    q('.le-cancel').addEventListener('click', () => leave(false));
    q('.le-save').addEventListener('click', () => leave(true));
    q('.le-auto').addEventListener('click', onAuto);
    q('.le-clear').addEventListener('click', onClear);
    q('.le-tabs').addEventListener('click', (e) => {
      const t = e.target.closest ? e.target.closest('.le-tab') : null;
      if (t && !t.classList.contains('on')) setFilter(t.dataset.f);
    });
    q('.le-grid').addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('.le-own') : null;
      if (b) onOwn(b.dataset.m);
    });
    q('.le-row').addEventListener('click', (e) => {
      const s = e.target.closest ? e.target.closest('.le-slot') : null;
      if (!s || s.classList.contains('guest')) { if (s) hint('GUEST CARD IS FIXED FOR THIS SONG'); return; }
      if (s.dataset.m) onLine(s.dataset.m); else pulsePool();
    });
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.classList.contains('le-backdrop')) leave(false);
    });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 250));
    bindDrag();
  }

  /* ----- isi data ----- */
  function sortPool(list) {
    return list.slice().sort((a, b) => (C().best(b) - C().best(a)) || teamOf(a).localeCompare(teamOf(b)) || nameOf(a).localeCompare(nameOf(b)));
  }
  function ruleText() {
    const g = rule.guests.length;
    let t;
    if (rule.team) t = 'Pick up to <b>' + rule.max + '</b> cards · <b>TEAM ' + esc(rule.team.toUpperCase()) + '</b> only';
    else if (rule.fixedSlots) t = 'This song has <b>' + rule.max + '</b> spot' + (rule.max > 1 ? 's' : '') + ' · pick from <b>all teams</b>';
    else t = 'Pick up to <b>' + rule.max + '</b> cards from <b>all teams</b>';
    if (g) t += ' · <b>GUEST</b> card stays';
    return t;
  }
  function makeLineCard(id) {
    const w = h('div', 'le-card');
    w.dataset.m = id;
    const card = mkCard(id, bestT(id));
    card.style.setProperty('--cw', 'var(--le-cw)');
    card.style.pointerEvents = 'none';
    card.classList.add('flat');
    const bk = card.querySelector('.tc-back'); if (bk) bk.remove();
    w.appendChild(card);
    return w;
  }
  function makeOwn(id) {
    const b = h('button', 'le-own');
    b.type = 'button';
    b.dataset.m = id;
    b.style.setProperty('--tc', teamColor(teamOf(id)));
    b.setAttribute('role', 'option');
    b.setAttribute('aria-label', nameOf(id) + ' ' + ((C().TIERS[C().best(id)] || {}).id || ''));
    const card = mkCard(id, C().best(id));
    card.style.setProperty('--cw', 'var(--le-pw)');
    card.style.pointerEvents = 'none';
    card.classList.add('flat');
    const bk = card.querySelector('.tc-back'); if (bk) bk.remove();
    b.appendChild(card);
    b.insertAdjacentHTML('beforeend', '<span class="le-nm">' + esc(nameOf(id)) + '</span><span class="le-tick">' + Icon.svg('check') + '</span><span class="le-ribbon">IN LINEUP</span>');
    return b;
  }
  function buildPool() {
    q('.le-grid').replaceChildren();
    ownEls.clear();
    sortPool(pool).forEach(id => ownEls.set(id, makeOwn(id)));
    // tab tim: hanya LOVE / DREAM / PASSION (tanpa ALL). Lagu khusus satu tim: hanya chip tim itu.
    const tabs = q('.le-tabs');
    tabs.replaceChildren();
    if (!rule.team) {
      tabs.innerHTML = (C().TEAMS || []).map(T => '<button type="button" class="le-tab' + (T.id.toLowerCase() === filter ? ' on' : '') + '" role="tab" data-f="' + T.id.toLowerCase() + '" style="--tc:' + T.color + '"><i></i><b>' + esc(T.id.toUpperCase()) + '</b><small></small></button>').join('');
    } else {
      tabs.innerHTML = '<span class="le-teamchip" style="--tc:' + teamColor(rule.team.charAt(0).toUpperCase() + rule.team.slice(1)) + '"><i></i>TEAM ' + esc(rule.team.toUpperCase()) + '</span>';
    }
    updateTabs();
    q('.le-hint').textContent = (window.matchMedia && matchMedia('(hover: hover)').matches) ? 'Click or drag to add · drag to reorder · drop here to remove' : 'Tap to add · hold & drag to move or reorder';
    applyFilter(false);
  }
  function updateTabs() {
    el.querySelectorAll('.le-tab').forEach(t => {
      const f = t.dataset.f, own = pool.filter(id => teamOf(id).toLowerCase() === f).length, pk = ids.filter(id => teamOf(id).toLowerCase() === f).length;
      t.querySelector('small').textContent = pk + ' picked · ' + own + ' owned';
    });
  }
  function applyFilter(animate) {
    ownEls.forEach((b, id) => { b.hidden = teamOf(id).toLowerCase() !== filter; });
    const list = Array.from(ownEls.values()).filter(b => !b.hidden), shown = list.length;
    if (el.classList.contains('show')) layoutPool();
    if (animate && !reduced()) {
      const mid = (shown - 1) / 2;
      list.forEach((b, i) => anim(null, b, [{ opacity: 0, transform: 'translateY(22px) scale(.84)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(260, Math.abs(i - mid) * 26), easing: ease.spring, fill: 'backwards' }));
    }
    const em = q('.le-empty');
    if (!pool.length) {
      em.innerHTML = rule.team ? 'You have no <b>' + esc(rule.team.toUpperCase()) + '</b> cards yet.<br>Open a pack in the <b>Shop</b> to get some!' : 'You have no member cards yet.<br>Open a pack in the <b>Shop</b> to get some!';
    } else if (!shown) em.innerHTML = 'You have no <b>' + esc(filter.toUpperCase()) + '</b> cards yet.<br>Open a pack in the <b>Shop</b> to get some!';
    else em.innerHTML = '';
    em.classList.toggle('on', !shown);
    q('.le-gridwrap').scrollTop = 0;
  }
  function setFilter(f) {
    if (drag) return;
    filter = f;
    q('.le-tabs').querySelectorAll('.le-tab').forEach(t => t.classList.toggle('on', t.dataset.f === f));
    snd('tab', 1);
    applyFilter(true);
  }

  /* ----- layout slot lineup ----- */
  function buildRow() {
    const row = q('.le-row');
    row.replaceChildren();
    lineEls.clear();
    guestSlots = rule.guests.map((g, i) => {
      const s = h('button', 'le-slot guest filled');
      s.type = 'button';
      s.dataset.m = g;
      s.setAttribute('role', 'listitem');
      s.setAttribute('aria-label', nameOf(g) + ' (fixed guest card)');
      const w = makeLineCard(g);
      s.appendChild(w);
      s.insertAdjacentHTML('beforeend', '<span class="le-lockchip">' + Icon.svg('lock') + '<b>FIXED</b></span>');
      row.appendChild(s);
      return { el: s, id: g };
    });
    slots = [];
    for (let i = 0; i < rule.max; i++) {
      const s = h('button', 'le-slot');
      s.type = 'button';
      s.setAttribute('role', 'listitem');
      s.innerHTML = '<span class="le-ph"><b>' + (i + 1) + '</b><i>' + Icon.svg('star') + '</i></span>';
      row.appendChild(s);
      slots.push({ el: s, id: null });
    }
  }
  /* Susunan simetris: jumlah kolom per baris dibuat seragam (baris terakhir yang
     tidak penuh otomatis di tengah), ukuran kartu dipilih yang paling besar tapi
     tetap muat seluruhnya di area (tidak terpotong). */
  function fitGrid(w, hgt, n, gap, extraH, maxRows, maxCw, extraW) {
    extraW = extraW || 0;
    let best = { cw: 0, cols: Math.max(1, n), rows: 1 };
    for (let rows = 1; rows <= maxRows; rows++) {
      const cols = Math.ceil(n / rows);
      if (rows > 1 && Math.ceil(n / cols) !== rows) continue; // susunan tidak seimbang, lewati
      const cwW = (w - (cols - 1) * gap) / cols - extraW;
      const cwH = ((hgt - (rows - 1) * gap) / rows - extraH) * .75;
      const cw = Math.min(cwW, cwH, maxCw);
      if (cw > best.cw + .01) best = { cw, cols, rows };
    }
    return best;
  }
  function layout() {
    if (!el) return;
    const n = guestSlots.length + slots.length;
    el.style.setProperty('--le-sg', n > 6 ? '.95' : '.8');
    const row = q('.le-row'), rr = row.getBoundingClientRect();
    const gap = Math.max(6, Math.min(16, window.innerWidth * .011));
    const sw = q('.le-stage').clientWidth - 28; // lebar stage (bukan lebar row, supaya tidak ikut menyusut)
    const b = fitGrid(sw, rr.height - 12, Math.max(1, n), gap, 0, 3, 150);
    const cw = Math.max(30, b.cw);
    el.style.setProperty('--le-cw', cw.toFixed(1) + 'px');
    row.style.setProperty('--le-gap', gap + 'px');
    row.style.setProperty('--le-maxw', (b.cols * cw + (b.cols - 1) * gap + 2).toFixed(1) + 'px');
    layoutPool();
  }
  /* Koleksi: kartu dibagi ke baris-baris yang jumlahnya seimbang (mis. 13 kartu = 7 + 6),
     tiap baris di tengah, seluruh blok di tengah area. Jika terlalu banyak untuk muat,
     kartu memakai ukuran minimum dan area bisa di-scroll (tetap di tengah, tidak terpotong). */
  function layoutPool() {
    if (!el) return;
    const wrap = q('.le-gridwrap'), grid = q('.le-grid');
    const list = Array.from(ownEls.values()).filter(b => !b.hidden), n = list.length;
    grid.replaceChildren();
    if (!n) return;
    const r = wrap.getBoundingClientRect();
    const gap = Math.max(10, Math.min(18, window.innerWidth * .013)), padX = 14, padY = 16, tileX = 16, tileY = 30;
    const w = r.width - 2 * padX, hgt = r.height - 2 * padY;
    const b = fitGrid(w, hgt, n, gap, tileY, 6, 118, tileX);
    let cw = b.cw, rows = b.rows;
    if (cw < 62) {
      cw = 62;
      const cols = Math.max(1, Math.min(n, Math.floor((w + gap) / (cw + tileX + gap))));
      rows = Math.ceil(n / cols);
    }
    el.style.setProperty('--le-pw', cw.toFixed(1) + 'px');
    grid.style.setProperty('--le-gap', gap + 'px');
    const base = Math.floor(n / rows), extra = n % rows;
    let k = 0;
    for (let i = 0; i < rows; i++) {
      const cnt = base + (i < extra ? 1 : 0), row = h('div', 'le-prow');
      for (let j = 0; j < cnt; j++) row.appendChild(list[k++]);
      grid.appendChild(row);
    }
  }
  function onResize() { if (el && state !== 'closed') layout(); }

  /* ----- sinkronisasi tampilan dengan `ids` (tanpa animasi) ----- */
  function syncOwn() {
    ownEls.forEach((b, id) => {
      const on = ids.indexOf(id) >= 0 || holding.has(id);
      if (b.classList.contains('in') !== on) {
        b.classList.toggle('in', on);
        if (on) anim(null, b.querySelector('.le-tick'), [{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'scale(1.25) rotate(8deg)', offset: .6 }, { transform: 'scale(1) rotate(0)' }], { duration: 460, easing: ease.out });
      }
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    updateTabs();
  }
  function syncMeter() {
    const n = ids.length;
    const c = q('.le-count');
    c.querySelector('b').textContent = n;
    c.querySelector('i').textContent = rule.max;
    c.classList.toggle('full', n >= rule.max);
    const m = q('.le-mode');
    m.textContent = autoMode ? 'AUTO · BEST CARDS' : 'YOUR PICKS';
    m.classList.toggle('auto', autoMode);
    q('.le-save').disabled = !ids.length && !autoMode;
    const target = calc(rule.guests.concat(ids), song).total;
    const b = q('.le-bonus b');
    cancelAnimationFrame(bonusRaf);
    const from = bonusShown, t0 = performance.now(), dur = reduced() ? 1 : 520;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), v = from + (target - from) * (1 - Math.pow(1 - p, 3));
      b.textContent = '+' + (Math.round(v * 10) / 10);
      bonusShown = v;
      if (p < 1) bonusRaf = requestAnimationFrame(step); else bonusShown = target;
    };
    bonusRaf = requestAnimationFrame(step);
    q('.le-clear').disabled = !n;
    q('.le-auto').disabled = !pool.length;
  }
  let hintTimer = 0;
  function hint(msg) {
    const n = q('.le-note');
    n.textContent = msg;
    n.classList.add('on');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => n.classList.remove('on'), 2200);
    anim(null, n, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
  }
  function pulsePool() {
    snd('tab', 0);
    anim(null, q('.le-grid'), [{ filter: 'brightness(1)' }, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 520, easing: 'ease-out' });
    hint('PICK A CARD FROM YOUR COLLECTION BELOW');
  }

  /* ==========================================================================
     TERBANG KARTU (FLIP + busur)
     ========================================================================== */
  function flyer(node, from) {
    const f = h('div', 'le-fly');
    f.style.cssText = 'left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width + 'px;height:' + from.height + 'px';
    f.style.setProperty('--le-cw', from.width + 'px');
    f.appendChild(node);
    el.appendChild(f);
    return f;
  }
  function visibleRect(b) {
    if (!b || b.hidden) return null;
    const cardEl = b.querySelector('.tcard') || b;
    const r = cardEl.getBoundingClientRect(), w = q('.le-gridwrap').getBoundingClientRect();
    if (!r.width || r.bottom < w.top + 4 || r.top > w.bottom - 4) return null;
    return r;
  }
  function poolAnchor(id) {
    const r = visibleRect(ownerOf(id));
    if (r) return { rect: r, hit: true };
    const w = q('.le-gridwrap').getBoundingClientRect(), s = Math.min(64, w.width * .1);
    return { rect: { left: w.left + w.width / 2 - s / 2, top: w.top + w.height * .55, width: s, height: s * 4 / 3 }, hit: false };
  }
  /* Terbang mulus di sepanjang kurva Bezier (bukan 3 keyframe): posisi, skala dan rotasi
     disampel 28 titik dengan pewaktuan halus (cepat meluncur, pelan mendarat), jadi
     gerakannya melengkung dan tidak patah. Ada jejak percikan di sepanjang jalur. */
  const warp = (u) => { const sm = u * u * (3 - 2 * u), oc = 1 - Math.pow(1 - u, 3); return sm * .5 + oc * .5; };
  function arc(node, from, to, o) {
    const f = flyer(node, from);
    const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
    const dist = Math.hypot(x1 - x0, y1 - y0), sx = to.width / (from.width || 1);
    const lift = o.lift != null ? o.lift : Math.min(130, Math.max(44, dist * .2));
    const cx = (x0 + x1) / 2 + (o.side || 0), cy = (y0 + y1) / 2 - lift;
    const pop = o.pop != null ? o.pop : .16, rot = o.rot || 0, dur = o.dur || 760, delay = o.delay || 0, N = 28;
    const at = (e) => { const m = 1 - e; return { x: m * m * x0 + 2 * m * e * cx + e * e * x1, y: m * m * y0 + 2 * m * e * cy + e * e * y1 }; };
    const kf = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, e = warp(u), p = at(e), sc = 1 + (sx - 1) * e + pop * Math.sin(Math.PI * e);
      const r = rot * Math.sin(Math.PI * Math.min(1, e * 1.1)) * (1 - e * .4) * (i === N ? 0 : 1) + (o.rot0 || 0) * (1 - e);
      kf.push({ transform: 'translate(' + (p.x - x0).toFixed(2) + 'px,' + (p.y - y0).toFixed(2) + 'px) scale(' + sc.toFixed(4) + ') rotate(' + r.toFixed(2) + 'deg)', opacity: o.fade ? (e < .6 ? 1 : 1 - (e - .6) / .4) : 1, offset: u });
    }
    const a = anim(flyAnims, f, kf, { duration: dur, delay, easing: 'linear', fill: 'both' });
    f.classList.add('trail');
    // jejak percikan di sepanjang jalur
    if (!o.noTrail) for (let k = 1; k <= 6; k++) {
      const t = k / 7, p = at(warp(t));
      later(() => {
        if (state === 'closed' || state === 'out') return;
        const d = h('i', 'le-trail');
        d.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px';
        el.appendChild(d);
        const an = anim(null, d, [{ opacity: .95, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }], { duration: 480, easing: 'ease-out', fill: 'both' });
        if (an) an.onfinish = () => d.remove(); else d.remove();
      }, delay + dur * t);
    }
    const done = () => {
      if (o.done) o.done();
      if (o.hold) {   // kartu terbang tetap 100% buram menutupi kartu koleksi; dilepas setelah 2 frame
        requestAnimationFrame(() => requestAnimationFrame(() => { f.remove(); if (o.after) o.after(); }));
      } else f.remove();
    };
    if (a) a.onfinish = done; else done();
    return f;
  }
  function sparks(r, n) {
    if (reduced()) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, reach = Math.max(34, r.width * .9);
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * Math.PI * 2 + Math.random() * .5, d = reach * (.6 + Math.random() * .7), sz = 4 + Math.random() * 6;
      const sp = h('i', 'le-spark');
      sp.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;width:' + sz + 'px;height:' + sz + 'px';
      el.appendChild(sp);
      const a = anim(null, sp, [
        { transform: 'translate(-50%,-50%) rotate(45deg) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + Math.cos(ang) * d + 'px), calc(-50% + ' + Math.sin(ang) * d + 'px)) rotate(' + (180 + Math.random() * 180) + 'deg) scale(0)', opacity: 0 }
      ], { duration: 460 + Math.random() * 260, easing: 'cubic-bezier(.12,.75,.3,1)', fill: 'both' });
      if (a) a.onfinish = () => sp.remove(); else sp.remove();
    }
  }
  function ring(slotEl) {
    if (reduced()) return;
    slotEl.classList.remove('land'); void slotEl.offsetWidth; slotEl.classList.add('land');
    later(() => slotEl.classList.remove('land'), 700);
  }

  /* ==========================================================================
     UBAH LINEUP (tambah / lepas / auto / clear) - satu pintu
     ========================================================================== */
  function place(next, opts) {
    opts = opts || {};
    const prev = ids.slice();
    const first = new Map();
    prev.forEach(id => { const c = lineEls.get(id); if (c) first.set(id, c.getBoundingClientRect()); });
    cancelFlips();   // posisi awal sudah terukur (termasuk gerak yang sedang jalan); hentikan agar ukuran akhir bersih
    const out = prev.filter(id => next.indexOf(id) < 0);
    const inn = next.filter(id => prev.indexOf(id) < 0);
    ids = next.slice();
    const fast = reduced() || state !== 'pick';

    // keluar: kartu terbang kembali ke koleksi. Kartu di koleksi TETAP "kosong" (menunggu)
    // sampai kartu yang terbang benar-benar mendarat, baru muncul.
    out.forEach((id, k) => {
      const c = lineEls.get(id); if (!c) return;
      lineEls.delete(id);
      const fromD = opts.from && opts.from[id], fr = fromD || first.get(id), anchor = poolAnchor(id);
      const clone = c.cloneNode(true);
      clone.classList.remove('pending'); clone.style.visibility = '';
      c.remove();
      if (fast || !fr || !fr.width) return;
      const own = ownerOf(id), tok = ++holdTok;
      if (anchor.hit && own) holding.set(id, tok);   // kartu koleksi tetap tampil hitam putih + IN LINEUP sampai tertutup kartu yang mendarat
      arc(clone, fr, anchor.rect, {
        dur: fromD ? 520 : 700, delay: fromD ? 0 : k * 50, rot: fromD ? 0 : (k % 2 ? 8 : -8), rot0: fromD ? (opts.fromRot || 0) : 0, noTrail: !!fromD, lift: fromD ? 10 : Math.min(54, Math.abs(anchor.rect.top - fr.top) * .12 + 20), side: fromD ? 0 : (k % 2 ? 24 : -24), fade: !anchor.hit, pop: .06, hold: anchor.hit, after: () => { if (own) own.classList.remove('snap'); },
        done: () => {
          if (holding.get(id) !== tok) return;      // sudah dipilih lagi / editor ditutup
          holding.delete(id);
          if (!own) return;
          // kartu koleksi kembali berwarna SEKETIKA (tanpa transisi) tepat di bawah kartu yang mendarat,
          // jadi tag IN LINEUP / centang / hitam putih tidak pernah terlihat memudar
          own.classList.add('snap');
          syncOwn();
          if (state === 'closed') return;
          snd('tab', 0);
        }
      });
    });
    // tempatkan kartu ke slot masing-masing
    slots.forEach((s, i) => {
      const id = ids[i] || null;
      s.id = id;
      s.el.dataset.m = id || '';
      s.el.classList.toggle('empty', !id);
      s.el.setAttribute('aria-label', id ? nameOf(id) + ', slot ' + (i + 1) + ' (click to remove)' : 'Empty slot ' + (i + 1));
      if (!id) { s.el.classList.remove('filled'); return; }
      let c = lineEls.get(id);
      if (!c) { c = makeLineCard(id); lineEls.set(id, c); c.classList.add('pending'); }
      if (c.parentNode !== s.el) s.el.appendChild(c);
      if (!c.classList.contains('pending')) s.el.classList.add('filled');
    });
    // kartu yang tetap tapi bergeser: FLIP
    ids.forEach(id => {
      if (inn.indexOf(id) >= 0) return;
      const c = lineEls.get(id), fr = first.get(id);
      if (!c || !fr || fast) return;
      const lr = c.getBoundingClientRect(), dx = fr.left - lr.left, dy = fr.top - lr.top;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      const fa = anim(flyAnims, c, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 480, easing: ease.out });
      if (fa) { flips.set(id, fa); fa.onfinish = () => { if (flips.get(id) === fa) flips.delete(id); }; }
    });
    // masuk: kartu terbang melengkung dari koleksi ke slot kosong
    inn.forEach((id, k) => {
      const c = lineEls.get(id); if (!c) return;
      holding.delete(id);
      const own0 = ownerOf(id);
      const slotEl = c.parentNode, land = () => { c.classList.remove('pending'); slotEl.classList.remove('target'); slotEl.classList.add('filled'); };
      if (fast) { land(); return; }
      const to = c.getBoundingClientRect(), anchor = poolAnchor(id), from0 = opts.from && opts.from[id];
      const delay = from0 ? 0 : k * (inn.length > 4 ? 70 : 110);
      landing++;
      c.style.visibility = 'hidden';
      slotEl.classList.add('target');                       // slot tujuan menyala selama kartu menuju ke sana
      const clone = c.cloneNode(true);
      clone.classList.remove('pending'); clone.style.visibility = '';  // salinan HARUS terlihat saat terbang
      arc(clone, from0 || anchor.rect, to, {
        dur: from0 ? 480 : 820, delay, rot: from0 ? 0 : (k % 2 ? -6 : 6), rot0: from0 ? (opts.fromRot || 0) : 0, side: from0 ? 0 : (k % 2 ? -20 : 20), lift: from0 ? 12 : undefined, noTrail: !!from0, pop: from0 ? .06 : .2, done: () => {
          landing = Math.max(0, landing - 1);
          if (state === 'closed') return;
          c.style.visibility = '';
          land(); ring(slotEl); sparks(to, 10);
          anim(flyAnims, c, [{ transform: 'scale(1.16)', filter: 'brightness(1.6)' }, { transform: 'scale(.96)', filter: 'brightness(1.1)', offset: .55 }, { transform: 'none', filter: 'none' }], { duration: 460, easing: ease.out });
          snd('chip', Math.min(11, ids.indexOf(id)));
        }
      });
      // kartu di koleksi "terangkat" saat kartu diambil
      if (!from0 && anchor.hit && own0) anim(flyAnims, own0, [{ transform: 'scale(1)' }, { transform: 'scale(.92) translateY(4px)', offset: .3 }, { transform: 'scale(1)' }], { duration: 460, delay, easing: ease.out });
    });
    syncOwn();
    syncMeter();
  }

  function onOwn(id) {
    if (state !== 'pick' || drag) return;
    if (ids.indexOf(id) >= 0) { onLine(id); return; }
    if (ids.length >= rule.max) {
      snd('no');
      hint(rule.max === 1 ? 'ONLY 1 CARD ALLOWED · REMOVE IT FIRST' : 'LINEUP FULL (' + rule.max + '/' + rule.max + ') · REMOVE A CARD FIRST');
      anim(null, q('.le-row'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      q('.le-count').classList.remove('bad'); void q('.le-count').offsetWidth; q('.le-count').classList.add('bad');
      return;
    }
    autoMode = false;
    place(ids.concat(id));
  }
  function onLine(id) {
    if (drag || state !== 'pick' || ids.indexOf(id) < 0) return;
    snd('close');
    autoMode = false;
    place(ids.filter(x => x !== id));
  }
  function onAuto() {
    if (state !== 'pick' || drag) return;
    snd('rustle');
    const best = bestLineup(song);
    autoMode = true;
    place(best);
  }
  function onClear() {
    if (drag || state !== 'pick' || !ids.length) return;
    snd('close');
    autoMode = false;
    place([]);
  }

  /* ==========================================================================
     ATUR URUTAN KARTU (controller: LT / RT)
     --------------------------------------------------------------------------
     Menggeser kartu lineup satu slot ke kiri (-1) atau ke kanan (+1); kartu di
     sebelahnya otomatis bertukar tempat. Dipakai features/controller lewat
     window.LineupPick. Kartu guest bersifat tetap sehingga tidak bisa digeser.
     ========================================================================== */
  function lineInfo(node) {
    if (!el || state === 'closed' || !node || !node.closest) return null;
    const host = node.closest('.le-slot, .le-own');
    if (!host || !el.contains(host) || host.classList.contains('guest')) return null;
    const id = host.dataset.m;
    const index = id ? ids.indexOf(id) : -1;
    if (index < 0) return null;
    return { id, index, count: ids.length, slot: slots[index] ? slots[index].el : null, own: host.classList.contains('le-own') };
  }
  function moveCard(node, delta) {
    const info = lineInfo(node);
    if (!info || state !== 'pick' || drag || press || landing > 0) return null;
    const to = info.index + delta;
    if (to < 0 || to >= ids.length) {
      snd('no');
      hint(ids.length < 2 ? 'ADD AT LEAST 2 CARDS TO REORDER' : to < 0 ? 'ALREADY IN SLOT 1' : 'ALREADY IN THE LAST SLOT');
      const cur = slots[info.index];
      if (cur) anim(null, cur.el, [{ translate: '0 0' }, { translate: (delta < 0 ? '-6px' : '6px') + ' 0' }, { translate: '0 0' }], { duration: 240, easing: 'ease-out' });
      return null;
    }
    const next = ids.slice();
    next.splice(info.index, 1);
    next.splice(to, 0, info.id);
    autoMode = false;
    ids = next;
    arrange(ids, -1);          // kartu bertukar slot dengan animasi geser halus (FLIP)
    syncMeter();
    const s = slots[to];
    if (s) { ring(s.el); snd('chip', Math.min(11, to)); }
    hint('SLOT ' + (to + 1) + ' · ' + nameOf(info.id).toUpperCase());
    return s ? s.el : null;
  }

  /* ==========================================================================
     MASUK: kartu bar -> panggung editor
     ========================================================================== */
  function openLineupEditor(s) {
    if (state !== 'closed' && state !== 'pick') return false;
    if (state === 'pick') return true;
    if (!s || kit.cpick) return false;
    const r = lineupRule(s);
    if (!r.editable) return false;
    song = s; rule = r;
    pool = lineupPool(s);
    const cur = customLineup(s);
    autoMode = !cur;
    orig = (cur || bestLineup(s)).slice();
    ids = [];
    holding.clear();
    landing = 0; press = null; drag = null; cancelFlips();
    {
      const teams = (C().TEAMS || []).map(T => T.id.toLowerCase());
      const cnt = (t) => pool.filter(id => teamOf(id).toLowerCase() === t).length;
      const firstPick = orig.length ? teamOf(orig[0]).toLowerCase() : '';
      filter = rule.team ? rule.team : (teams.indexOf(firstPick) >= 0 ? firstPick : teams.slice().sort((a, b) => cnt(b) - cnt(a))[0] || 'love');
    }
    bonusShown = 0;
    build();
    q('.le-song b').textContent = s.title || s.id || '';
    const img = q('.le-cover img');
    img.style.display = 'none';
    img.onload = () => { img.style.display = 'block'; };
    img.onerror = () => { img.style.display = 'none'; };
    img.removeAttribute('src');
    if (s.cover) img.src = s.cover;
    q('.le-sub').innerHTML = ruleText();
    buildRow();
    buildPool();
    state = 'in';
    const t = ++tok;
    el.classList.remove('out', 'ready', 'stage-only');
    el.style.visibility = 'hidden';
    el.classList.add('show');
    layout();
    // isi awal tanpa animasi, lalu mainkan animasi masuk
    const keep = autoMode ? bestLineup(s) : orig;
    ids = [];
    place(keep.slice(), {});
    syncOwn(); syncMeter();
    const decodes = [];
    el.querySelectorAll('.le-card img').forEach(im => { if (im.decode) decodes.push(im.decode().catch(() => {})); });
    let started = false;
    const start = () => { if (started) return; started = true; requestAnimationFrame(() => { if (t === tok && state === 'in') runEnter(); }); };
    Promise.all(decodes).then(start, start);
    later(start, 220);
    return true;
  }
  /* Animasi masuk 2 tahap (berurutan, bersambung dengan animasi keluar):
       TAHAP 1  kartu lineup naik dari bar bawah ke panggung (dari tengah ke luar),
                judul + meter muncul, tiap kartu mendarat dengan cincin emas.
       TAHAP 2  setelah semua kartu lineup mendarat, panel koleksi naik dari bawah:
                tab tim, lalu kartu tersedia muncul dari tengah ke luar, terakhir tombol. */
  function runEnter() {
    el.style.visibility = '';
    el.classList.add('stage-only');   // koleksi + tombol tersembunyi sampai tahap 1 selesai
    sqBar.classList.add('le-covered');
    const rm = reduced();
    snd('cards');
    const cells = new Map();
    Array.from(sqGrid.querySelectorAll('.sq-cell')).forEach(c => { if (c.dataset.m) cells.set(c.dataset.m, c); });
    if (rm) {
      el.classList.remove('stage-only');
      anim(enterAnims, el, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      later(finishEnter, 170);
      return;
    }
    const FLY = 860;
    // ukur posisi akhir kartu SEBELUM animasi apa pun dimulai (transform animasi ikut mengubah hasil ukur)
    const allSlots = guestSlots.concat(slots).filter(s => s.id);
    const rects = new Map();
    allSlots.forEach(s => { const w = lineEls.get(s.id) || s.el.querySelector('.le-card'); if (w) rects.set(s.id, w.getBoundingClientRect()); });
    anim(enterAnims, q('.le-backdrop'), [{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'backwards' });
    anim(enterAnims, q('.le-glow'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 1000, delay: 100, easing: ease.out, fill: 'backwards' });
    anim(enterAnims, q('.le-head'), [{ opacity: 0, transform: 'translateY(-20px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 120, easing: ease.out, fill: 'backwards' });
    anim(enterAnims, q('.le-panel'), [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 160, easing: ease.out, fill: 'backwards' });
    anim(enterAnims, q('.le-x'), [{ opacity: 0, transform: 'scale(.4) rotate(-90deg)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 260, easing: ease.out, fill: 'backwards' });
    // slot kosong: pop dari tengah ke luar
    const smid = (slots.length - 1) / 2;
    slots.forEach((s, i) => !s.id && anim(enterAnims, s.el, [{ opacity: 0, transform: 'scale(.6) translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 220 + Math.abs(i - smid) * 34, easing: ease.spring, fill: 'backwards' }));
    // kartu lineup: terbang dari bar, mendarat satu per satu
    const all = guestSlots.concat(slots).filter(s => s.id);
    const mid = (all.length - 1) / 2;
    let end = 420;
    all.forEach((s, i) => {
      const w = lineEls.get(s.id) || s.el.querySelector('.le-card');
      const cell = cells.get(s.id), to = rects.get(s.id);
      if (!w) return;
      const delay = 160 + (Math.abs(i - mid) / Math.max(1, mid)) * 160;
      if (!cell || !to || !to.width) {
        anim(enterAnims, w, [{ opacity: 0, transform: 'translateY(30px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay, easing: ease.out, fill: 'backwards' });
        end = Math.max(end, delay + 480);
        return;
      }
      const fr = cell.getBoundingClientRect();
      const dx = fr.left + fr.width / 2 - (to.left + to.width / 2), dy = fr.top + fr.height / 2 - (to.top + to.height / 2), sc = Math.max(.05, fr.width / to.width);
            anim(enterAnims, w, [
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')' },
        { transform: 'none' }
      ], { duration: FLY, delay, easing: 'cubic-bezier(.25,.85,.25,1)', fill: 'backwards' });
      // pendaratan: cincin emas + kilau kecil
      later(() => {
        if (state !== 'in') return;
        ring(s.el);
        anim(enterAnims, w, [{ filter: 'brightness(1.45)' }, { filter: 'none' }], { duration: 380, easing: 'ease-out' });
      }, delay + FLY - 70);
      end = Math.max(end, delay + FLY);
    });
    later(runPool, end - 40);
  }
  function runPool() {
    if (state !== 'in') return;
    el.classList.remove('stage-only');
    snd('tab', 1);
    const E = ease.out;
    anim(enterAnims, q('.le-poolbar'), [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: E, fill: 'backwards' });
    q('.le-tabs').querySelectorAll('.le-tab, .le-teamchip').forEach((t, i) => anim(enterAnims, t, [{ opacity: 0, transform: 'translateY(14px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120 + i * 70, easing: ease.spring, fill: 'backwards' }));
    anim(enterAnims, q('.le-hint'), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 300, fill: 'backwards' });
    const wrap = q('.le-gridwrap');
    wrap.style.transformOrigin = '50% 0';
    anim(enterAnims, wrap, [{ opacity: 0, transform: 'translateY(46px) scaleY(.9)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 60, easing: E, fill: 'backwards' });
    const vis = Array.from(ownEls.values()).filter(b => !b.hidden), pmid = (vis.length - 1) / 2;
    let pend = 0;
    vis.forEach((b, i) => {
      const d = 280 + Math.min(10, Math.abs(i - pmid)) * 48;
      pend = Math.max(pend, d);
      anim(enterAnims, b, [{ opacity: 0, transform: 'translateY(50px) scale(.8) rotate(' + (i < pmid ? -5 : 5) + 'deg)' }, { opacity: 1, transform: 'none' }], { duration: 580, delay: d, easing: ease.spring, fill: 'backwards' });
    });
    const fd = Math.max(300, pend * .6);
    anim(enterAnims, q('.le-foot'), [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: fd, easing: E, fill: 'backwards' });
    later(finishEnter, Math.max(pend + 580, fd + 520) + 40);
  }
  function finishEnter() {
    if (state !== 'in') return;
    cancelList(enterAnims);
    el.classList.remove('stage-only');
    state = 'pick';
    el.classList.add('ready');
    // fokus awal ke tombol SAVE supaya Enter / tombol controller langsung masuk akal
    try { q('.le-save').focus({ preventScroll: true }); } catch (e) {  }
  }

  /* ==========================================================================
     KELUAR: SAVE / CANCEL -> kartu terbang kembali ke bar
     ========================================================================== */
  function leave(save) {
    if (state !== 'pick' && state !== 'in') return;
    if (drag) instantRestore();
    press = null;
    const wasIn = state === 'in';
    state = 'out'; tok++;
    el.classList.remove('ready', 'stage-only');
    el.classList.add('out');
    clearTimeout(hintTimer);
    cancelList(enterAnims);
    cancelList(flyAnims);
    el.querySelectorAll('.le-fly, .le-spark, .le-trail').forEach(n => n.remove());
    el.querySelectorAll('.le-card.pending').forEach(c => { c.classList.remove('pending'); c.style.visibility = ''; });
    if (save) setCustomLineup(song, autoMode ? null : ids);
    else if (wasIn) { /* tidak ada perubahan */ }
    // bar sudah dirender ulang (tersembunyi) -> ukur posisi sel tujuan
    const cells = new Map();
    Array.from(sqGrid.querySelectorAll('.sq-cell')).forEach(c => { if (c.dataset.m) cells.set(c.dataset.m, c); });
    snd(save ? 'yes' : 'back');
    if (reduced()) {
      anim(exitAnims, el, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      later(() => finish(save), 200);
      return;
    }
    // semua panel / teks memudar cepat bersama-sama (termasuk kotak panel koleksi & panggung),
    // supaya tidak ada kotak yang tertinggal saat kartu masih terbang ke bar
    const down = { '.le-pool': 1, '.le-foot': 1 };
    ['.le-head', '.le-panel', '.le-meter', '.le-pool', '.le-foot', '.le-x', '.le-note'].forEach(sel => anim(exitAnims, q(sel), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: down[sel] ? 'translateY(24px)' : 'translateY(-14px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }));
    const all = guestSlots.concat(slots).filter(s => s.id);
    // slot kosong menghilang
    slots.forEach(s => { if (!s.id) anim(exitAnims, s.el, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.7)' }], { duration: 240, fill: 'forwards' }); });
    let end = 0;
    all.forEach((s, i) => {
      const w = lineEls.get(s.id) || s.el.querySelector('.le-card');
      if (!w) return;
      const cell = cells.get(s.id), fr = w.getBoundingClientRect();
      const lr = s.el.querySelector('.le-lockchip'); if (lr) anim(exitAnims, lr, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      const ph = s.el.querySelector('.le-ph'); if (ph) ph.style.opacity = 0;
      const delay = 80 + i * 34, dur = 640;
      if (!cell || !fr.width) { anim(exitAnims, w, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay, fill: 'forwards' }); end = Math.max(end, delay + 260); return; }
      const to = cell.getBoundingClientRect();
      const dx = to.left + to.width / 2 - (fr.left + fr.width / 2), dy = to.top + to.height / 2 - (fr.top + fr.height / 2), sc = Math.max(.05, to.width / fr.width);
      const lift = Math.min(70, window.innerHeight * .08);
      anim(exitAnims, w, [
        { transform: 'none', offset: 0 },
        { transform: 'translate(' + dx * .35 + 'px,' + (dy * .35 - lift) + 'px) scale(' + (1 + (sc - 1) * .35 + .08) + ') rotate(' + ((i % 2) ? 4 : -4) + 'deg)', offset: .4 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ') rotate(0deg)', offset: 1 }
      ], { duration: dur, delay, easing: ease.inout, fill: 'forwards' });
      end = Math.max(end, delay + dur);
    });
    // latar gelap & cahaya memudar pelan dan selesai tepat saat kartu terakhir mendarat di bar
    const total = Math.max(end, 360);
    anim(exitAnims, q('.le-backdrop'), [{ opacity: 1 }, { opacity: 0 }], { duration: Math.max(300, total - 60), delay: 60, easing: 'linear', fill: 'forwards' });
    anim(exitAnims, q('.le-glow'), [{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
    if (save) stamp();
    later(() => finish(save), Math.max(end, 360) + 60);
  }
  function stamp() {
    const s = h('div', 'le-stamp', Icon.svg('check') + '<span>LINEUP SAVED</span>');
    el.appendChild(s);
    const a = anim(null, s, [
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.4) rotate(-8deg)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1.12) rotate(-3deg)', offset: .35 },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)', offset: .75 },
      { opacity: 0, transform: 'translate(-50%,-60%) scale(1) rotate(-3deg)' }
    ], { duration: 900, easing: ease.out, fill: 'both' });
    if (a) a.onfinish = () => s.remove(); else s.remove();
  }
  function finish(saved) {
    timers.forEach(clearTimeout); timers.length = 0;
    cancelAnimationFrame(bonusRaf);
    [flyAnims, enterAnims, exitAnims].forEach(cancelList);
    if (el) {
      el.classList.remove('show', 'out', 'ready', 'stage-only');
      el.style.visibility = '';
      el.querySelectorAll('.le-fly, .le-spark, .le-trail, .le-stamp').forEach(n => n.remove());
      q('.le-row').replaceChildren(); q('.le-grid').replaceChildren();
    }
    holding.clear();
    cancelAnimationFrame(dragRaf); drag = null; press = null; landing = 0; cancelFlips();
    if (el) { el.classList.remove('dragging'); q('.le-stage').classList.remove('drop-add'); q('.le-pool').classList.remove('drop-remove'); }
    lineEls.clear(); ownEls.clear(); slots = []; guestSlots = [];
    sqBar.classList.remove('le-covered');
    state = 'closed';
    syncEditBtn();
    if (saved && !reduced()) {
      sqBar.classList.remove('le-saved'); void sqBar.offsetWidth; sqBar.classList.add('le-saved');
      setTimeout(() => sqBar.classList.remove('le-saved'), 1100);
    }
    try { btn.focus({ preventScroll: true }); } catch (e) {  }
  }

  /* ==========================================================================
     DRAG & DROP
     --------------------------------------------------------------------------
     - Klik / tap biasa = perilaku lama (kartu terbang otomatis).
     - Tahan + geser (mouse: geser > 6px, sentuh: tahan sebentar) = kartu "diangkat" dan
       mengikuti jari / kursor.
         * kartu koleksi  -> lineup : lepas di slot yang dituju (slot lain bergeser memberi tempat;
                              jika lineup penuh, kartu di slot itu DIGANTI)
         * kartu lineup   -> lineup : urutan berubah langsung saat digeser (kartu lain bergeser halus)
         * kartu lineup   -> koleksi: dilepas dari lineup
       Saat dilepas, kartu meluncur dari posisi jari ke slot tujuan tanpa lompatan.
     ========================================================================== */
  function cancelFlips() { flips.forEach(a => { try { a.cancel(); } catch (e) {  } }); flips.clear(); }
  const cssPx = (name, fb) => { const v = parseFloat(el.style.getPropertyValue(name)); return v > 0 ? v : fb; };
  const slotW = () => cssPx('--le-cw', 64);
  const poolW = () => cssPx('--le-pw', 64);
  function clearTargets() { slots.forEach(s => s.el.classList.remove('target', 'swap')); }
  function zoneAt(x, y) {
    const st = q('.le-stage').getBoundingClientRect(), pl = q('.le-pool').getBoundingClientRect();
    if (x >= pl.left && x <= pl.right && y >= pl.top && y <= pl.bottom) return 'pool';
    if (x >= st.left && x <= st.right && y >= st.top - 30 && y <= st.bottom + 4) return 'stage';
    return 'out';
  }
  function nearestSlot(x, y) {
    let bi = 0, bd = Infinity;
    slots.forEach((s, i) => {
      const r = s.el.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < bd) { bd = d; bi = i; }
    });
    return bi;
  }
  /* Susun ulang kartu lineup ke slot sesuai `arr` (dengan satu celah kosong di `hole`).
     Kartu yang berpindah slot bergeser halus (FLIP), dan jika gerak sebelumnya belum selesai,
     gerak baru melanjutkan dari posisi yang sedang terlihat (tidak melompat). */
  function arrange(arr, hole, swap) {
    hole = hole == null ? -1 : hole;
    const seq = arr.slice();
    if (hole >= 0) seq.splice(Math.min(hole, seq.length), 0, null);
    const first = new Map();
    lineEls.forEach((c, id) => { if (c.isConnected) first.set(id, c.getBoundingClientRect()); });
    cancelFlips();
    slots.forEach((s, i) => {
      const id = seq[i] || null, c = id ? lineEls.get(id) : null;
      s.id = c ? id : null;
      s.el.dataset.m = c ? id : '';
      s.el.classList.toggle('target', i === hole);
      s.el.classList.toggle('swap', swap === i);
      s.el.classList.toggle('empty', !c);
      if (!c) { s.el.classList.remove('filled'); s.el.setAttribute('aria-label', 'Empty slot ' + (i + 1)); return; }
      s.el.setAttribute('aria-label', nameOf(id) + ', slot ' + (i + 1) + ' (click to remove)');
      if (c.parentNode !== s.el) s.el.appendChild(c);
      s.el.classList.toggle('filled', !c.classList.contains('pending'));
    });
    if (reduced()) return;
    first.forEach((fr, id) => {
      const c = lineEls.get(id);
      if (!c || !c.isConnected) return;
      const lr = c.getBoundingClientRect(), dx = fr.left - lr.left, dy = fr.top - lr.top;
      if (Math.abs(dx) + Math.abs(dy) < 1) return;
      const a = anim(null, c, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 400, easing: ease.out });
      if (a) { flips.set(id, a); a.onfinish = () => { if (flips.get(id) === a) flips.delete(id); }; }
    });
  }
  function ghostRect(d) {
    const w = d.w0 * d.gs, hh = d.h0 * d.gs;
    // skala dihitung dari titik pegang supaya kartu tetap "menempel" di bawah jari
    const cx = d.px - (d.gx - d.w0 / 2) * d.gs, cy = d.py - (d.gy - d.h0 / 2) * d.gs;
    return { left: cx - w / 2, top: cy - hh / 2, width: w, height: hh, cx, cy };
  }
  function pressStart(e, kind, id, srcEl) {
    if (state !== 'pick' || drag || press || landing > 0 || !id) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (kind === 'own' && (ids.indexOf(id) >= 0 || holding.has(id))) return;
    if (kind === 'line') { const c = lineEls.get(id); if (!c || c.classList.contains('pending')) return; }
    const p = press = { kind, id, srcEl, pid: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, hold: e.pointerType === 'touch' && kind === 'own', timer: 0 };
    // di layar sentuh, kartu koleksi baru "diangkat" setelah ditahan sebentar (geser cepat = scroll biasa)
    if (p.hold) p.timer = setTimeout(() => { if (press === p) startDrag(p.lx, p.ly); }, HOLD_MS);
  }
  function startDrag(x, y) {
    const p = press;
    if (!p) return;
    clearTimeout(p.timer);
    press = null;
    let r, c0 = null, idx0 = -1;
    if (p.kind === 'own') { r = visibleRect(ownerOf(p.id)); if (!r) return; }
    else { c0 = lineEls.get(p.id); if (!c0) return; r = c0.getBoundingClientRect(); idx0 = ids.indexOf(p.id); }
    const rect = { left: r.left, top: r.top, width: r.width, height: r.height };
    const f = flyer(makeLineCard(p.id), rect);
    f.classList.add('trail');
    drag = {
      kind: p.kind, id: p.id, pid: p.pid, f, rect, w0: rect.width, h0: rect.height, gx: x - rect.left, gy: y - rect.top,
      px: x, py: y, vx: 0, gs: 1, gt: 1.06, rot: 0, zone: '', hole: p.kind === 'line' ? idx0 : -1, swap: -1, idx0, c0, snd: 0,
      base: p.kind === 'line' ? ids.filter(v => v !== p.id) : ids.slice()
    };
    drag.sig = drag.hole + ':-1';
    el.classList.add('dragging');
    if (p.kind === 'line') {
      lineEls.delete(p.id); c0.remove();     // kartu asli diangkat; slotnya menjadi celah
      arrange(drag.base, idx0);
    } else {
      const own = ownerOf(p.id); if (own) own.classList.add('grab');
    }
    try { p.srcEl.setPointerCapture(p.pid); } catch (e) {  }
    snd('tab', 0);
    hover();
    lastTick = performance.now();
    dragRaf = requestAnimationFrame(tick);
  }
  function tick(now) {
    const d = drag;
    if (!d) return;
    const dt = Math.min(48, now - lastTick || 16) / 16.67;
    lastTick = now;
    const k = 1 - Math.pow(1 - .24, dt), kr = 1 - Math.pow(1 - .2, dt);
    d.gs += (d.gt - d.gs) * k;
    d.rot += (Math.max(-9, Math.min(9, d.vx * .5)) - d.rot) * kr;
    d.vx *= Math.pow(.8, dt);
    const g = ghostRect(d);
    d.f.style.translate = (g.cx - (d.rect.left + d.w0 / 2)).toFixed(2) + 'px ' + (g.cy - (d.rect.top + d.h0 / 2)).toFixed(2) + 'px';
    d.f.style.scale = d.gs.toFixed(4);
    d.f.style.rotate = d.rot.toFixed(2) + 'deg';
    dragRaf = requestAnimationFrame(tick);
  }
  function hover() {
    const d = drag;
    if (!d) return;
    const zone = zoneAt(d.px, d.py);
    const size = zone === 'stage' ? slotW() : zone === 'pool' ? poolW() : (d.kind === 'own' ? poolW() : slotW());
    d.gt = size / d.w0 * 1.06;
    if (zone !== d.zone) {
      d.zone = zone;
      q('.le-stage').classList.toggle('drop-add', zone === 'stage' && d.kind === 'own');
      q('.le-pool').classList.toggle('drop-remove', zone === 'pool' && d.kind === 'line');
    }
    let hole = d.hole, swap = -1;
    if (zone === 'stage') {
      const i = nearestSlot(d.px, d.py);
      if (d.kind === 'own') { if (ids.length < rule.max) hole = Math.min(i, ids.length); else { hole = -1; swap = i; } }
      else hole = Math.min(i, d.base.length);
    } else if (zone === 'pool' || d.kind === 'own') hole = -1;
    const sig = hole + ':' + swap;
    if (sig === d.sig) return;
    d.sig = sig; d.hole = hole; d.swap = swap;
    arrange(d.base, hole, swap);
    const now = performance.now();
    if (now - d.snd > 90) { d.snd = now; snd('tab', 1); }
  }
  function endDrag(abort) {
    const d = drag;
    if (!d) return;
    cancelAnimationFrame(dragRaf);
    noClick = performance.now() + 420;
    const rect = ghostRect(d), zone = abort ? 'out' : zoneAt(d.px, d.py);
    drag = null;
    el.classList.remove('dragging');
    q('.le-stage').classList.remove('drop-add');
    q('.le-pool').classList.remove('drop-remove');
    clearTargets();
    d.f.remove();     // kartu terbang pengganti dibuat di frame yang sama, dari posisi + ukuran + kemiringan yang sama
    const own = ownerOf(d.id);
    if (d.kind === 'own') {
      if (zone === 'stage') {
        if (own) own.classList.remove('grab');
        const next = ids.slice();
        if (ids.length < rule.max) next.splice(Math.max(0, Math.min(d.hole < 0 ? nearestSlot(d.px, d.py) : d.hole, ids.length)), 0, d.id);
        else next[d.swap >= 0 ? d.swap : Math.min(nearestSlot(d.px, d.py), next.length - 1)] = d.id;
        autoMode = false;
        place(next, { from: { [d.id]: rect }, fromRot: d.rot });
      } else {
        arrange(ids, -1);
        toPool(d, rect, own);
      }
      return;
    }
    if (zone === 'pool') {      // dilepas ke koleksi = keluar dari lineup
      lineEls.set(d.id, d.c0);
      autoMode = false;
      place(ids.filter(x => x !== d.id), { from: { [d.id]: rect }, fromRot: d.rot });
      return;
    }
    settle(d, rect);
  }
  /* kartu koleksi yang batal dipindah: meluncur kembali ke tempatnya, menutupi kartu yang meredup */
  function toPool(d, rect, own) {
    const anchor = poolAnchor(d.id);
    if (reduced() || !anchor.hit || !own) { if (own) own.classList.remove('grab'); return; }
    arc(makeLineCard(d.id), rect, anchor.rect, {
      dur: 380, lift: 10, side: 0, pop: 0, noTrail: true, rot0: d.rot, hold: true,
      done: () => { own.classList.add('snap'); own.classList.remove('grab'); },
      after: () => own.classList.remove('snap')
    });
  }
  /* kartu lineup dilepas di dalam lineup: meluncur ke celah yang sudah disiapkan */
  function settle(d, rect) {
    let hole = d.hole;
    if (hole < 0 || hole > d.base.length) hole = Math.min(d.idx0, d.base.length);
    arrange(d.base, hole);
    const next = d.base.slice();
    next.splice(hole, 0, d.id);
    if (next.some((x, i) => x !== ids[i])) autoMode = false;
    ids = next;
    const s = slots[hole], c = makeLineCard(d.id);
    s.id = d.id;
    s.el.dataset.m = d.id;
    s.el.classList.remove('empty');
    s.el.setAttribute('aria-label', nameOf(d.id) + ', slot ' + (hole + 1) + ' (click to remove)');
    lineEls.set(d.id, c);
    s.el.appendChild(c);
    syncOwn(); syncMeter();
    if (reduced()) { s.el.classList.remove('target'); s.el.classList.add('filled'); return; }
    c.classList.add('pending');
    s.el.classList.add('target');
    const to = c.getBoundingClientRect(), clone = c.cloneNode(true);
    clone.classList.remove('pending'); clone.style.visibility = '';
    landing++;
    arc(clone, rect, to, {
      dur: 440, lift: 10, side: 0, pop: .06, noTrail: true, rot0: d.rot, hold: true,
      done: () => {
        landing = Math.max(0, landing - 1);
        if (state === 'closed' || lineEls.get(d.id) !== c) return;
        c.classList.remove('pending'); c.style.visibility = '';
        s.el.classList.remove('target'); s.el.classList.add('filled');
        ring(s.el); sparks(to, 6);
        snd('chip', Math.min(11, hole));
      }
    });
  }
  /* dipakai saat editor ditutup di tengah drag: kembalikan semuanya tanpa animasi */
  function instantRestore() {
    const d = drag;
    if (!d) return;
    cancelAnimationFrame(dragRaf);
    drag = null;
    if (d.f) d.f.remove();
    el.classList.remove('dragging');
    q('.le-stage').classList.remove('drop-add');
    q('.le-pool').classList.remove('drop-remove');
    const own = ownerOf(d.id); if (own) own.classList.remove('grab');
    clearTargets();
    if (d.kind === 'line') lineEls.set(d.id, makeLineCard(d.id));
    arrange(ids, -1);
    cancelFlips();
  }
  function bindDrag() {
    q('.le-grid').addEventListener('pointerdown', (e) => {
      const b = e.target.closest ? e.target.closest('.le-own') : null;
      if (b) pressStart(e, 'own', b.dataset.m, b);
    });
    q('.le-row').addEventListener('pointerdown', (e) => {
      const s = e.target.closest ? e.target.closest('.le-slot') : null;
      if (s && s.dataset.m && s.classList.contains('filled') && !s.classList.contains('guest')) pressStart(e, 'line', s.dataset.m, s);
    });
    window.addEventListener('pointermove', (e) => {
      if (press && e.pointerId === press.pid) {
        if (e.pointerType === 'mouse' && !(e.buttons & 1)) { clearTimeout(press.timer); press = null; return; }
        press.lx = e.clientX; press.ly = e.clientY;
        const dist = Math.hypot(e.clientX - press.x, e.clientY - press.y);
        if (press.hold) { if (dist > 10) { clearTimeout(press.timer); press = null; } }
        else if (dist > DRAG_PX) startDrag(e.clientX, e.clientY);
      }
      if (drag && e.pointerId === drag.pid) {
        if (e.pointerType === 'mouse' && !(e.buttons & 1)) { endDrag(false); return; }
        drag.vx = drag.vx * .55 + (e.clientX - drag.px) * .45;
        drag.px = e.clientX; drag.py = e.clientY;
        hover();
      }
    }, { passive: true });
    window.addEventListener('pointerup', (e) => {
      if (press && e.pointerId === press.pid) { clearTimeout(press.timer); press = null; }
      if (drag && e.pointerId === drag.pid) endDrag(false);
    });
    window.addEventListener('pointercancel', (e) => {
      if (press && e.pointerId === press.pid) { clearTimeout(press.timer); press = null; }
      if (drag && e.pointerId === drag.pid) endDrag(true);
    });
    window.addEventListener('blur', () => { if (drag) endDrag(true); });
    // saat drag di layar sentuh, halaman tidak boleh ikut ter-scroll
    window.addEventListener('touchmove', (e) => { if (drag && e.cancelable) e.preventDefault(); }, { passive: false });
    // klik yang menyusul setelah drag tidak boleh dianggap klik biasa
    el.addEventListener('click', (e) => { if (performance.now() < noClick) { e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('contextmenu', (e) => { if (press || drag) e.preventDefault(); });
    el.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* ----- keyboard ----- */
  window.addEventListener('keydown', (e) => {
    if (state === 'closed') return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (drag) { endDrag(true); return; } if (state === 'pick' || state === 'in') leave(false); return; }
    if (drag) { e.preventDefault(); e.stopPropagation(); return; }
    if (state !== 'pick') { if (e.key !== 'Tab') { e.preventDefault(); e.stopPropagation(); } return; }
    const arrows = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (arrows.indexOf(e.key) >= 0) {
      const list = Array.from(el.querySelectorAll('.le-own:not([hidden])'));
      const i = list.indexOf(document.activeElement);
      if (i >= 0 || document.activeElement === document.body || document.activeElement === q('.le-save')) {
        e.preventDefault(); e.stopPropagation();
        if (!list.length) return;
        const cols = Math.max(1, Math.round(q('.le-grid').clientWidth / (list[0].offsetWidth + 10)));
        let to = i < 0 ? 0 : i;
        if (e.key === 'ArrowRight') to = i + 1; else if (e.key === 'ArrowLeft') to = i - 1;
        else if (e.key === 'ArrowDown') to = i + cols; else if (e.key === 'ArrowUp') to = i - cols;
        else if (e.key === 'Home') to = 0; else to = list.length - 1;
        if (i >= 0 || e.key === 'ArrowRight' || e.key === 'ArrowDown') { const t = list[Math.max(0, Math.min(list.length - 1, to))]; if (t) { t.focus({ preventScroll: false }); } }
        return;
      }
    }
    if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopPropagation();
  }, true);

  // API untuk controller (features/controller): cek editor terbuka, ambil info kartu yang difokus, geser urutan
  window.LineupPick = {
    open: () => state !== 'closed',
    state: () => state,
    info: lineInfo,
    move: moveCard,
    // tombol Start / Menu controller: simpan lineup lalu tutup editor (sama dengan menekan SAVE LINEUP)
    save: () => {
      if (state !== 'pick' || drag || press || landing > 0) return false;
      if (q('.le-save').disabled) { snd('no'); hint('PICK AT LEAST 1 CARD TO SAVE'); return false; }
      leave(true);
      return true;
    }
  };
})();