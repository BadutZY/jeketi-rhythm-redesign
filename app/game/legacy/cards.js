(() => {
  'use strict';

  const CFG = {
    previewAll: false,
  };

  const STORE_KEY = 'jeketi.cards';

  const TIERS = [
    { id: 'C',  name: 'Common',        hint: 'Buy packs in shop' },
    { id: 'B',  name: 'Bronze',        hint: 'Combine cards to unlock' },
    { id: 'A',  name: 'Silver',        hint: 'Combine cards to unlock' },
    { id: 'S',  name: 'Radiant Gold',  hint: 'Combine cards to unlock' },
    { id: 'SS', name: 'Dazzling Gold', hint: 'Combine cards to unlock' },
  ];

  // Lokasi foto kartu (relatif terhadap public/)
  const CARD_DIR = 'images/cards';
  const SPECIAL_BACK = `${CARD_DIR}/love_back.webp`;

  const MD = window.MEMBER_DATA || { teams: [] };
  const PHOTO = {};
  const TEAMS = MD.teams.map(T => ({
    id: T.id, color: T.color, back: T.back,
    members: T.members.map(m => { PHOTO[m.name] = m.photo || ''; return m.name; }),
  }));
  const byName = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
  TEAMS.forEach(T => T.members.sort(byName));
  const MEMBERS = TEAMS.flatMap(T => T.members.map(name => {
    const id = name.toLowerCase();
    const mm = MD.teams.find(x => x.id === T.id).members.find(x => x.name === name);
    return { id: (mm && mm.id) || id, name, team: T.id, color: T.color, front: PHOTO[name] || `${CARD_DIR}/${T.id.toLowerCase()}/${(mm && mm.id) || id}.webp`, back: T.back };
  }));

  // ---- Kartu spesial: Trainee & Other (guest). Tidak punya tier, tidak bisa di-upgrade, dan hanya punya sisi depan (tidak bisa di-flip). ----
  //  Foto default:  trainee -> images/cards/trainee/<id>.webp   |   guest -> images/cards/guest/<id>.webp
  const SPECIAL_TIER = TIERS[TIERS.length - 1];
  const mkSpecial = (g, trainee) => ({
    id: g.id, name: g.name, team: 'Special', trainee,
    color: trainee ? '#ff7ab8' : '#ff6ad5',
    front: g.secret ? '' : (g.photo || `${CARD_DIR}/${trainee ? 'trainee' : 'guest'}/${g.id}.webp`),
    back: SPECIAL_BACK, guest: true,
    label: trainee ? 'T' : (g.label || 'R'),
    caption: g.caption || '', secret: !!g.secret,
  });
  const TRAINEES = (MD.trainees || []).map(x => mkSpecial(x, true));
  const OTHERS = (MD.guests || []).map(x => mkSpecial(x, false));
  const SPECIAL_TABS = [
    { key: 'trainee', title: 'Trainee', color: '#ff7ab8', list: TRAINEES },
    { key: 'other', title: 'Other', color: '#ff6ad5', list: OTHERS },
  ].filter(s => s.list.length);
  const kindTxt = (m) => (m.team === 'Special' ? (m.trainee ? 'Trainee' : 'Guest') : 'Team ' + m.team);

  const BURST_COLORS = {
    C: ['#e0a56b', '#f6c897'], B: ['#ff3b3b', '#ffb23d', '#ffffff'], A: ['#b06bff', '#e9d2ff', '#ffffff'],
    S: ['#ffd23f', '#fffbd2', '#ffb300'], SS: ['#ffe680', '#ff9fd0', '#7fe0ff', '#ffffff', '#c9a0ff'],
  };

  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } };
  const persist = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {  } };
  let store = load();

  const keyOf = (m, t) => m.id + ':' + t.id;

  const SEEN_KEY = 'jeketi.cardsSeen';
  let seen = (() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return {}; } })();
  const persistSeen = () => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {  } };
  (() => { let ch = false; Object.keys(store).forEach(k => { if (!seen[k]) { seen[k] = 1; ch = true; } }); if (ch) persistSeen(); })();
  const isSeen = (m, t) => !!seen[keyOf(m, t)];
  const isOshiId = (id) => { try { return !!(window.Shop && Shop.getOshi && Shop.getOshi() === id); } catch (e) { return false; } };
  const HEART = '<span class="tc-heart">' + Icon.svg('heart') + '</span>';
  function syncHeart(c, on) {
    if (!c) return;
    c.querySelectorAll('.tc-heart').forEach(x => x.remove());
    c.classList.toggle('oshi', !!on);
    if (on) c.insertAdjacentHTML('beforeend', HEART);
  }
  function entry(m, t) {
    const e = store[keyOf(m, t)];
    if (e) return e;
    return CFG.previewAll ? { n: 1, fresh: false } : null;
  }
  const ownedCount = (m) => TIERS.filter(t => entry(m, t)).length;
  const hasFresh = (m) => TIERS.some(t => { const e = store[keyOf(m, t)]; return !!(e && e.fresh); });
  const canCombineMember = (m) => TIERS.some((t, i) => canCombine(m.id, i));

  const $ = (id) => document.getElementById(id);
  const screen = $('cards-screen'), tabsEl = $('cards-tabs'), rowEl = $('cards-row');
  const progEl = $('cards-progress'), membersEl = $('cards-members'), toastEl = $('cards-toast'), openBtn = $('my-cards-btn');
  const sheetEl = $('cards-sheet');
  let team = TEAMS[0].id; // tim yang sedang dibuka
  let special = null; // null = tab tim | 'trainee' | 'other'
  const specialOf = () => SPECIAL_TABS.find(s => s.key === special) || null;
  const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  // tier tertinggi yang dimiliki member (indeks TIERS), -1 jika belum punya kartu apa pun
  const topTier = (m) => { for (let i = TIERS.length - 1; i >= 0; i--) if (entry(m, TIERS[i])) return i; return -1; };

  const SPARKS = [[14, 18, 0], [84, 12, .6], [90, 60, 1.1], [10, 72, .3], [52, 90, .9]]
    .map(([x, y, d]) => `<span class="sp" style="left:${x}%;top:${y}%;animation-delay:${d}s">${Icon.svg('sparkle')}</span>`).join('');
  const LOCK ='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3H9z"/></svg>';

  function makeCard(m, t, owned, ghost, lite, noBack) {
    const c = document.createElement('div');
    c.className = `tcard t-${t.id.toLowerCase()}` + (owned ? '' : (ghost ? ' ghost' : ' locked'));
    c.dataset.m = m.id;
    c.dataset.t = t.id;
    c.innerHTML =
      '<i class="tc-glow"></i><div class="tc-tilt"><div class="tc-inner">' +
        `<div class="tc-face tc-front"><div class="tc-art"><img src="${m.front}" alt="${m.name}" draggable="false"${lite ? ' decoding="async"' : ''} onerror="this.outerHTML='<div class=tc-ph style=--pc:${m.color}><b>${m.name}</b><small>${kindTxt(m)}</small></div>'"><i class="tc-foil"></i><i class="tc-sheen"></i><i class="tc-sweep"></i></div>` +
          `<span class="tc-badge" data-t="${t.id}">${t.id}</span>${t.id === 'SS' ? SPARKS : ''}</div>` +
        (lite || noBack ? '' : `<div class="tc-face tc-back"><div class="tc-art"><img src="${m.back}" alt="${kindTxt(m)}" draggable="false"><i class="tc-sheen"></i><i class="tc-sweep"></i><div class="tc-lock">${LOCK}<b>${t.id}</b></div></div></div>`) +
      '</div></div>';
    if ((owned || ghost) && isOshiId(m.id)) syncHeart(c, true);
    return c;
  }

  // Kartu trainee / guest: tampilan sama seperti di lineup (badge T / R / GM, rim pink, secret terkunci).
  // Hanya sisi depan (tanpa punggung kartu), jadi tidak bisa di-flip.
  function makeSpecial(m) {
    const c = makeCard(m, SPECIAL_TIER, true, false, false, true);
    const b = c.querySelector('.tc-badge');
    if (b) { b.textContent = m.label; b.dataset.t = m.label; }
    if (m.trainee) c.classList.add('trainee');
    if (m.secret) {
      c.classList.add('secret');
      c.querySelectorAll('.sp').forEach(x => x.remove());
      c.querySelectorAll('.tc-front img').forEach(x => x.remove());
      const art = c.querySelector('.tc-front .tc-art');
      if (art) art.insertAdjacentHTML('beforeend', `<div class="tc-lock">${LOCK}</div>`);
    }
    return c;
  }

  function enableTilt(root) {
    root.addEventListener('pointermove', (e) => {
      const c = e.target.closest('.tcard');
      if (!c || c.classList.contains('locked') || c.classList.contains('ghost')) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - .5) * 24).toFixed(1));
      c.style.setProperty('--rx', ((.5 - y) * 24).toFixed(1));
      c.style.setProperty('--mx', (x * 100).toFixed(0) + '%');
      c.style.setProperty('--my', (y * 100).toFixed(0) + '%');
      c.style.setProperty('--shine', '1');
      c.classList.add('tilting');
    });
    const reset = (c) => {
      ['--rx', '--ry', '--shine'].forEach(p => c.style.removeProperty(p));
      c.classList.remove('tilting');
    };
    root.addEventListener('pointerout', (e) => {
      const c = e.target.closest('.tcard');
      if (c && !c.contains(e.relatedTarget)) reset(c);
    });
    root.addEventListener('pointerup', (e) => { const c = e.target.closest('.tcard'); if (c) reset(c); });
    root.addEventListener('pointercancel', (e) => { const c = e.target.closest('.tcard'); if (c) reset(c); });
  }

  // ======================================================================
  //  TAB (tim + Trainee / Other)
  //  Tombol dibuat SEKALI lalu hanya di-update (class, angka, bar progres), jadi
  //  perpindahan tab halus: warna / bar progres bergerak dengan transisi CSS,
  //  bukan dibuat ulang dari nol.
  // ======================================================================
  const tabEls = {};
  const tabKeys = () => TEAMS.map(T => 'team:' + T.id).concat(SPECIAL_TABS.map(S => 'sp:' + S.key));
  const curKey = () => (special ? 'sp:' + special : 'team:' + team);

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
    { const sp = specialOf(), tm = TEAMS.find(x => x.id === team); screen.style.setProperty('--team', (sp ? sp.color : (tm && tm.color)) || '#ff66a3'); }
    // chip nama member tidak dipakai lagi: semua member langsung tampil sebagai kartu
    membersEl.innerHTML = '';
    membersEl.style.display = 'none';
  }

  let rowT = 0;
  function selectTab(key) {
    const from = curKey();
    if (key === from) return;
    const keys = tabKeys(), dir = keys.indexOf(key) > keys.indexOf(from) ? 1 : -1;
    if (key.indexOf('sp:') === 0) special = key.slice(3);
    else { special = null; team = key.slice(5); }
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
    (sp ? sp.list : MEMBERS.filter(m => m.team === team)).forEach((m, i) => rowEl.appendChild(sp ? specialSlot(m, i) : memberSlot(m, i)));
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
    openBtn.classList.toggle('has-new', Object.values(store).some(e => e && e.fresh));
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
    closeViewer();
    MS.classList.remove('show'); msMember = null;
    screen.classList.remove('is-open');
    screen.style.display = 'none';
  }

  rowEl.addEventListener('click', (e) => {
    const c = e.target.closest('.tcard');
    if (!c || rowEl.classList.contains('leave')) return;
    if (special) {
      const sm = specialOf().list.find(x => x.id === c.dataset.m);
      if (!sm) return;
      if (sm.secret) {
        snd('locked');
        toast('??? · Secret card');
        c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble');
        return;
      }
      snd('cardTap', TIERS.indexOf(SPECIAL_TIER));
      openViewer(sm, SPECIAL_TIER);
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
    openMemberSheet(m);
  });
  enableTilt(rowEl);
  rowEl.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest('.tcard');
    if (c && !c.contains(e.relatedTarget)) snd('hover');
  });

  const V = document.createElement('div');
  V.id = 'card-viewer';
  V.innerHTML =
    '<button class="cv-close" type="button" aria-label="Close">' + Icon.svg('close') + '</button>' +
    '<div class="cv-stage"><div class="cv-title"></div><div class="cv-cardwrap"></div><div class="cv-info"></div><div class="cv-actions"></div><div class="cv-hint">Tap the card to flip it</div></div>' +
    '<div class="cv-burst"></div>';
  document.body.appendChild(V);
  enableTilt(V);
  const vTitle = V.querySelector('.cv-title'), vWrap = V.querySelector('.cv-cardwrap'),
        vInfo = V.querySelector('.cv-info'), vActs = V.querySelector('.cv-actions'), vBurst = V.querySelector('.cv-burst'), vHint = V.querySelector('.cv-hint');
  let revealTimer = 0;
  const viewerOpen = () => V.classList.contains('show');
  let viewing = null;          // { m, t } kartu yang sedang dibuka di viewer
  let viewFresh = new Set();   // tier yang baru didapat saat viewer dibuka dari album (ditandai di tangga tier)
  let switching = false;

  // ======================================================================
  //  LEMBAR MEMBER: ketuk kartu member di album -> semua tier (C, B, A, S, SS) langsung
  //  terlihat berdampingan beserta jumlah kartunya. Ketuk salah satu kartu untuk membuka
  //  viewer (flip / combine / sell / oshi) tanpa perlu menekan tombol kecil.
  // ======================================================================
  const MS = document.createElement('div');
  MS.id = 'member-sheet';
  MS.innerHTML =
    '<button class="ms-close" type="button" aria-label="Close">' + Icon.svg('close') + '</button>' +
    '<div class="ms-stage"><div class="ms-head"></div><div class="ms-row"></div><div class="ms-hint">Tap a card to view, flip and combine it</div></div>';
  document.body.appendChild(MS);
  enableTilt(MS);
  const msHead = MS.querySelector('.ms-head'), msRow = MS.querySelector('.ms-row');
  let msMember = null, msFresh = new Set();
  const sheetOpen = () => MS.classList.contains('show');

  function renderMemberSheet(deal) {
    const m = msMember;
    if (!m) return;
    const top = topTier(m), isO = isOshiId(m.id);
    msHead.innerHTML = `<b>${m.name}</b><span>Team ${m.team}</span>` + (isO ? `<em class="ms-oshi">${Icon.svg('heart')} OSHI</em>` : '') +
      `<em class="ms-count">${ownedCount(m)}/${TIERS.length}</em>`;
    msRow.classList.remove('deal');
    msRow.innerHTML = '';
    TIERS.forEach((t, i) => {
      const e = entry(m, t), n = e ? e.n : 0;
      const slot = document.createElement('div');
      slot.className = 'ms-slot' + (e ? '' : ' empty');
      slot.style.setProperty('--i', i);
      const c = makeCard(m, t, !!e, !e && isSeen(m, t));
      if (e && msFresh.has(t.id)) c.insertAdjacentHTML('beforeend', '<span class="tc-new">NEW</span>');
      if (canCombine(m.id, i)) c.insertAdjacentHTML('beforeend', '<span class="tc-up">' + Icon.svg('triUp') + ' COMBINE</span>');
      slot.appendChild(c);
      const bn = window.Shop ? Shop.tierBonus(i) : 0;
      const sub = e ? (bn ? '+' + bn + '% score' : '') : (i === 0 ? 'Open packs' : 'Combine ' + combineNeed(i - 1) + '× ' + TIERS[i - 1].id);
      slot.insertAdjacentHTML('beforeend',
        `<div class="ms-cap"><b>${e || isSeen(m, t) ? t.name : 'Locked'}</b>` +
        `<span class="ms-n${e ? '' : ' zero'}">${e ? '×' + n : '×0'}</span>` +
        (sub ? `<small>${sub}</small>` : '') + '</div>');
      msRow.appendChild(slot);
    });
    if (deal) { void msRow.offsetWidth; msRow.classList.add('deal'); }
  }

  function openMemberSheet(m) {
    msMember = m;
    msFresh = new Set();
    let ch = false;
    TIERS.forEach(x => { const e = store[keyOf(m, x)]; if (e && e.fresh) { msFresh.add(x.id); e.fresh = false; ch = true; } });
    if (ch) { persist(); refreshBadge(); renderTabs(); }
    renderMemberSheet(true);
    MS.classList.add('show');
  }
  function closeMemberSheet() {
    if (!sheetOpen()) return;
    MS.classList.remove('show');
    msMember = null; msFresh = new Set();
    if (screenOpen()) { renderTabs(); renderRow(false); }
  }
  MS.addEventListener('click', (e) => {
    if (e.target.closest('.ms-close')) { snd('close'); closeMemberSheet(); return; }
    const c = e.target.closest('.tcard');
    if (c) {
      const t = TIERS.find(x => x.id === c.dataset.t);
      if (!msMember || !t) return;
      if (!entry(msMember, t)) {
        snd('locked');
        toast(`${t.id} · ${t.hint}`);
        c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble');
        return;
      }
      snd('cardTap', tierIndex(t.id));
      openViewer(msMember, t, {});
      return;
    }
    if (e.target === MS || e.target.classList.contains('ms-stage') || e.target.classList.contains('ms-row')) { snd('close'); closeMemberSheet(); }
  });

  // Dibuka dari album: member tampil dengan tier tertinggi; tier lain bisa dipilih lewat tangga tier di viewer.
  function openFromAlbum(m, t) {
    viewFresh = new Set();
    let ch = false;
    TIERS.forEach(x => { const e = store[keyOf(m, x)]; if (e && e.fresh) { viewFresh.add(x.id); e.fresh = false; ch = true; } });
    if (ch) { persist(); refreshBadge(); }
    openViewer(m, t, {});
  }

  // Ganti tier di viewer dengan transisi halus (kartu lama turun & memudar, kartu baru turun dari atas).
  function switchTier(m, t) {
    if (switching) return;
    snd('cardTap', tierIndex(t.id));
    if (reduceMotion() || !vWrap.querySelector('.tcard')) { openViewer(m, t, {}); return; }
    switching = true;
    const out = vWrap.animate([
      { transform: 'translateY(0) scale(1)', opacity: 1 },
      { transform: 'translateY(16px) scale(.9)', opacity: 0 },
    ], { duration: 170, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' });
    out.onfinish = () => {
      openViewer(m, t, {});
      out.cancel();
      switching = false;
      vWrap.animate([
        { transform: 'translateY(-18px) scale(.9)', opacity: 0 },
        { transform: 'translateY(0) scale(1)', opacity: 1 },
      ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
    };
  }
  vInfo.addEventListener('click', (e) => {
    const i = e.target.closest('.cv-ladder i');
    if (!i) return;
    e.stopPropagation();
    if (combining || !viewing || viewing.m.guest) return;
    const t = TIERS.find(x => x.id === i.dataset.t);
    if (!t || t === viewing.t) return;
    if (!countOf(viewing.m.id, tierIndex(t.id))) {
      snd('locked');
      i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake');
      return;
    }
    switchTier(viewing.m, t);
  });

  function burst(t) {
    const r = vWrap.getBoundingClientRect();
    vBurst.style.left = (r.left + r.width / 2) + 'px';
    vBurst.style.top = (r.top + r.height / 2) + 'px';
    vBurst.innerHTML = '';
    const cols = BURST_COLORS[t.id], n = { C: 10, B: 12, A: 16, S: 24, SS: 36 }[t.id];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.setProperty('--a', (Math.PI * 2 * i / n + Math.random() * .4) + 'rad');
      p.style.setProperty('--d', (r.width * (.6 + Math.random() * .7)).toFixed(0) + 'px');
      p.style.setProperty('--c', cols[i % cols.length]);
      vBurst.appendChild(p);
    }
    setTimeout(() => { vBurst.innerHTML = ''; }, 1100);
  }

  function sfx(t) {
    snd('cardTap', TIERS.indexOf(t));
    try {
      if (t.id === 'S' || t.id === 'SS') { if (typeof playStampSound === 'function') playStampSound('S'); }
      if (t.id !== 'C' && t.id !== 'B' && typeof playRecordSound === 'function') playRecordSound();
    } catch (e) {  }
  }

  function openViewer(m, t, opts = {}) {
    clearTimeout(revealTimer);
    vWrap.innerHTML = '';
    const c = m.guest ? makeSpecial(m) : makeCard(m, t, true);
    vWrap.appendChild(c);
    vTitle.textContent = opts.title || (opts.reveal ? (opts.isNew ? 'NEW CARD!' : `DUPLICATE ×${opts.n}`) : '');
    vInfo.innerHTML = m.guest
      ? `<b>${m.name}</b><span>${m.caption || (m.trainee ? 'JKT48' : 'Guest')}</span><em class="chip t-${t.id.toLowerCase()}">${m.label} · ${m.trainee ? 'Trainee' : 'Special'}</em>`
      : `<b>${m.name}</b><span>Team ${m.team}</span><em class="chip t-${t.id.toLowerCase()}">${t.id} · ${t.name}</em><span class="cv-ladder">${TIERS.map((x, k) => '<i data-t="' + x.id + '" class="' + (countOf(m.id, k) ? 'on' : '') + (x.id === t.id ? ' cur' : '') + (viewFresh.has(x.id) && x.id !== t.id ? ' nw' : '') + '">' + x.id + '</i>').join('')}</span>`;
    V.classList.add('show');
    viewing = { m, t };
    // Kartu spesial (trainee / other) tidak punya belakang -> tidak bisa di-flip.
    vHint.style.display = m.guest ? 'none' : '';
    if (!m.guest) c.addEventListener('click', () => { snd('flip'); c.classList.toggle('flipped'); });

    const k = keyOf(m, t);
    if (store[k] && store[k].fresh) { store[k].fresh = false; persist(); refreshBadge(); }

    drawActions(m, t);

    if (opts.reveal) {
      c.classList.add('flipped');
      revealTimer = setTimeout(() => { c.classList.remove('flipped'); burst(t); sfx(t); }, 650);
    } else if (opts.handoff) {
      // dipakai animasi combine: kartu tampil terbalik & tersembunyi, animasi yang memunculkan + flip
      c.classList.add('flipped');
      c.style.opacity = '0';
    }
  }

  function confirmSell(name, sub, onYes) {
    const old = document.getElementById('sell-confirm');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'sell-confirm';
    el.innerHTML = '<div class="sc-box"><div class="sc-text">Do you want to sell <b></b>?</div><div class="sc-sub"></div>' +
      '<div class="sc-row"><button type="button" class="sc-no">NO</button><button type="button" class="sc-yes">YES</button></div></div>';
    el.querySelector('b').textContent = name;
    el.querySelector('.sc-sub').textContent = sub || '';
    const close = () => el.remove();
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.sc-yes')) { close(); onYes(); }
      else if (e.target.closest('.sc-no')) { snd('close'); close(); }
      else if (e.target === el) { snd('close'); close(); }
    });
    document.body.appendChild(el);
  }
  function drawActions(m, t) {
    vActs.innerHTML = '';
    const ti = tierIndex(t.id), n = countOf(m.id, ti);
    if (!n) return;
    const bonus = window.Shop ? Shop.tierBonus(ti) : 0;
    const add = (cls, html, fn, disabled) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cv-btn ' + cls; b.innerHTML = html; b.disabled = !!disabled;
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(b); });
      vActs.appendChild(b);
      return b;
    };
    if (bonus) vActs.insertAdjacentHTML('beforeend', `<span class="cv-bonus">+${bonus}% score</span>`);
    if (ti < TIERS.length - 1) {
      const ok = canCombine(m.id, ti);
      add('gold', ok ? `COMBINE ${combineNeed(ti)} ${Icon.svg('arrow')} ${TIERS[ti + 1].id}` : `COMBINE ${Math.min(n, combineNeed(ti))}/${combineNeed(ti)}`, () => {
        // tombol tidak dihapus di sini (layout viewer tidak boleh bergeser); animasi yang menanganinya
        playCombine(m, ti);
      }, !ok);
    }
    if (window.Shop) {
      const isO = Shop.getOshi() === m.id;
      add(isO ? 'pink on' : 'pink', isO ? Icon.svg('heart') + ' OSHI' : Icon.svg('heartOutline') + ' MAKE OSHI', () => { Shop.setOshi(isO ? null : m.id); snd('deal'); syncHeart(vWrap.querySelector('.tcard'), !isO); drawActions(m, t); refreshAll(); });
    }
    const spare = n - (ti === bestOf(m.id) ? 1 : 0);
    if (spare > 0) {
      const v = SELL_VALUE[ti];
      add('ghost', `SELL SPARE +${v * spare}`, () => {
        snd('hover');
        confirmSell(m.name, `${t.id} card${spare > 1 ? ' x' + spare : ''} · +${v * spare} Points`, () => {
          const got = sellSpare(m.id, ti, spare);
          if (got) { snd('coin'); toast(`Sold for ${got} Points`); }
          openViewer(m, t, {});
          refreshAll();
        });
      });
    }
  }
  function refreshAll() { renderProgress(); if (sheetOpen()) renderMemberSheet(false); if (screenOpen()) { renderTabs(); renderRow(false); } window.dispatchEvent(new CustomEvent('cards:change')); }

  let vClearT = 0;
  function closeViewer() {
    clearTimeout(revealTimer);
    if (!viewerOpen()) return;
    V.classList.remove('show');
    viewing = null; viewFresh = new Set();
    if (sheetOpen()) renderMemberSheet(false);
    const w = vWrap; clearTimeout(vClearT);
    vClearT = setTimeout(() => { if (!viewerOpen()) w.innerHTML = ''; }, 420);
    if (screenOpen()) { renderTabs(); renderRow(false); renderProgress(); }
  }
  V.addEventListener('click', (e) => {
    if (e.target.closest('.cv-close')) closeViewer();
    else if (e.target === V || e.target.classList.contains('cv-stage')) { snd('close'); closeViewer(); }
  });

  function tierFor(grade, fullCombo) {
    let i = Math.max(0, 'CBAS'.indexOf(grade));
    if (fullCombo) i = Math.min(TIERS.length - 1, i + 1);
    return TIERS[i];
  }

  function award(grade, fullCombo) {
    const t = tierFor(grade, fullCombo);
    const m = MEMBERS[Math.floor(Math.random() * MEMBERS.length)];
    return give(m.id, t.id);
  }

  function give(memberId, tierId) {
    const m = MEMBERS.find(x => x.id === memberId), t = TIERS.find(x => x.id === tierId);
    if (!m || !t) return null;
    const k = keyOf(m, t), prev = store[k];
    store[k] = { n: (prev ? prev.n : 0) + 1, fresh: prev ? !!prev.fresh : true };
    persist();
    if (!seen[k]) { seen[k] = 1; persistSeen(); }
    refreshBadge();
    return { m, t, isNew: !prev, n: store[k].n };
  }

  function reveal(drop, force) {
    if (!drop) return;
    const results = $('results');
    if (!force && !(results && results.classList.contains('show'))) return;
    openViewer(drop.m, drop.t, { reveal: true, isNew: drop.isNew, n: drop.n });
  }

  const memberOf = (id) => MEMBERS.find(x => x.id === id);
  const tierIndex = (tid) => TIERS.findIndex(t => t.id === tid);
  const countOf = (id, ti) => { const e = store[id + ':' + TIERS[ti].id]; return e ? e.n : 0; };
  function bestOf(id) { for (let i = TIERS.length - 1; i >= 0; i--) if (countOf(id, i) > 0) return i; return -1; }
  function removeCards(id, ti, n) {
    const k = id + ':' + TIERS[ti].id, e = store[k];
    if (!e || e.n < n) return false;
    e.n -= n;
    if (e.n <= 0) delete store[k];
    persist(); refreshBadge();
    return true;
  }
  const COMBINE_NEED = [2, 3, 4, 5];
  const combineNeed = (ti) => COMBINE_NEED[ti] || 2;
  const SELL_VALUE = [10, 20, 45, 90, 180];
  function canCombine(id, ti) { return ti >= 0 && ti < TIERS.length - 1 && countOf(id, ti) >= combineNeed(ti); }
  function combine(id, ti) {
    if (!canCombine(id, ti)) return null;
    removeCards(id, ti, combineNeed(ti));
    const d = give(id, TIERS[ti + 1].id);
    window.dispatchEvent(new CustomEvent('cards:change'));
    return d;
  }
  function sellSpare(id, ti, qty) {
    const spare = countOf(id, ti) - (ti === bestOf(id) ? 1 : 0);
    qty = Math.min(qty, spare);
    if (qty <= 0 || !removeCards(id, ti, qty)) return 0;
    const pts = SELL_VALUE[ti] * qty;
    if (window.Points) Points.add(pts);
    try { localStorage.setItem('jeketi.sold', String((parseInt(localStorage.getItem('jeketi.sold'), 10) || 0) + qty)); } catch (e) {  }
    window.dispatchEvent(new CustomEvent('cards:change'));
    return pts;
  }
  const ownedIds = () => MEMBERS.filter(m => bestOf(m.id) >= 0).map(m => m.id);
  const canCombineAny = () => MEMBERS.some(m => TIERS.some((t, i) => canCombine(m.id, i)));

  // ======================================================================
  //  COMBINE ANIMATION v2
  //  Satu timeline (requestAnimationFrame) untuk semuanya, tanpa setTimeout
  //  berantai, jadi tidak ada patahan antar fase:
  //   1. DEPLOY  : kartu asli di viewer "terbelah" jadi N kartu dan melebar
  //                ke orbit elips (dari posisi kartu yang sama persis).
  //   2. SPIN    : kartu berputar makin cepat, orbit menyempit, cahaya + spark
  //                tersedot ke pusat.
  //   3. IMPACT  : fusi -> flash, shockwave, partikel, guncangan halus.
  //   4. REVEAL  : kartu hasil (kartu ASLI di viewer, bukan salinan) muncul
  //                tepat di titik fusi, membesar, lalu flip. Tidak ada
  //                pergantian elemen / posisi, jadi tidak ada "loncat".
  //   5. HANDOFF : judul, info dan tombol naik pelan-pelan; overlay lepas.
  // ======================================================================
  let combining = false;

  function playCombine(m, ti) {
    if (combining) return;
    const T = ti + 1, n = combineNeed(ti), cols = BURST_COLORS[TIERS[T].id];
    const PARTY = ['#ffd23f', '#ff7ab3', '#7fe0ff', '#ffffff', '#c9a0ff', '#8dff9c'];

    // posisi kartu sumber (sebelum data berubah)
    const src = vWrap.querySelector('.tcard');
    const sr = src ? src.getBoundingClientRect() : null;

    // data diubah di awal (sebelum frame pertama) supaya tidak ada hitch saat animasi jalan
    const d = combine(m.id, ti);
    if (!d) { openViewer(m, TIERS[ti], {}); return; }
    combining = true;
    clearTimeout(revealTimer);
    const title = d.isNew ? 'NEW TIER!' : 'COMBINED!';

    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const phone = matchMedia('(pointer: coarse)').matches;
    const vw = window.innerWidth, vh = window.innerHeight;
    const W = sr && sr.width > 40 ? sr.width : Math.min(vw * .56, 300);
    const H = sr && sr.height > 40 ? sr.height : W * 4 / 3;
    const S = sr ? { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2 } : { x: vw / 2, y: vh * .45 };
    const C = { x: S.x, y: S.y };
    let F = null;
    const kx = W / 240;

    // ---- geometri orbit ----
    const k = n >= 5 ? .5 : n === 4 ? .56 : n === 3 ? .62 : .7;
    const cw1 = W * k, ch1 = H * k;
    const rx = Math.max(cw1 * .5, Math.min(cw1 * (.55 + .3 * n), vw / 2 - cw1 * .62 - 8));
    const ry = Math.max(ch1 * .14, Math.min(rx * .42, Math.min(S.y, vh - S.y) - ch1 * .62 - 6));
    const THETA = (RM ? .6 : 1.35 + .5 * T) * Math.PI * 2;
    const a0 = []; for (let i = 0; i < n; i++) a0.push(.35 + i * Math.PI * 2 / n);

    // ---- timeline (ms) ----
    const STG = RM ? 0 : 40;
    const D1 = RM ? 280 : 660;
    const G = RM ? 520 : [0, 1000, 1150, 1300, 1500][T];
    const tI = D1 + G;
    const tPrep = Math.min(260, D1 * .5);
    const FLIP = 360, REL = 700, END = RM ? 900 : (T >= 3 ? 2300 : 1900);

    // ---- DOM ----
    const stage = V.querySelector('.cv-stage');
    const ov = document.createElement('div');
    ov.className = 'cmb t' + T;
    ov.style.setProperty('--ca', cols[0]);
    ov.style.setProperty('--cx', S.x + 'px');
    ov.style.setProperty('--cy', S.y + 'px');
    ov.innerHTML = '<div class="cmb-bg"><div class="cmb-tint"></div></div>' +
      (phone ? '' : '<div class="cmb-rays"></div>') + '<div class="cmb-core"></div><div class="cmb-row"></div>' +
      (!phone && T >= 3 ? '<div class="cmb-pillar"></div>' : '') +
      '<canvas class="cmb-fx"></canvas><div class="cmb-flash"></div>';
    document.body.appendChild(ov);
    const q = (s) => ov.querySelector(s);
    const bg = q('.cmb-bg'), tint = q('.cmb-tint'), rays = q('.cmb-rays'), core = q('.cmb-core'),
          row = q('.cmb-row'), pillar = q('.cmb-pillar'), cv = q('.cmb-fx'), fl = q('.cmb-flash');
    core.style.width = (cw1 * 1.8) + 'px';
    if (pillar) pillar.style.width = (W * .9) + 'px';

    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const ctx = cv.getContext('2d');

    const wraps = [], trails = [];
    for (let i = 0; i < n; i++) {
      const w = document.createElement('div');
      w.className = 'cmb-c';
      w.style.setProperty('--cw', W + 'px');
      w.style.width = W + 'px';
      w.style.zIndex = i;
      w.style.transform = `translate3d(${S.x - W / 2}px,${S.y - H / 2}px,0)`;
      const cc = makeCard(m, TIERS[ti], true, false, true);
      cc.classList.add('flat');
      w.appendChild(cc);
      row.appendChild(w); wraps.push(w); trails.push([]);
    }

    // ---- helpers ----
    const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
    const eOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const eOutBack = (x, c) => { const c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const eInOut = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const smooth = (x) => x * x * (3 - 2 * x);
    const lerp = (a, b, x) => a + (b - a) * x;
    const rnd = Math.random;
    const stepList = (list, fn) => { for (let i = list.length - 1; i >= 0; i--) if (fn(list[i]) === false) { list[i] = list[list.length - 1]; list.pop(); } };
    const star = (x, y, r, rot) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? r * .26 : r, a = rot + i * Math.PI / 4;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    };

    // ---- state ----
    const sparks = [], bits = [], conf = [], rings = [], streaks = [], stars = [], motes = [];
    let hero = null, raf = 0, t0 = 0, last = 0, ti0 = 0, rayRot = 0, sparkAcc = 0, moteAcc = 0;
    let didPrep = false, impacted = false, heroStarted = false, flipped = false, bgFaded = false,
        released = false, shakeReset = false, finished = false, coreScale = 1, coreOp = 0;
    const maxSparks = phone ? 70 : 140;
    const TL = phone ? 8 : 12;

    bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 120 : 240, easing: 'ease-out', fill: 'forwards' });
    stage.classList.add('cmb-fade');

    // ---- prep: isi viewer dengan kartu hasil (tersembunyi di bawah overlay) ----
    function prep() {
      didPrep = true;
      openViewer(m, TIERS[T], { handoff: true, title, isNew: d.isNew, n: d.n });
      stage.classList.add('cmb-hold');
      stage.classList.remove('cmb-fade');
      hero = vWrap.querySelector('.tcard');
      const r = hero ? hero.getBoundingClientRect() : null;
      F = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: S.x, y: S.y };
    }

    // ---- impact ----
    function impact(t) {
      impacted = true; ti0 = t;
      row.style.display = 'none';
      sparks.length = 0;
      C.x = F.x; C.y = F.y;
      snd('mergeBoom', T);
      try { if (navigator.vibrate) navigator.vibrate(T >= 3 ? 40 : 20); } catch (e) {  }

      fl.animate([{ opacity: 0 }, { opacity: Math.min(.95, .72 + T * .05), offset: .12 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
      core.animate([
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) scale(${coreScale})`, opacity: Math.max(.9, coreOp) },
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) scale(${2.6 + T * .45})`, opacity: 0 },
      ], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
      if (rays) rays.animate([
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) rotate(${rayRot}deg) scale(1)`, opacity: .85 },
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) rotate(${rayRot + 50}deg) scale(1.3)`, opacity: 0 },
      ], { duration: 800, easing: 'ease-out', fill: 'forwards' });
      if (pillar) {
        const px = C.x - W * .45;
        pillar.animate([
          { transform: `translateX(${px}px) scaleX(.7)`, opacity: .95 },
          { transform: `translateX(${px}px) scaleX(.08)`, opacity: 0 },
        ], { duration: 650, easing: 'ease-out', fill: 'forwards' });
      }
      tint.animate([{ opacity: .9 }, { opacity: .25 }], { duration: 700, easing: 'ease-out', fill: 'forwards' });

      const lite = (phone ? .65 : 1) * (RM ? .4 : 1);
      const pal = T >= 2 ? cols.concat(PARTY) : cols;
      const R1 = W * (1.5 + T * .3);
      const nRing = T >= 3 ? 3 : T === 2 ? 2 : 1;
      for (let i = 0; i < nRing; i++) rings.push({ age: -i * .11, life: .75 + i * .1, r0: W * .1, r1: R1 * (1 - i * .12), col: cols[i % cols.length], lw: 14 - i * 3 });

      const nb = Math.round([0, 26, 40, 58, 84][T] * lite);
      for (let i = 0; i < nb; i++) {
        const ang = i / nb * Math.PI * 2 + rnd() * .5, sp = (160 + rnd() * 520) * kx * (.8 + T * .12);
        bits.push({ x: C.x, y: C.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 40, size: 2 + rnd() * 3.5, life: .7 + rnd() * .7, age: 0, col: pal[i % pal.length] });
      }
      const ns = Math.round((14 + T * 4) * lite);
      for (let i = 0; i < ns; i++) {
        const a = rnd() * Math.PI * 2, L = W * (.55 + rnd() * .4);
        streaks.push({ a, l0: L, l1: L + W * (1.1 + rnd() * 1.3), len: W * (.25 + rnd() * .35), life: .38 + rnd() * .22, age: 0, w: 2 + rnd() * 3.5, col: i % 3 ? '#fff' : cols[i % cols.length] });
      }
      if (T >= 2) {
        const nc = Math.round([0, 0, 18, 28, 44][T] * lite);
        for (let i = 0; i < nc; i++) conf.push({ x: C.x, y: C.y, vx: (rnd() - .5) * 700 * kx, vy: -(200 + rnd() * 560) * kx, rot: rnd() * 6.28, vr: (rnd() - .5) * 14, w: 6 + rnd() * 6, h: 3 + rnd() * 4, life: 1.4 + rnd() * .6, age: 0, col: PARTY[i % PARTY.length], fl: rnd() * 6.28 });
      }
      if (T >= 3) {
        const nst = Math.round((T === 4 ? 16 : 9) * lite);
        for (let i = 0; i < nst; i++) {
          const ang = rnd() * Math.PI * 2, sp = (140 + rnd() * 360) * kx;
          stars.push({ x: C.x, y: C.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: (9 + rnd() * 13) * kx, rot: rnd() * 3, vr: (rnd() - .5) * 4, life: .9 + rnd() * .7, age: 0, col: pal[i % pal.length] });
        }
      }
    }

    function startHero() {
      heroStarted = true;
      if (!hero) return;
      hero.style.opacity = '';
      const s0 = Math.max(.25, k * .36);
      hero.animate([
        { transform: `scale(${s0}) rotate(-10deg)`, opacity: 0 },
        { opacity: 1, offset: .16 },
        { transform: 'scale(1) rotate(0deg)', opacity: 1 },
      ], { duration: RM ? 200 : 900, easing: 'cubic-bezier(.17,1.3,.3,1)' });
    }

    function release() {
      released = true; combining = false;
      ov.style.pointerEvents = 'none';
      stage.classList.remove('cmb-fade', 'cmb-hold');
      stage.classList.add('cmb-pop');
      vTitle.style.animation = 'none'; void vTitle.offsetWidth; vTitle.style.animation = '';
      setTimeout(() => stage.classList.remove('cmb-pop'), 1500);
    }

    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf); clearTimeout(safety);
      combining = false;
      if (!didPrep) openViewer(m, TIERS[T], { title, isNew: d.isNew, n: d.n });
      stage.classList.remove('cmb-fade', 'cmb-hold');
      vWrap.style.transform = '';
      if (hero && hero.style.opacity === '0') hero.style.opacity = '';
      ov.remove();
      refreshAll();
    }
    const safety = setTimeout(finish, tI + END + 4000);

    // ---- frame ----
    function frame(now) {
      if (finished) return;
      if (!t0) { t0 = now; last = now; snd('mergeCharge', tI / 1000, T); }
      const t = now - t0, dt = Math.min(.05, Math.max(0, (now - last) / 1000));
      last = now;
      try { step(t, dt); } catch (err) { console.error(err); finish(); return; }
      if (!finished) raf = requestAnimationFrame(frame);
    }

    function step(t, dt) {
      if (!didPrep && t >= tPrep) prep();
      if (!impacted && t >= tI) { if (!didPrep) prep(); impact(t); }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      if (!impacted) {
        const tau = clamp01((t - D1) / G);
        if (F) {
          const kk = eInOut(clamp01((t - tPrep) / (tI - tPrep)));
          C.x = lerp(S.x, F.x, kk); C.y = lerp(S.y, F.y, kk);
        }

        // kartu
        for (let i = 0; i < n; i++) {
          const du = clamp01((t - i * STG) / (D1 - (n - 1) * STG));
          const e = eOutBack(du, 1.05);
          const a = a0[i] + THETA * tau * tau * tau;
          const sn = Math.sin(a), cs = Math.cos(a);
          const rad = 1 - Math.pow(tau, 2.4);
          const X = C.x + cs * rx * rad * e, Y = C.y + sn * ry * rad * e;
          const depth = 1 + .16 * sn * (1 - tau);
          const collapse = (1 - .6 * tau * tau * tau) * (1 - .12 * smooth(clamp01((tau - .85) / .15)));
          const s = lerp(1, k * depth, e) * collapse;
          let rot = lerp(0, cs * 7, e) * (1 - tau);
          if (tau > .65) rot += 200 * eInOut((tau - .65) / .35) * (i % 2 ? 1 : -1);
          const op = (1 - smooth(clamp01((tau - .86) / .14))) * (1 - .2 * (1 - (sn * .5 + .5)) * e * (1 - tau));
          const w = wraps[i];
          w.style.transform = `translate3d(${(X - W / 2).toFixed(2)}px,${(Y - H / 2).toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
          w.style.opacity = op.toFixed(3);
          w.style.zIndex = Math.round((sn + 1) * 50) + i;

          // jejak cahaya
          if (tau > .02) {
            const tr = trails[i];
            tr.push(X, Y, s);
            if (tr.length > TL * 3) tr.splice(0, 3);
            const cnt = tr.length / 3, gl = smooth(clamp01((tau - .05) / .4));
            ctx.strokeStyle = cols[i % cols.length];
            for (let j = 1; j < cnt; j++) {
              const f = j / cnt;
              ctx.globalAlpha = f * .55 * gl;
              ctx.lineWidth = Math.max(1, cw1 * .15 * tr[j * 3 + 2] / k * f);
              ctx.beginPath(); ctx.moveTo(tr[j * 3 - 3], tr[j * 3 - 2]); ctx.lineTo(tr[j * 3], tr[j * 3 + 1]); ctx.stroke();
            }
          }
        }

        // inti cahaya + sinar
        coreScale = .3 + (1 + T * .12 - .3) * Math.pow(tau, 1.8);
        coreOp = .1 * smooth(clamp01(t / D1)) + .9 * Math.pow(tau, 1.4);
        core.style.transform = `translate(${C.x}px,${C.y}px) translate(-50%,-50%) scale(${coreScale.toFixed(3)})`;
        core.style.opacity = coreOp.toFixed(3);
        tint.style.opacity = Math.pow(tau, 1.6).toFixed(3);
        if (rays) {
          rayRot += dt * (18 + 110 * tau);
          rays.style.transform = `translate(${C.x}px,${C.y}px) translate(-50%,-50%) rotate(${rayRot.toFixed(1)}deg)`;
          rays.style.opacity = (.7 * Math.pow(tau, 1.2)).toFixed(3);
        }

        // spark tersedot ke pusat
        if (t > D1 * .5 && sparks.length < maxSparks) {
          sparkAcc += dt * (12 + 70 * tau) * (.6 + T * .3) * (phone ? .6 : 1);
          while (sparkAcc >= 1) {
            sparkAcc--;
            sparks.push({ a: rnd() * 6.283, r: Math.max(rx, cw1) * (1 + rnd() * .9), life: .45 + rnd() * .4, age: 0, w: 1.2 + rnd() * 2, col: cols[(rnd() * cols.length) | 0], sw: 1.6 + rnd() * 1.8, px: 0, py: 0, init: false });
          }
        }
        stepList(sparks, (s) => {
          s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
          const rr = s.r * Math.pow(1 - u, 1.7), aa = s.a + s.sw * u * u;
          const x = C.x + Math.cos(aa) * rr, y = C.y + Math.sin(aa) * rr * .62;
          if (!s.init) { s.px = x; s.py = y; s.init = true; }
          ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * u) * (.35 + .65 * tau));
          ctx.strokeStyle = s.col; ctx.lineWidth = s.w;
          ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(x, y); ctx.stroke();
          s.px += (x - s.px) * .22; s.py += (y - s.py) * .22;
        });

        // pijar putih di pusat
        if (tau > .45) {
          const g2 = smooth((tau - .45) / .55), rr = cw1 * (.5 + 1.1 * g2);
          const gr = ctx.createRadialGradient(C.x, C.y, 0, C.x, C.y, rr);
          gr.addColorStop(0, '#fff'); gr.addColorStop(.35, cols[0]); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = .9 * g2 * g2; ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(C.x, C.y, rr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        return;
      }

      // ---------- setelah impact ----------
      const since = t - ti0;

      stepList(streaks, (s) => {
        s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
        const inner = lerp(s.l0, s.l1, eOutCubic(u)), outer = inner + s.len * (1 - u);
        ctx.globalAlpha = 1 - u; ctx.strokeStyle = s.col; ctx.lineWidth = s.w * (1 - u * .6);
        ctx.beginPath(); ctx.moveTo(C.x + Math.cos(s.a) * inner, C.y + Math.sin(s.a) * inner); ctx.lineTo(C.x + Math.cos(s.a) * outer, C.y + Math.sin(s.a) * outer); ctx.stroke();
      });
      stepList(rings, (r) => {
        r.age += dt; if (r.age < 0) return;
        const u = r.age / r.life; if (u >= 1) return false;
        ctx.globalAlpha = Math.pow(1 - u, 1.3); ctx.strokeStyle = r.col; ctx.lineWidth = 1.5 + r.lw * (1 - u);
        ctx.beginPath(); ctx.arc(C.x, C.y, lerp(r.r0, r.r1, eOutCubic(u)), 0, Math.PI * 2); ctx.stroke();
      });
      const drag = Math.exp(-2.4 * dt);
      stepList(bits, (b) => {
        b.age += dt; const u = b.age / b.life; if (u >= 1) return false;
        b.vx *= drag; b.vy = b.vy * drag + 380 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const a = Math.pow(1 - u, 1.2), sz = b.size * (1 - u * .5);
        ctx.fillStyle = b.col; ctx.strokeStyle = b.col;
        ctx.globalAlpha = a * .35; ctx.beginPath(); ctx.arc(b.x, b.y, sz * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a; ctx.lineWidth = sz * .9;
        ctx.beginPath(); ctx.moveTo(b.x - b.vx * .025, b.y - b.vy * .025); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.x, b.y, sz, 0, Math.PI * 2); ctx.fill();
      });
      stepList(stars, (s) => {
        s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
        const dr = Math.exp(-2 * dt);
        s.vx *= dr; s.vy = s.vy * dr + 60 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        ctx.globalAlpha = Math.sin(Math.PI * Math.pow(u, .7)); ctx.fillStyle = s.col;
        star(s.x, s.y, s.r * (1 - u * .35), s.rot);
      });

      // sparkle yang melayang di sekitar kartu hasil
      if (T >= 2 && !RM && since > 150 && since < 1500 && F) {
        moteAcc += dt * (10 + T * 6) * (phone ? .6 : 1);
        while (moteAcc >= 1) {
          moteAcc--;
          motes.push({ x: F.x + (rnd() - .5) * W * 1.25, y: F.y + (rnd() - .5) * H * 1.15, vy: -(14 + rnd() * 30), r: (3 + rnd() * 5) * kx, rot: rnd() * 3, life: .8 + rnd() * .7, age: 0, col: PARTY[(rnd() * PARTY.length) | 0] });
        }
      }
      stepList(motes, (s) => {
        s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
        s.y += s.vy * dt; s.rot += dt * 2;
        ctx.globalAlpha = Math.sin(Math.PI * u) * .9; ctx.fillStyle = s.col;
        star(s.x, s.y, s.r, s.rot);
      });

      ctx.globalCompositeOperation = 'source-over';
      stepList(conf, (c) => {
        c.age += dt; const u = c.age / c.life; if (u >= 1) return false;
        c.vx *= Math.exp(-1.4 * dt); c.vy = c.vy * Math.exp(-.7 * dt) + 820 * dt;
        c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.fl += dt * 9;
        const ca = Math.cos(c.rot) * dpr, sa = Math.sin(c.rot) * dpr;
        ctx.setTransform(ca, sa, -sa, ca, c.x * dpr, c.y * dpr);
        ctx.globalAlpha = u > .75 ? (1 - u) / .25 : 1; ctx.fillStyle = c.col;
        ctx.fillRect(-c.w / 2, -c.h / 2 * Math.abs(Math.cos(c.fl)), c.w, c.h * Math.abs(Math.cos(c.fl)));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
      ctx.globalAlpha = 1;

      // guncangan halus
      if (!RM && since < 460) {
        const u = since / 460, amp = (2.5 + T * 2.2) * (1 - u) * (1 - u);
        vWrap.style.transform = `translate(${(Math.sin(since * .13) * amp).toFixed(1)}px,${(Math.cos(since * .17) * amp * .8).toFixed(1)}px)`;
      } else if (!shakeReset) { shakeReset = true; vWrap.style.transform = ''; }

      if (!heroStarted && since >= 30) startHero();
      if (!bgFaded && since >= 80) {
        bgFaded = true;
        bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      }
      if (!flipped && since >= FLIP) { flipped = true; if (hero) hero.classList.remove('flipped'); sfx(TIERS[T]); }
      if (!released && since >= REL) release();
      if (since >= END) finish();
    }

    raf = requestAnimationFrame(frame);
  }

  openBtn.addEventListener('click', showScreen);
  $('cards-back-btn').addEventListener('click', () => {
    hideScreen();
    if (typeof showSongSelect === 'function') showSongSelect();
  });
  document.addEventListener('keydown', (e) => {
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && viewerOpen() && viewing && !viewing.m.guest && !combining) {
      const dirn = e.code === 'ArrowRight' ? 1 : -1;
      let k = tierIndex(viewing.t.id) + dirn;
      while (k >= 0 && k < TIERS.length && !countOf(viewing.m.id, k)) k += dirn;
      if (k >= 0 && k < TIERS.length) { e.preventDefault(); switchTier(viewing.m, TIERS[k]); }
      return;
    }
    if (e.code !== 'Escape') return;
    if (combining) { e.preventDefault(); return; }
    if (viewerOpen()) { e.preventDefault(); closeViewer(); }
    else if (sheetOpen()) { e.preventDefault(); closeMemberSheet(); }
    else if (screenOpen()) { e.preventDefault(); $('cards-back-btn').click(); }
  });

  window.addEventListener('points:change', () => { if (screenOpen()) renderProgress(); });
  refreshBadge();

  window.Cards = {
    showScreen, hideScreen, award, give, reveal, tierFor,
    makeCard, makeSpecial, enableTilt, TIERS, MEMBERS, TEAMS, TRAINEES, OTHERS,
    count: countOf, best: bestOf, remove: removeCards, canCombine, combine, sellSpare, ownedIds, canCombineAny, memberOf, tierIndex, openViewer, COMBINE_NEED, combineNeed, SELL_VALUE,
    refresh() { if (screenOpen()) { renderTabs(); renderRow(false); renderProgress(); } },
    debugDrop(grade = 'S', fullCombo = false) { reveal(award(grade, fullCombo), true); },
    reset() { store = {}; persist(); refreshBadge(); if (screenOpen()) renderAll(true); },
  };
})();