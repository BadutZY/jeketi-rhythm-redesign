/* ==========================================================================
   ALBUM SCREEN (MY CARDS)
   --------------------------------------------------------------------------
   Layar My Cards: tab tim, baris kartu member, progres koleksi, toast,
   buka / tutup layar dan pintasan keyboard.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  const {
    TIERS, TEAMS, MEMBERS, SPECIAL_TIER, SPECIAL_TABS, entry, ownedCount, hasFresh, canCombineMember,
    $, screen, tabsEl, rowEl, progEl, membersEl, toastEl, openBtn, sheetEl, specialOf, reduceMotion,
    topTier, makeCard, makeSpecial, enableTilt, tierIndex, countOf, canCombineAny
  } = kit;
  Object.assign(kit, {
    renderTabs, renderRow, renderProgress, renderAll, refreshBadge, toast, showScreen, hideScreen
  });

  // ======================================================================
  //  TAB (tim + Trainee / Other)
  //  Tombol dibuat SEKALI lalu hanya di-update (class, angka, bar progres), jadi
  //  perpindahan tab halus: warna / bar progres bergerak dengan transisi CSS,
  //  bukan dibuat ulang dari nol.
  // ======================================================================
  const tabEls = {};
  const tabKeys = () => TEAMS.map(T => 'team:' + T.id).concat(SPECIAL_TABS.map(S => 'sp:' + S.key));
  const curKey = () => (kit.special ? 'sp:' + kit.special : 'team:' + kit.team);

  function buildTabs() {
    tabsEl.innerHTML = '';
    const mk = (key, color, label, isSpecial) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cards-tab' + (isSpecial ? ' cards-tab-special' : '');
      b.style.setProperty('--tc', color);
      b.innerHTML = `<span class="ct-name">${label}</span><small class="ct-n"></small><i class="ct-bar"><u></u></i>`;
      b.addEventListener('click', () => selectTab(key));
      tabsEl.appendChild(b);
      tabEls[key] = b;
    };
    TEAMS.forEach(T => mk('team:' + T.id, T.color, 'Team ' + T.id, false));
    SPECIAL_TABS.forEach(S => mk('sp:' + S.key, S.color, S.title, true));
  }

  function renderTabs() {
    if (!tabsEl.children.length) buildTabs();
    const ck = curKey();
    TEAMS.forEach(T => {
      const list = MEMBERS.filter(m => m.team === T.id);
      const n = list.reduce((s, m) => s + ownedCount(m), 0), tot = list.length * TIERS.length;
      const b = tabEls['team:' + T.id];
      if (!b) return;
      b.classList.toggle('on', ck === 'team:' + T.id);
      b.classList.toggle('complete', tot > 0 && n === tot);
      b.classList.toggle('has-new', list.some(hasFresh));
      b.classList.toggle('can-combine', list.some(canCombineMember));
      b.querySelector('.ct-n').textContent = n + '/' + tot;
      b.querySelector('.ct-bar u').style.transform = 'scaleX(' + (tot ? (n / tot).toFixed(3) : '0') + ')';
    });
    SPECIAL_TABS.forEach(S => {
      const b = tabEls['sp:' + S.key];
      if (!b) return;
      b.classList.toggle('on', ck === 'sp:' + S.key);
      b.querySelector('.ct-n').textContent = String(S.list.length);
    });
    { const sp = specialOf(), tm = TEAMS.find(x => x.id === kit.team); screen.style.setProperty('--team', (sp ? sp.color : (tm && tm.color)) || '#ff66a3'); }
    // chip nama member tidak dipakai lagi: semua member langsung tampil sebagai kartu
    membersEl.innerHTML = '';
    membersEl.style.display = 'none';
  }

  let rowT = 0;
  function selectTab(key) {
    const from = curKey();
    if (key === from) return;
    const keys = tabKeys(), dir = keys.indexOf(key) > keys.indexOf(from) ? 1 : -1;
    if (key.indexOf('sp:') === 0) kit.special = key.slice(3);
    else { kit.special = null; kit.team = key.slice(5); }
    renderTabs();
    swapRow(dir);
  }

  // Kartu lama keluar pelan-pelan, lalu kartu baru "dibagikan" dari arah tab yang dipilih.
  function swapRow(dir) {
    clearTimeout(rowT);
    rowEl.style.setProperty('--dir', dir);
    if (!rowEl.children.length || reduceMotion() || !screenOpen()) { renderRow(true, dir); return; }
    rowEl.classList.remove('deal');
    rowEl.classList.add('leave');
    rowT = setTimeout(() => { rowEl.classList.remove('leave'); renderRow(true, dir); }, 200);
  }

  // ======================================================================
  //  GRID ALBUM: semua kartu satu tab terlihat sekaligus (tanpa scroll).
  //  Ukuran kartu (--cw) dan jumlah kolom (--cols) dihitung dari ruang yang tersedia,
  //  jadi 12 / 15 / 18 kartu selalu pas di layar dan tetap rapi (baris terakhir di tengah).
  // ======================================================================
  const FIT = { gx: .22, gy: .15, cap: .5, min: 58, max: 200 };
  function fitGrid() {
    const n = rowEl.children.length;
    if (!n || !screen.offsetHeight) return;
    const sc = getComputedStyle(sheetEl);
    const W = sheetEl.clientWidth - parseFloat(sc.paddingLeft) - parseFloat(sc.paddingRight);
    const H = rowEl.clientHeight;
    if (W < 60 || H < 60) return;
    let best = 0, cols = 1;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c);
      const byW = W / (c + (c - 1) * FIT.gx);
      const byH = (H - r * 6) / (r * (4 / 3 + FIT.cap) + (r - 1) * FIT.gy);
      const cw = Math.min(byW, byH);
      if (cw > best + .01) { best = cw; cols = c; }
    }
    let scroll = false;
    if (best < FIT.min) { // layar sangat kecil: pakai ukuran minimum dan izinkan scroll vertikal
      best = FIT.min; scroll = true;
      cols = Math.max(1, Math.min(n, Math.floor((W + FIT.gx * best) / (best * (1 + FIT.gx)))));
    }
    best = Math.floor(Math.min(best, FIT.max) * 10) / 10 - .1; // dibulatkan ke bawah supaya baris tidak turun karena selisih desimal
    rowEl.style.setProperty('--cw', best.toFixed(1) + 'px');
    rowEl.style.setProperty('--cols', String(cols));
    rowEl.classList.toggle('scroll', scroll);
    rowEl.classList.toggle('tiny', best < 92);
  }
  let fitRaf = 0;
  const schedFit = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => { if (screenOpen()) fitGrid(); }); };
  try { new ResizeObserver(schedFit).observe(sheetEl); } catch (e) { window.addEventListener('resize', schedFit); }

  // Slot member (tab tim): kartu dengan tier TERTINGGI yang dimiliki. Belum punya = terkunci.
  function memberSlot(m, i) {
    const bi = topTier(m), owned = bi >= 0, t = TIERS[owned ? bi : 0], e = owned ? entry(m, t) : null;
    const slot = document.createElement('div');
    slot.className = 'slot mc-slot' + (owned ? '' : ' empty');
    slot.style.setProperty('--i', i);
    const c = makeCard(m, t, owned, false);
    if (!owned) c.classList.add('none');
    if (hasFresh(m)) c.insertAdjacentHTML('beforeend', '<span class="tc-new">NEW</span>');
    if (e && e.n > 1) c.insertAdjacentHTML('beforeend', `<span class="tc-count">×${e.n}</span>`);
    if (canCombineMember(m)) c.insertAdjacentHTML('beforeend', '<span class="tc-up">' + Icon.svg('triUp') + ' COMBINE</span>');
    slot.appendChild(c);
    const pips = TIERS.map(x => `<i class="t-${x.id.toLowerCase()}${entry(m, x) ? ' on' : ''}">${x.id}</i>`).join('');
    slot.insertAdjacentHTML('beforeend', `<div class="cap"><b class="cap-n">${m.name}</b><span class="mc-pips" aria-hidden="true">${pips}</span></div>`);
    return slot;
  }

  // Slot Trainee / Other: kartu + nama saja (tanpa tier / upgrade).
  function specialSlot(m, i) {
    const slot = document.createElement('div');
    slot.className = 'slot mc-slot special';
    slot.style.setProperty('--i', i);
    slot.appendChild(makeSpecial(m));
    slot.insertAdjacentHTML('beforeend', `<div class="cap"><b class="cap-n">${m.secret ? '???' : m.name}</b></div>`);
    return slot;
  }

  function renderRow(deal, dir, first) {
    const sp = specialOf();
    clearTimeout(rowT);
    rowEl.classList.remove('leave', 'deal', 'grid');
    rowEl.classList.add('album');
    rowEl.classList.toggle('special', !!sp);
    if (dir != null) rowEl.style.setProperty('--dir', dir);
    rowEl.style.setProperty('--base', first ? '.34s' : '0s');
    rowEl.scrollTop = 0;
    rowEl.innerHTML = '';
    (sp ? sp.list : MEMBERS.filter(m => m.team === kit.team)).forEach((m, i) => rowEl.appendChild(sp ? specialSlot(m, i) : memberSlot(m, i)));
    fitGrid();
    if (deal) { void rowEl.offsetWidth; rowEl.classList.add('deal'); swapPulse(); }
  }

  function countUp(el, a, b, dur) {
    const t0 = performance.now();
    const tick = (now) => {
      const u = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round(a + (b - a) * (1 - Math.pow(1 - u, 3))));
      if (u < 1 && el.isConnected) requestAnimationFrame(tick);
    };
    el.textContent = String(a);
    requestAnimationFrame(tick);
  }

  function renderProgress(animate) {
    const total = MEMBERS.length * TIERS.length;
    const have = MEMBERS.reduce((s, m) => s + ownedCount(m), 0);
    progEl.innerHTML = `<b>${have}</b><span>/${total}</span><small>collected</small><i class="cp-bar"><u style="width:${Math.round(have / total * 100)}%"></u></i>` + (window.Points ? Points.chipHTML() : '');
    if (animate && have > 0 && !reduceMotion()) countUp(progEl.querySelector('b'), 0, have, 900);
  }

  function renderAll(deal, first) { renderTabs(); renderRow(deal, null, first); renderProgress(!!deal); }

  function refreshBadge() {
    if (!openBtn) return;
    openBtn.classList.toggle('has-new', Object.values(kit.store).some(e => e && e.fresh));
    openBtn.classList.toggle('can-combine', canCombineAny());
  }

  let toastTimer = 0, swapT = 0;
  function swapPulse() {
    screen.classList.add('mc-swap');
    clearTimeout(swapT);
    swapT = setTimeout(() => screen.classList.remove('mc-swap'), 650);
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  const snd = (name, ...a) => { try { window.SFX && SFX[name](...a); } catch (e) {  } };
  const screenOpen = () => screen.style.display !== 'none';

  function showScreen() {
    if (typeof stopPreview === 'function') stopPreview();
    $('menu-screen').style.display = 'none';
    screen.style.display = '';
    screen.classList.remove('is-open', 'cs-enter'); void screen.offsetWidth;
    screen.classList.add('is-open', 'cs-enter');
    clearTimeout(enterT); enterT = setTimeout(() => screen.classList.remove('cs-enter'), 1600);
    buildLegend();
    renderAll(true, true);
  }
  let enterT = 0;
  function buildLegend() {
    if (document.getElementById('cards-legend')) return;
    const el = document.createElement('div');
    el.id = 'cards-legend';
    el.innerHTML = '<div class="cl-item"><b>TAP</b><span>a card to view it</span></div><div class="cl-item"><b>COMBINE</b><span>same cards to rank up</span></div><div class="cl-ladder">' + TIERS.map((t, i) => '<i class="t-' + t.id.toLowerCase() + '">' + t.id + '</i>').join('<u></u>') + '</div><div class="cl-item"><b>OSHI</b><span>gives your score a bonus</span></div>';
    screen.appendChild(el);
  }

  function hideScreen() {
    kit.closeViewer();
    kit.MS.classList.remove('show'); kit.msMember = null;
    screen.classList.remove('is-open');
    screen.style.display = 'none';
  }

  rowEl.addEventListener('click', (e) => {
    const c = e.target.closest('.tcard');
    if (!c || rowEl.classList.contains('leave')) return;
    if (kit.special) {
      const sm = specialOf().list.find(x => x.id === c.dataset.m);
      if (!sm) return;
      if (sm.secret) {
        snd('locked');
        toast('??? · Secret card');
        c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble');
        return;
      }
      snd('cardTap', TIERS.indexOf(SPECIAL_TIER));
      kit.openViewer(sm, SPECIAL_TIER);
      return;
    }
    const m = MEMBERS.find(x => x.id === c.dataset.m);
    if (!m) return;
    const bi = topTier(m);
    if (bi < 0) {
      snd('locked');
      toast(`${m.name} · locked · ${TIERS[0].hint.toLowerCase()}`);
      c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble');
      return;
    }
    snd('cardTap', bi);
    kit.openMemberSheet(m);
  });
  enableTilt(rowEl);
  rowEl.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest('.tcard');
    if (c && !c.contains(e.relatedTarget)) snd('hover');
  });

  openBtn.addEventListener('click', showScreen);
  $('cards-back-btn').addEventListener('click', () => {
    hideScreen();
    if (typeof showSongSelect === 'function') showSongSelect();
  });
  document.addEventListener('keydown', (e) => {
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && kit.viewerOpen() && kit.viewing && !kit.viewing.m.guest && !kit.combining) {
      const dirn = e.code === 'ArrowRight' ? 1 : -1;
      let k = tierIndex(kit.viewing.t.id) + dirn;
      while (k >= 0 && k < TIERS.length && !countOf(kit.viewing.m.id, k)) k += dirn;
      if (k >= 0 && k < TIERS.length) { e.preventDefault(); kit.switchTier(kit.viewing.m, TIERS[k]); }
      return;
    }
    if (e.code !== 'Escape') return;
    if (kit.combining) { e.preventDefault(); return; }
    if (kit.viewerOpen()) { e.preventDefault(); kit.closeViewer(); }
    else if (kit.sheetOpen()) { e.preventDefault(); kit.closeMemberSheet(); }
    else if (screenOpen()) { e.preventDefault(); $('cards-back-btn').click(); }
  });

  window.addEventListener('points:change', () => { if (screenOpen()) renderProgress(); });
  refreshBadge();

  Object.assign(kit, { snd, screenOpen });
})();
