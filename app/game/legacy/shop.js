(() => {
  'use strict';

  const KEY = 'jeketi.shop';
  const COOLDOWN_MS = 24 * 3600 * 1000;
  const TIER_BONUS = [1, 2, 5, 9, 14];
  const CENTER_BONUS = [2, 4, 8, 14, 20];
  const OSHI_MULT = 1.5;
  const SONG_MATCH = 1;
  const TEAM_BONUS = { 3: 3, 4: 5, 5: 8 };
  const MAX_LINEUP = 12;
  const SONG_TEAM = { 'ayo senyumlah': null, 'wakaka people': 'dream', '12 seconds': 'love', 'dekat namun jauh': 'passion' };
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function songTeam(song) {
    if (!song) return null;
    if (song.team) return String(song.team).toLowerCase();
    for (const k of [song.title, song.id]) {
      const n = norm(k);
      if (n && Object.prototype.hasOwnProperty.call(SONG_TEAM, n)) return SONG_TEAM[n];
    }
    return null;
  }
  function songOnly(song) {
    if (!song || !Array.isArray(song.only) || !song.only.length) return null;
    const set = new Set();
    song.only.forEach(x => {
      const q = String(x).toLowerCase().trim();
      const m = everyone().find(mm => mm.id === q || mm.name.toLowerCase() === q);
      if (m) set.add(m.id);
    });
    return set.size ? set : null;
  }
  function slotCount(song) {
    const cap = Math.max(MAX_LINEUP, songGuests(song).length);
    const fixed = song && Math.floor(Number(song.slots));
    if (fixed > 0) return Math.min(cap, fixed);
    const only = songOnly(song);
    if (!only) return MAX_LINEUP;
    const ids = new Set(only);
    songGuests(song).forEach(g => ids.add(g));
    return Math.max(1, Math.min(cap, ids.size));
  }
  const PITY_A = 15;
  const SHOP_ORDER = ['daily', 'standard', 'premium', 'oshi'];
  const SALE = 0.52;
  const basePrice = (kind) => Packs.PACKS[kind].price;
  const priceOf = (kind) => { const p = basePrice(kind); return p > 0 ? Math.max(1, Math.round(p * SALE)) : 0; };
  const onSale = (kind) => SALE < 1 && basePrice(kind) > 0;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const snd = (name, ...a) => { try { window.SFX && SFX[name](...a); } catch (e) {  } };
  const fmt = (n) => Math.round(n).toLocaleString();

  let S = load();
  function load() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { o = {}; }
    return {
      firstDone: o.firstDone && typeof o.firstDone === 'object' ? o.firstDone : {},
      cd: o.cd && typeof o.cd === 'object' ? o.cd : {},
      pity: Math.max(0, parseInt(o.pity, 10) || 0),
      oshi: typeof o.oshi === 'string' ? o.oshi : null,
    };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {  } }

  const C = () => window.Cards;
  const GUEST_TIER = 4;
  const GUEST_LABEL = 'R';
  const GUESTS = {};
  const MDATA = window.MEMBER_DATA || { guests: [], trainees: [] };
  (MDATA.guests || []).forEach(g => {
    const o = { id: g.id, name: g.name, team: 'Special', color: '#ff6ad5',
      front: g.secret ? '' : (g.photo || 'images/cards/guest/' + g.id + '.webp'),
      back: 'images/cards/love_back.webp', guest: true };
    if (g.caption) o.caption = g.caption;
    if (g.label) o.label = g.label;
    if (g.secret) o.secret = true;
    GUESTS[g.id] = o;
  });
  (MDATA.trainees || []).forEach(t => {
    const id = t.id;
    GUESTS[id] = { id, name: t.name, label: 'T', team: 'Special', color: '#ff7ab8', front: t.photo || 'images/cards/trainee/' + id + '.webp', back: 'images/cards/love_back.webp', guest: true, trainee: true, tier: 4, bonus: TIER_BONUS[4], center: CENTER_BONUS[4] };
  });
  const GUEST_BONUS = 25;
  const SECRET_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3H9z"/></svg>';
  GUESTS.melody.bonus = 48;
  const guestBonus = (id) => (GUESTS[id] ? (GUESTS[id].bonus != null ? GUESTS[id].bonus : GUEST_BONUS) : 0);
  const guestCenter = (id) => (GUESTS[id] && GUESTS[id].center != null ? GUESTS[id].center : guestBonus(id));
  const guestLabel = (id) => (GUESTS[id] ? (GUESTS[id].label || GUEST_LABEL) : '');
  const member = (id) => GUESTS[id] || C().memberOf(id);
  const everyone = () => C().MEMBERS.concat(Object.keys(GUESTS).map(k => GUESTS[k]));
  const bestT = (id) => (GUESTS[id] ? (GUESTS[id].tier != null ? GUESTS[id].tier : GUEST_TIER) : C().best(id));
  function mkCard(id, ti) {
    const m = member(id), el = C().makeCard(m, C().TIERS[ti], true);
    if (m.guest) { const b = el.querySelector('.tc-badge'); if (b) { const lb = m.label || GUEST_LABEL; b.textContent = lb; b.dataset.t = lb; } }
    if (m.trainee) el.classList.add('trainee');
    if (m.secret) {
      el.classList.add('secret');
      el.querySelectorAll('.sp').forEach(x => x.remove());
      el.querySelectorAll('.tc-front img').forEach(x => x.remove());
      const art = el.querySelector('.tc-front .tc-art');
      if (art) art.insertAdjacentHTML('beforeend', '<div class="tc-lock">' + SECRET_LOCK + '</div>');
    }
    return el;
  }
  function songGuests(song) {
    if (!song) return [];
    const raw = [].concat(Array.isArray(song.only) ? song.only : [], song.guest || []);
    const out = [];
    raw.forEach(x => { const q = String(x).toLowerCase().trim(); if (GUESTS[q] && out.indexOf(q) < 0) out.push(q); });
    return out;
  }

  const getOshi = () => (S.oshi && member(S.oshi) ? S.oshi : null);
  function setOshi(id) { S.oshi = id && member(id) ? id : null; save(); changed(); }

  const timeOk = () => !!(window.TT && TT.ok());
  const now = () => (timeOk() ? TT.now() : Date.now());
  function cooldownLeft(kind) {
    const t = S.cd[kind] || 0;
    return Math.max(0, Math.min(t - now(), COOLDOWN_MS));
  }
  function packStatus(kind) {
    const P = Packs.PACKS[kind];
    const left = kind === 'daily' ? cooldownLeft(kind) : 0;
    const first = !S.firstDone[kind];
    const price = priceOf(kind);
    const free = price === 0 || (first && kind === 'daily');
    const st = { kind, price, free, first, left, ok: false, reason: '' };
    if (kind === 'daily' && !timeOk()) { st.wait = true; st.reason = 'Connecting to server'; return st; }
    if (P.oshi && !getOshi()) { st.needsOshi = true; st.reason = 'Pick an oshi first'; return st; }
    if (left > 0) { st.reason = 'locked'; return st; }
    if (!free && Points.get() < price) { st.reason = 'Not enough Points'; return st; }
    st.ok = true;
    return st;
  }
  function pityA() { return S.pity >= PITY_A - 1; }
  function noteResult(hasA) { S.pity = hasA ? 0 : S.pity + 1; save(); }
  const tierBonus = (ti) => TIER_BONUS[ti] || 0;

  function openPack(kind) {
    const st = packStatus(kind);
    if (!st.ok) return false;
    const P = Packs.PACKS[kind];
    if (!st.free && !Points.spend(st.price)) return false;
    const before = { fd: S.firstDone[kind], cd: S.cd[kind], pity: S.pity };
    S.firstDone[kind] = 1;
    if (kind === 'daily') S.cd[kind] = now() + COOLDOWN_MS;
    save();
    const drops = Packs.open(kind);
    if (!drops) {
      if (!st.free) Points.add(st.price);
      if (before.fd) S.firstDone[kind] = before.fd; else delete S.firstDone[kind];
      if (before.cd) S.cd[kind] = before.cd; else delete S.cd[kind];
      S.pity = before.pity;
      save();
      return false;
    }
    return true;
  }
  const anyReady = () => SHOP_ORDER.some(k => { const s = packStatus(k); return s.ok && s.free; });

  function songSet(song) {
    const set = new Set();
    if (song && Array.isArray(song.members)) {
      song.members.forEach(x => {
        const q = String(x).toLowerCase();
        const m = everyone().find(mm => mm.id === q || mm.name.toLowerCase() === q);
        if (m) set.add(m.id);
      });
    }
    return set;
  }
  function calc(ids, song, centerId) {
    const oshi = getOshi(), set = songSet(song);
    const slots = Math.max(1, slotCount(song)), f = MAX_LINEUP / slots;
    let cards = 0, oshiExtra = 0, match = 0;
    const teams = {};
    ids.forEach(id => {
      const t = bestT(id);
      if (t < 0) return;
      const base = GUESTS[id] ? guestBonus(id) : TIER_BONUS[t];
      cards += base;
      if (id === oshi) oshiExtra += base * (OSHI_MULT - 1);
      if (set.has(id)) match += SONG_MATCH;
      const mm = member(id);
      if (!mm.guest) teams[mm.team] = (teams[mm.team] || 0) + 1;
    });
    let teamId = null, teamN = 0;
    Object.keys(teams).forEach(k => { if (teams[k] > teamN) { teamN = teams[k]; teamId = k; } });
    const teamEq = (slots < MAX_LINEUP && teamN >= 2) ? teamN * f : (slots < MAX_LINEUP ? 0 : teamN);
    const teamPct = teamEq >= 5 ? TEAM_BONUS[5] : (TEAM_BONUS[Math.floor(teamEq)] || 0);
    const r = (v) => Math.round(v * 10) / 10;
    const ctr = (centerId && ids.indexOf(centerId) >= 0 && bestT(centerId) >= 0) ? (GUESTS[centerId] ? guestCenter(centerId) : (CENTER_BONUS[bestT(centerId)] || 0)) : 0;
    cards *= f; oshiExtra *= f; match *= f;
    const total = cards + oshiExtra + match + teamPct + ctr;
    return { cards: r(cards), oshiExtra: r(oshiExtra), match: r(match), team: { id: teamId, n: teamN, pct: teamPct }, center: r(ctr), total: r(total) };
  }
  let rollKeys = new Map();
  const rollKey = (id) => { let k = rollKeys.get(id); if (k === undefined) { k = Math.random(); rollKeys.set(id, k); } return k; };
  function rerollSquad() { rollKeys = new Map(); }
  function autoLineup(song) {
    const oshi = getOshi(), team = songTeam(song), only = songOnly(song);
    const guests = songGuests(song);
    const owned = Array.from(new Set(C().ownedIds()))
      .filter(id => C().memberOf(id) && C().best(id) >= 0 && (!team || member(id).team.toLowerCase() === team) && (!only || only.has(id)))
      .sort((a, b) => (C().best(b) - C().best(a)) || ((b === oshi) - (a === oshi)) || (rollKey(a) - rollKey(b)))
      .slice(0, slotCount(song) - guests.length);
    return guests.concat(owned);
  }

  let centerPick = null;
  let cpick = null;
  const songKey = (s) => (s && (s.id || s.title)) || '';
  const centerOf = (song, ids) => (centerPick && centerPick.song === songKey(song) && ids.indexOf(centerPick.id) >= 0 ? centerPick.id : null);
  let run = { mult: 1, bonus: 0, cards: [] };
  function beginRun(song) {
    const ids = song ? autoLineup(song) : [];
    const center = centerOf(song, ids);
    const b = calc(ids, song, center);
    const oshi = getOshi();
    run = { mult: 1 + b.total / 100, bonus: b.total, center, breakdown: b, cards: ids.map(id => ({ id, tier: bestT(id), oshi: id === oshi, center: id === center })) };
    showHud(run);
    return run;
  }
  const getRun = () => run;

  const listeners = [];
  function changed() { listeners.forEach(f => { try { f(); } catch (e) {  } }); refreshBadges(); try { sqCache.clear(); sqSig = ''; renderSquad(); warmSquad(); } catch (e) {  } }
  window.addEventListener('cards:change', changed);

  const root = h('div', 'shop-root');
  document.body.appendChild(root);
  let openName = null;

  function mkScreen(name, title) {
    const el = h('div', 'sh-screen sh-' + name);
    el.id = name + '-screen';
    const titleHTML = name === 'shop'
      ? '<div class="sh-title has-img"><img class="sh-title-img" src="images/shop.gif" alt="' + title + '" onerror="this.replaceWith(document.createTextNode(this.alt))"></div>'
      : '<div class="sh-title">' + title + '</div>';
    el.innerHTML = '<div class="sh-head"><button class="sh-back gif-btn" type="button" aria-label="Back"><span class="back-pill">BACK</span></button>' + titleHTML + '<div class="sh-pts"></div></div><div class="sh-body"></div>';
    if (name === 'shop') el.querySelector('.sh-head').insertAdjacentHTML('afterend', '<div class="sh-awning" aria-hidden="true"><div class="sh-awn-top"></div><div class="sh-awn-fringe"></div><div class="sh-sign"><i></i><span>OPEN</span></div><div class="sh-sale">SPECIAL PACKS · FRESH TODAY</div></div>');
    root.appendChild(el);
    el.querySelector('.sh-back').addEventListener('click', () => { hide(); if (typeof showSongSelect === 'function') showSongSelect(); });
    return { el, body: el.querySelector('.sh-body'), pts: el.querySelector('.sh-pts') };
  }
  function refreshPts(scr) { scr.pts.innerHTML = window.Points ? Points.chipHTML() : ''; }
  window.addEventListener('points:change', () => { if (openName === 'shop') refreshPts(shop); refreshBadges(); });

  function modal(inner) {
    const m = h('div', 'sh-modal');
    const box = h('div', 'sh-mbox');
    box.appendChild(inner);
    const x = h('button', 'sh-mx', '×');
    box.appendChild(x);
    m.appendChild(box);
    document.body.appendChild(m);
    requestAnimationFrame(() => m.classList.add('in'));
    const close = () => { m.classList.remove('in'); setTimeout(() => m.remove(), 180); };
    x.addEventListener('click', close);
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    return { close };
  }

  function show(name) {
    const menu = $('menu-screen'), main = $('main-menu-screen');
    if (typeof stopPreview === 'function') stopPreview();
    if (window.Cards) Cards.hideScreen();
    if (menu) menu.style.display = 'none';
    if (main) main.style.display = 'none';
    root.querySelectorAll('.sh-screen').forEach(el => {
      const on = el.classList.contains('sh-' + name);
      if (on && !el.classList.contains('show')) { el.classList.add('sh-enter'); setTimeout(() => el.classList.remove('sh-enter'), 1800); }
      el.classList.toggle('show', on);
    });
    openName = name;
  }
  function hide() {
    root.querySelectorAll('.sh-screen').forEach(el => el.classList.remove('show'));
    openName = null;
    clearInterval(tick); tick = 0;
  }

  const shop = mkScreen('shop', 'CARD SHOP');
  shop.body.innerHTML = '<div class="sh-row"></div><div class="sh-foot"><button class="sh-odds" type="button">ODDS &amp; RULES</button></div>';
  const row = shop.body.querySelector('.sh-row');
  let tick = 0;

  function packArt(kind) {
    const P = Packs.PACKS[kind];
    const d = h('div', 'shp');
    d.style.setProperty('--p1', P.p1); d.style.setProperty('--p2', P.p2); d.style.setProperty('--ac', P.accent);
    d.innerHTML = '<i class="shp-crimp"></i><div class="shp-emb">' + Icon.svg(P.emblem) + '</div><div class="shp-nm">' + esc(P.name.replace(' Pack', '')) + '</div><div class="shp-ct">5 cards</div><i class="shp-gloss"></i><i class="shp-crimp b"></i>';
    return d;
  }
  const mmss = (ms) => { const s = Math.ceil(ms / 1000); return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(v => String(v).padStart(2, '0')).join(':'); };

  function renderShop() {
    refreshPts(shop);
    row.innerHTML = '';
    SHOP_ORDER.forEach(kind => {
      const P = Packs.PACKS[kind], st = packStatus(kind);
      const t = h('div', 'sh-tile' + (st.left > 0 ? ' locked' : '') + ' k-' + kind);
      t.dataset.kind = kind;
      const art = h('div', 'sh-art');
      art.appendChild(packArt(kind));
      if (st.ok && st.free) art.appendChild(h('div', 'sh-ribbon', st.first && P.price ? 'FIRST TIME FREE' : 'FREE'));
      else if (onSale(kind)) art.appendChild(h('div', 'sh-ribbon sale', Math.round((1 - SALE) * 100) + '% OFF'));
      if (st.left > 0) art.appendChild(h('div', 'sh-lock', Icon.svg('lock')));
      t.appendChild(art);
      t.appendChild(h('div', 'sh-name', esc(P.name)));
      t.appendChild(h('div', 'sh-sub', esc(kind === 'oshi' && getOshi() ? 'Boosted chance of ' + member(getOshi()).name : P.sub)));
      const b = h('button', 'sh-btn');
      const info = h('div', 'sh-timer');
      if (st.wait) { b.textContent = 'CONNECTING…'; b.disabled = true; info.textContent = 'Needs internet'; }
      else if (st.needsOshi) { b.textContent = 'PICK OSHI'; b.classList.add('alt'); }
      else if (st.left > 0) { b.textContent = 'LOCKED'; b.disabled = true; info.textContent = mmss(st.left); }
      else if (st.free) { b.textContent = 'OPEN · FREE'; b.classList.add('gold'); }
      else if (st.ok) { b.innerHTML = 'OPEN · ' + (onSale(kind) ? '<s class="sh-was">' + fmt(basePrice(kind)) + '</s> ' : '') + fmt(st.price) + ' <small>Point</small>'; }
      else { b.innerHTML = (onSale(kind) ? '<s class="sh-was">' + fmt(basePrice(kind)) + '</s> ' : '') + fmt(st.price) + ' <small>Point</small>'; b.disabled = true; info.textContent = 'Need ' + fmt(st.price - Points.get()) + ' more'; }
      b.addEventListener('click', () => onPack(kind));
      art.addEventListener('click', () => { if (!b.disabled) onPack(kind); });
      t.appendChild(b); t.appendChild(info);
      row.appendChild(t);
    });
  }
  function onPack(kind) {
    const st = packStatus(kind);
    if (st.needsOshi) { pickOshi(() => renderShop()); return; }
    if (!st.ok) { snd('locked'); return; }
    if (kind === 'daily') { verifyThen(kind); return; }
    openPack(kind);
  }
  let verifying = false;
  function verifyThen(kind) {
    if (verifying) return;
    verifying = true;
    Promise.resolve(window.TT ? TT.verify() : false).then(live => {
      verifying = false;
      if (live && packStatus(kind).ok) { openPack(kind); return; }
      snd('locked');
      const el = row.querySelector('.sh-tile.k-' + kind + ' .sh-timer');
      if (el) el.textContent = live ? 'Not ready yet' : 'Could not verify time';
    });
  }
  window.addEventListener('packs:closed', () => { if (openName === 'shop') renderShop(); changed(); });
  window.addEventListener('tt:ready', () => { if (openName === 'shop') renderShop(); changed(); });

  function tickShop() {
    if (openName !== 'shop') return;
    let again = false;
    row.querySelectorAll('.sh-tile.locked').forEach(t => {
      const left = cooldownLeft(t.dataset.kind);
      if (left <= 0) again = true; else t.querySelector('.sh-timer').textContent = mmss(left);
    });
    if (again) renderShop();
  }

  shop.body.querySelector('.sh-odds').addEventListener('click', () => {
    const b = h('div', 'sh-odds-box');
    let html = '<h3>ODDS &amp; RULES</h3><table><tr><th>Pack</th><th>Price</th><th>C</th><th>B</th><th>A</th><th>Guarantee</th></tr>';
    SHOP_ORDER.forEach(k => {
      const P = Packs.PACKS[k], sum = P.odds.C + P.odds.B + P.odds.A;
      html += '<tr><td>' + esc(P.name.replace(' Pack', '')) + '</td><td>' + (P.price ? (onSale(k) ? '<s>' + fmt(P.price) + '</s> ' : '') + fmt(priceOf(k)) : 'FREE') + '</td><td>' + Math.round(P.odds.C / sum * 100) + '%</td><td>' + Math.round(P.odds.B / sum * 100) + '%</td><td>' + Math.round(P.odds.A / sum * 100) + '%</td><td>' + P.minBest + '+</td></tr>';
    });
    html += '</table><ul><li>The <b>Daily Pack</b> is ' + (Packs.PACKS.daily.price ? 'free the first time you open it' : 'free') + '. All other packs cost Points.</li><li>Only the <b>Daily Pack</b> is locked for 24 hours after opening. Every other pack can be opened again right away.</li><li>Packs only hold C, B and A cards. <b>Combine</b> cards of the same member and tier to rank up: ' + C().COMBINE_NEED.map((n, i) => n + '× ' + C().TIERS[i].id + ' ' + Icon.svg('arrow') + ' ' + C().TIERS[i + 1].id).join(', ') + ' (S and SS come only from combining).</li><li>Oshi Pack: each card has a ' + Math.round(Packs.PACKS.oshi.oshi * 100) + '% chance to be your oshi.</li><li>Pity: ' + (PITY_A - 1) + ' packs in a row without an A card, and the next one has one.</li></ul>';
    b.innerHTML = html;
    modal(b);
  });

  function pickOshi(done) {
    if (document.querySelector('.oshi-pick')) return;
    const ov = h('div', 'oshi-pick');
    ov.innerHTML =
      '<div class="op-bg"></div><div class="op-fx"></div>' +
      '<div class="op-top"><div class="op-title"><span>' + Icon.svg('heart') + '</span> Who is your oshi?</div><div class="op-filters"></div></div>' +
      '<div class="op-main"><button class="op-arrow l" type="button" aria-label="Previous">' + Icon.svg('prev') + '</button><div class="op-car"></div><button class="op-arrow r" type="button" aria-label="Next">' + Icon.svg('play') + '</button>' +
      '<div class="op-side"><div class="op-count"></div><div class="op-name"></div><div class="op-team"></div><div class="op-hint">Swipe to browse.<br>Oshi card gets a bigger score bonus.</div><button class="sh-btn gold op-ok" type="button">' + Icon.svg('heart') + ' THIS IS MY OSHI</button></div></div>';
    document.body.appendChild(ov);
    const car = ov.querySelector('.op-car'), fil = ov.querySelector('.op-filters'), nameEl = ov.querySelector('.op-name'),
      teamEl = ov.querySelector('.op-team'), countEl = ov.querySelector('.op-count'), ok = ov.querySelector('.op-ok'), fx = ov.querySelector('.op-fx');
    let list = [], idx = 0, filter = 'all', done_ = false, dragMoved = false;
    const els = new Map();

    for (let i = 0; i < 7; i++) fx.appendChild(h('i', '', Icon.svg('heart')));
    fx.querySelectorAll('i').forEach((el, i) => { el.style.left = (8 + i * 14) + '%'; el.style.animationDelay = (-i * 1.7) + 's'; el.style.fontSize = (12 + (i % 3) * 7) + 'px'; });

    const FAN = 4;
    const layout = () => {
      const on = new Set();
      list.forEach((m, i) => {
        const el = els.get(m.id);
        if (!el) return;
        on.add(m.id);
        const d = i - idx, a = Math.abs(d), sgn = d < 0 ? -1 : 1, k = Math.min(a, FAN + 1);
        const x = a === 0 ? 0 : sgn * (.40 + (k - 1) * .18);
        const sc = a === 0 ? 1 : .88 - Math.min(k, 4) * .015;
        el.style.transform = 'translateX(calc(var(--pw) * ' + x + ')) rotate(' + (sgn * k * 6) + 'deg) scale(' + sc + ')';
        el.style.zIndex = 1000 - a;
        el.classList.toggle('sel', a === 0);
        el.classList.toggle('far', a > FAN);
      });
      els.forEach((el, id) => { if (!on.has(id)) { el.classList.add('far'); el.classList.remove('sel'); } });
    };
    const fitName = () => {
      nameEl.style.fontSize = '';
      const box = nameEl.parentNode, cs = getComputedStyle(box), avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      let fs = parseFloat(getComputedStyle(nameEl).fontSize), guard = 0;
      while (avail > 0 && nameEl.scrollWidth > avail && fs > 14 && guard++ < 50) { fs -= 2; nameEl.style.fontSize = fs + 'px'; }
    };
    const paint = (sound) => {
      layout();
      const m = list[idx];
      if (!m) return;
      ov.style.setProperty('--tc', m.color);
      nameEl.textContent = m.name;
      fitName();
      teamEl.innerHTML = '<span>Team ' + esc(m.team) + '</span>';
      countEl.textContent = (idx + 1) + ' / ' + list.length;
      nameEl.classList.remove('pop'); void nameEl.offsetWidth; nameEl.classList.add('pop');
      if (sound) snd('hover');
    };
    const goTo = (i, silent) => {
      i = Math.max(0, Math.min(list.length - 1, i));
      if (i === idx && !silent) return;
      idx = i; paint(!silent);
    };
    let down = false, dragging = false, dragX = 0, dragIdx = 0, wheelAt = 0;
    car.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      down = true; dragging = false; dragMoved = false; dragX = e.clientX; dragIdx = idx;
    });
    car.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - dragX;
      if (!dragging) {
        if (Math.abs(dx) < 8) return;
        dragging = true; dragMoved = true;
        try { car.setPointerCapture(e.pointerId); } catch (er) {  }
      }
      const first = car.firstElementChild, step = Math.max(30, (first ? first.offsetWidth : 200) * .28);
      goTo(dragIdx - Math.round(dx / step));
    });
    const endDrag = () => { down = false; dragging = false; setTimeout(() => { dragMoved = false; }, 0); };
    car.addEventListener('pointerup', endDrag);
    car.addEventListener('pointercancel', endDrag);
    car.addEventListener('wheel', (e) => {
      e.preventDefault();
      const t = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (t - wheelAt < 80 || Math.abs(d) < 4) return;
      wheelAt = t; goTo(idx + (d > 0 ? 1 : -1));
    }, { passive: false });
    ov.querySelector('.op-arrow.l').addEventListener('click', () => goTo(idx - 1));
    ov.querySelector('.op-arrow.r').addEventListener('click', () => goTo(idx + 1));
    const onKey = (e) => {
      if (!ov.isConnected) return;
      if (confirmEl) {
        e.preventDefault(); e.stopPropagation();
        if (e.code === 'Enter') confirmEl.querySelector('.oc-yes').click();
        else if (e.code === 'Escape') confirmEl.querySelector('.oc-no').click();
        return;
      }
      if (e.code === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); goTo(idx - 1); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); goTo(idx + 1); }
      else if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); ok.click(); }
    };
    window.addEventListener('keydown', onKey, true);

    const makeItem = (m) => {
      const c = h('div', 'op-item far'); c.style.setProperty('--tc', m.color);
      const pic = h('div', 'op-pic');
      const im = new Image(); im.alt = m.name; im.draggable = false; im.decoding = 'async';
      im.onerror = () => im.replaceWith(h('div', 'op-ph', '<b>' + esc(m.name) + '</b><small>Team ' + esc(m.team) + '</small>'));
      im.src = m.front;
      pic.appendChild(im);
      c.appendChild(pic);
      c.addEventListener('click', () => { if (dragMoved) return; const i = list.findIndex(x => x.id === m.id); if (i >= 0 && i !== idx) goTo(i); });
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
      fil.innerHTML = '';
      [['all', 'ALL']].concat(C().TEAMS.map(t => [t.id, t.id.toUpperCase()])).forEach(([k, label]) => {
        const b = h('button', filter === k ? 'on' : '', label); b.type = 'button';
        b.addEventListener('click', () => { if (filter === k) return; filter = k; build(); });
        fil.appendChild(b);
      });
      const at = Math.max(0, list.findIndex(m => m.id === cur));
      car.classList.add('snap');
      goTo(at, true);
      void car.offsetWidth;
      car.classList.remove('snap');
    };

    let confirmEl = null;
    const closeConfirm = () => { if (confirmEl) { confirmEl.remove(); confirmEl = null; } };
    ok.addEventListener('click', () => {
      const m = list[idx];
      if (!m || done_ || confirmEl) return;
      confirmEl = h('div', 'oshi-confirm');
      confirmEl.innerHTML =
        '<div class="oc-box" role="dialog" aria-modal="true"><div class="oc-title">PICK <b>' + esc(m.name.toUpperCase()) + '</b> AS YOUR OSHI?</div>' +
        '<div class="oc-btns"><button type="button" class="sh-btn gold oc-yes">YES</button><button type="button" class="sh-btn alt oc-no">NO</button></div></div>';
      confirmEl.querySelector('.oc-yes').addEventListener('click', () => { closeConfirm(); choose(m); });
      confirmEl.querySelector('.oc-no').addEventListener('click', closeConfirm);
      confirmEl.addEventListener('click', (e) => { if (e.target === confirmEl) closeConfirm(); });
      document.body.appendChild(confirmEl);
      const tt = confirmEl.querySelector('.oc-title'), bx = confirmEl.querySelector('.oc-box');
      const avail = bx.clientWidth - parseFloat(getComputedStyle(bx).paddingLeft) - parseFloat(getComputedStyle(bx).paddingRight);
      let fs = parseFloat(getComputedStyle(tt).fontSize), guard = 0;
      while (avail > 0 && tt.scrollWidth > avail && fs > 10 && guard++ < 60) { fs -= 1; tt.style.fontSize = fs + 'px'; }
      snd('hover');
      confirmEl.querySelector('.oc-yes').focus({ preventScroll: true });
    });
    const choose = (m) => {
      if (done_) return;
      done_ = true;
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
      setTimeout(() => {
        window.removeEventListener('keydown', onKey, true);
        ov.classList.add('out'); setTimeout(() => ov.remove(), 280);
        if (done) done();
      }, 750);
    };
    build();
  }

  let curSong = null;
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

  let sqCache = new Map(), sqSig = '', sqCapHTML = '', sqTagHTML = '', sqTimer = 0;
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
  // selesaikan langsung: kalau kartu lama masih keluar, kartu baru langsung dipasang tanpa animasi
  function sqSettle() {
    if (!sqAnimState) return;
    const f = sqApply, st = sqAnimState;
    sqAbort();
    if (f && st === 1) f(false);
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
    const ids = autoLineup(curSong), slots = slotCount(curSong), oshi = getOshi(), set = songSet(curSong), tm = songTeam(curSong), on = songOnly(curSong), gn = songGuests(curSong).map(g => (GUESTS[g].caption || GUESTS[g].name).toUpperCase()), bo = calc(ids, curSong);
    const sig = [ids.map(id => id + ':' + bestT(id)).join(','), oshi || '', ids.filter(id => set.has(id)).join(','), tm || '', on ? 'only' : '', slots].join('|');
    const key = slots + '#' + ids.map(id => id + ':' + bestT(id)).join(',');
    const apply = (enter) => {
    sqKey = sqTargetKey = key;
    if (enter || sig !== sqSig || !sqGrid.firstChild) {
      sqSig = sig;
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
    const duet = !!(curSong && curSong.duet) && gn.length > 0;
    const gtxt = gn.length > 3 ? gn.length + ' GUESTS' : gn.join(' & ');
    const allGuests = !!on && gn.length > 0 && gn.length === on.size;
    const capHTML = 'HIGHEST CARDS EQUIPPED' + (duet ? ' <em>· DUET WITH ' + esc(gtxt) + '</em>' : allGuests ? ' <em>· ' + esc(songGuests(curSong).every(g => GUESTS[g].trainee) ? 'TRAINEE MEMBERS' : gn.length > 3 ? gn.length + ' SPECIAL GUESTS' : 'GUESTS ' + gtxt) + '</em>' : on ? ' <em>· CHOSEN MEMBERS' + (gn.length ? ' WITH ' + esc(gtxt) : '') + '</em>' : tm ? ' <em>· TEAM ' + esc(tmName) + ' ONLY</em>' : ' <em>· ALL MEMBERS' + (gn.length ? ' WITH ' + esc(gtxt) : '') + '</em>');
    sqBar.classList.toggle('sq-big', slots > 12);
    const tagHTML = ids.length ? 'TEAM <b>+' + bo.total + '%</b> <small>' + ids.length + '/' + slots + '</small>' : (on ? 'NO CARDS OF THE CHOSEN MEMBERS YET · OPEN A PACK IN THE SHOP' : tm ? 'NO ' + esc(tmName) + ' CARDS YET · OPEN A PACK IN THE SHOP' : 'NO CARDS YET · OPEN A PACK IN THE SHOP');
    if (capHTML !== sqCapHTML) { sqCapHTML = capHTML; sqCap.innerHTML = capHTML; }
    if (tagHTML !== sqTagHTML) { sqTagHTML = tagHTML; sqTag.innerHTML = tagHTML; }
    sqTag.classList.toggle('none', !ids.length);
    renderBest();
    measureSquad();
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
    try { b = curSong && typeof loadBest === 'function' ? loadBest(curSong.id) : null; } catch (e) { b = null; }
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
    if (shown && !menuWasShown) { rerollSquad(); sqCache.clear(); sqSig = ''; }
    menuWasShown = shown;
    let on = false;
    if (menu && !openName && !document.querySelector('.oshi-pick')) {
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
      if (g && g.style.display !== 'none') { sqCache.clear(); sqSig = ''; sqGrid.replaceChildren(); }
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
    if (cpick) return;
    curSong = song || null;
    if (!sqOn) return;
    clearTimeout(sqTimer);
    sqTimer = setTimeout(() => idle(() => { if (sqOn && !document.body.classList.contains('carousel-scrolling')) renderSquad(true); else if (sqOn) setSong(curSong); }), 220);
  }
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
    if (!cpick || !cpick.sel) {
      csSwap(title, 'PICK THE CENTER', instant);
      csSwap(sub, 'Choose one card. A higher tier card gives a bigger <b>CENTER</b> bonus.', instant);
    } else {
      const ti = bestT(cpick.sel), t = C().TIERS && C().TIERS[ti], isG = !!GUESTS[cpick.sel];
      const pct = isG ? (GUESTS[cpick.sel].secret ? '???' : guestCenter(cpick.sel)) : centerBonusFor(ti), lab = isG ? guestLabel(cpick.sel) : (t ? t.id : '');
      csSwap(title, 'PICK ' + esc(String(member(cpick.sel).name || '').toUpperCase()) + ' AS CENTER?', instant);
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
    cpick.sel = s.id;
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
    cpick.sel = null;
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
    if (csState !== 'confirm' || !csSel || !cpick) return;
    const q = cpick, s = csSel;
    csState = 'out';
    centerPick = { song: songKey(q.song), id: q.sel };
    cpick = null;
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
    centerPick = null; cpick = null;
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
    if (cpick) return true;
    if (csState !== 'closed') csFinish();
    if (!song || typeof go !== 'function') return false;
    centerPick = null;
    curSong = song;
    if (!sqBar.classList.contains('show')) return false;
    renderSquad();
    if (!autoLineup(song).length) return false;
    csBuild();
    if (!csFill()) return false;
    cpick = { song, go, sel: null };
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

  function slotCard(id, size) {
    const el = mkCard(id, bestT(id));
    el.style.setProperty('--cw', size + 'px');
    el.style.pointerEvents = 'none';
    return el;
  }
  let hud = null, cheer = null, cheerPaused = false, lastPulse = 0;
  function cheerCard(id) {
    let w = cheer.els.get(id);
    if (w) return w;
    const t = bestT(id);
    w = h('div', 'cc-card ct-' + t);
    const bob = h('div', 'cc-bob');
    if (!cheer.lite) bob.innerHTML = '<i class="cc-aura"></i>';
    const pl = h('div', 'cc-pulse');
    const cardEl = mkCard(id, t);
    cardEl.classList.add('flat');
    const bk = cardEl.querySelector('.tc-back'); if (bk) bk.remove();
    pl.appendChild(cardEl);
    bob.appendChild(pl);
    if (cheer.center === id) bob.appendChild(h('b', 'cc-center', Icon.svg('star') + ' CENTER'));
    if (!cheer.lite) bob.insertAdjacentHTML('beforeend', '<i class="cc-spark s1">' + Icon.svg('sparkle') + '</i><i class="cc-spark s2">' + Icon.svg('sparkle') + '</i><i class="cc-spark s3">' + Icon.svg('sparkle') + '</i>');
    w.appendChild(bob);
    cheer.els.set(id, w);
    return w;
  }
  function setPos(w, pos) { w.className = w.className.replace(/\s*pos-\w+/, '') + ' pos-' + pos; }
  function layoutCheer(initial) {
    const ids = cheer.ids, n = ids.length, i = cheer.i;
    const want = new Map();
    want.set(ids[i], 'c');
    if (n >= 2) want.set(ids[(i + 1) % n], 'r');
    if (n >= 3) want.set(ids[(i - 1 + n) % n], 'l');
    want.forEach((pos, id) => {
      const w = cheerCard(id);
      clearTimeout(w._rm);
      w._want = pos;
      if (!w.parentNode) {
        setPos(w, 'fr'); hud.appendChild(w);
        if (initial) void w.offsetWidth;
        else {
          const tok = w._tok = (w._tok || 0) + 1;
          requestAnimationFrame(() => requestAnimationFrame(() => { if (w._tok === tok && w.parentNode) setPos(w, w._want); }));
          return;
        }
      }
      w._tok = (w._tok || 0) + 1;
      setPos(w, pos);
    });
    Array.from(hud.querySelectorAll('.cc-card')).forEach(w => {
      const id = w.querySelector('.tcard').dataset.m;
      if (want.has(id)) return;
      setPos(w, 'fl');
      clearTimeout(w._rm);
      const c = cheer;
      w._rm = setTimeout(() => {
        if (w.parentNode && w.classList.contains('pos-fl')) {
          w.remove();
          if (c && c.lite && c === cheer && c.els.get(id) === w) c.els.delete(id);
        }
      }, 650);
    });
  }
  function cheerLoop() {
    if (!hud || !cheer) return;
    const tier = +document.body.dataset.tier || 0;
    if (cheer.ids.length > 1 && !cheerPaused && !document.hidden) {
      cheer.i = (cheer.i + 1) % cheer.ids.length;
      layoutCheer();
      pulseEl(cheerCard(cheer.ids[cheer.i]), cheer.lite ? 1.08 : 1.14);
      if (cheer.lite) warmAhead(cheer, 2);
    }
    cheer.timer = setTimeout(cheerLoop, cheer.lite ? Math.max(3000, 3800 - tier * 450) : 3800 - tier * 450);
  }
  function warmAhead(c, ahead) {
    const id = c.ids[(c.i + ahead) % c.ids.length];
    setTimeout(() => {
      if (cheer !== c || document.body.classList.contains('carousel-scrolling')) return;
      try {
        const w = cheerCard(id);
        w.querySelectorAll('img').forEach(im => { if (im.decode) im.decode().catch(() => {}); });
      } catch (e) {  }
    }, 900);
  }
  function liteCheerStyle() {
    if (document.getElementById('cheer-lite-css')) return;
    const st = document.createElement('style');
    st.id = 'cheer-lite-css';
    st.textContent = '.card-cheer.lite .cc-aura, .card-cheer.lite .cc-spark { display: none !important; }' +
      '.card-cheer.lite .cc-bob { animation: none !important; }' +
      '.card-cheer.lite .tcard .tc-glow { display: none !important; }';
    document.head.appendChild(st);
  }
  function cheerWarm(c) {
    let k = 0;
    const next = () => {
      if (cheer !== c || k >= c.ids.length) return;
      const w = cheerCard(c.ids[k++]);
      try { w.querySelectorAll('img').forEach(im => { if (im.decode) im.decode().catch(() => {}); }); } catch (e) {  }
      const p = w.parentNode && w.querySelector('.cc-pulse');
      if (p && p.animate) { try { p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1)' }], { duration: 30 }); } catch (e) {  } }
      setTimeout(next, 50);
    };
    next();
  }
  function pulseEl(w, k) {
    const p = w && w.querySelector('.cc-pulse');
    if (p) p.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + k + ')', offset: .35 }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out' });
  }
  function showHud(r) {
    hideHud();
    cheerPaused = false;
    if (!r || !r.cards.length || !window.Cards) return;
    const lite = r.cards.length > 12;
    hud = h('div', 'card-cheer' + (lite ? ' lite' : '') + (cheerPaused ? ' paused' : ''));
    hud.innerHTML = '<b class="cc-bonus">+' + r.bonus + '%</b>';
    cheer = { ids: r.cards.map(c => c.id), center: r.center || null, i: 0, els: new Map(), timer: 0, lite };
    if (lite) liteCheerStyle();
    document.body.appendChild(hud);
    layoutCheer(true);
    cheer.timer = setTimeout(cheerLoop, 3800);
    { const mine = cheer; if (lite) warmAhead(mine, 2); else setTimeout(() => cheerWarm(mine), 250); }
  }
  function hideHud() {
    if (cheer) clearTimeout(cheer.timer);
    if (hud) hud.remove();
    hud = null; cheer = null;
  }
  function setCheerPaused(p) { cheerPaused = !!p; if (hud) hud.classList.toggle('paused', cheerPaused); }
  function fillStrips() {
    document.querySelectorAll('.eq-strip').forEach(el => {
      el.textContent = '';
      if (!run || !run.cards.length || !window.Cards) return;
      const row = h('div', 'eq-row');
      run.cards.forEach(c => {
        const card = mkCard(c.id, bestT(c.id));
        card.style.pointerEvents = 'none';
        if (c.center) card.appendChild(h('b', 'eq-center', Icon.svg('star') + ' CENTER'));
        row.appendChild(card);
      });
      el.appendChild(h('div', 'eq-label', 'EQUIPPED CARDS <b>+' + run.bonus + '%</b>'));
      el.appendChild(row);
    });
  }
  function fillStripFrom(el, cards, bonus) {
    if (!el) return;
    el.textContent = '';
    if (!cards || !cards.length || !window.Cards) return;
    const row = h('div', 'eq-row');
    cards.forEach(cd => {
      try {
        const card = mkCard(cd.id, cd.tier >= 0 ? cd.tier : bestT(cd.id));
        card.style.pointerEvents = 'none';
        if (cd.center) card.appendChild(h('b', 'eq-center', Icon.svg('star') + ' CENTER'));
        row.appendChild(card);
      } catch (e) {  }
    });
    el.appendChild(h('div', 'eq-label', 'EQUIPPED CARDS <b>+' + (bonus || 0) + '%</b>'));
    el.appendChild(row);
  }
  function fillCenter(el, saved) {
    if (!el) return;
    el.textContent = '';
    let id = null, ti = -1;
    if (saved) {
      const c = (saved.cards || []).find(x => x.center);
      if (c) { id = c.id; ti = c.tier; }
    } else if (run && run.center) { id = run.center; }
    if (!id || !window.Cards) return;
    try {
      const card = mkCard(id, ti >= 0 ? ti : bestT(id));
      card.style.pointerEvents = 'none';
      el.appendChild(card);
      el.appendChild(h('b', 'eq-center rl-center-tag', '\u2605 CENTER'));
    } catch (e) {  }
  }
  function pulse() {
    if (!hud || !cheer) return;
    const now = performance.now();
    if (now - lastPulse < (cheer.lite ? 450 : 130)) return;
    lastPulse = now;
    pulseEl(hud.querySelector('.pos-c'), cheer.lite ? 1.1 : 1.2);
  }

  function refreshBadges() {
    const b = $('shop-btn');
    if (b) b.classList.toggle('has-new', anyReady());
    const c = $('my-cards-btn');
    if (c && window.Cards && C().canCombineAny()) c.classList.add('has-new');
  }
  setInterval(() => { const g = $('game'); if ((g && g.style.display !== 'none') || document.hidden) return; refreshBadges(); }, 5000);

  function openShop() {
    show('shop');
    renderShop();
    clearInterval(tick);
    tick = setInterval(tickShop, 1000);
  }
  const sb = $('shop-btn');
  if (sb) sb.addEventListener('click', openShop);

  window.Shop = {
    open: openShop, openLineup, setSong, songTeam, renderSquad, hide, openPack, packStatus, cooldownLeft,
    getOshi, setOshi, pickOshi, tierBonus, pityA, noteResult, calc, autoLineup, slotCount, renderBest, beginRun, getRun, hideHud, pulse, setCheerPaused, fillStrips, fillStripFrom, fillCenter,
    onChange(fn) { listeners.push(fn); },
    TIER_BONUS, CENTER_BONUS, OSHI_MULT, SONG_MATCH, TEAM_BONUS,
    isOpen: () => !!openName,
    reset() { S = load(); S.firstDone = {}; S.cd = {}; S.pity = 0; save(); if (openName === 'shop') renderShop(); refreshBadges(); },
  };
  refreshBadges();
  setTimeout(() => { try { renderSquad(); } catch (e) {  } }, 600);
})();