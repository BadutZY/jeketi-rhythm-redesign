/* ==========================================================================
   SHOP CORE
   --------------------------------------------------------------------------
   Data dan aturan Card Shop: simpanan (localStorage), harga, cooldown, pity,
   oshi, bonus lineup (tier, center, oshi, tim) dan susunan lineup otomatis.
   State bersama antar file shop disimpan di window.ShopKit.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  Object.assign(kit, {
    songTeam, songOnly, slotCount, load, save, mkCard, songGuests, setOshi, cooldownLeft, packStatus,
    pityA, noteResult, openPack, songSet, calc, rerollSquad, autoLineup, beginRun, changed,
    refreshBadges, lineupRule, lineupPool, customLineup, setCustomLineup, bestLineup
  });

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

  kit.S = load();
  function load() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { o = {}; }
    return {
      firstDone: o.firstDone && typeof o.firstDone === 'object' ? o.firstDone : {},
      cd: o.cd && typeof o.cd === 'object' ? o.cd : {},
      pity: Math.max(0, parseInt(o.pity, 10) || 0),
      oshi: typeof o.oshi === 'string' ? o.oshi : null,
      // lineup pilihan pemain per lagu: { <songKey>: [id member, ...] }
      lineups: o.lineups && typeof o.lineups === 'object' && !Array.isArray(o.lineups) ? o.lineups : {},
    };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(kit.S)); } catch (e) {  } }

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

  const getOshi = () => (kit.S.oshi && member(kit.S.oshi) ? kit.S.oshi : null);
  function setOshi(id) { kit.S.oshi = id && member(id) ? id : null; save(); changed(); }

  const timeOk = () => !!(window.TT && TT.ok());
  const now = () => (timeOk() ? TT.now() : Date.now());
  function cooldownLeft(kind) {
    const t = kit.S.cd[kind] || 0;
    return Math.max(0, Math.min(t - now(), COOLDOWN_MS));
  }
  function packStatus(kind) {
    const P = Packs.PACKS[kind];
    const left = kind === 'daily' ? cooldownLeft(kind) : 0;
    const first = !kit.S.firstDone[kind];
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
  function pityA() { return kit.S.pity >= PITY_A - 1; }
  function noteResult(hasA) { kit.S.pity = hasA ? 0 : kit.S.pity + 1; save(); }
  const tierBonus = (ti) => TIER_BONUS[ti] || 0;

  function openPack(kind) {
    const st = packStatus(kind);
    if (!st.ok) return false;
    const P = Packs.PACKS[kind];
    if (!st.free && !Points.spend(st.price)) return false;
    const before = { fd: kit.S.firstDone[kind], cd: kit.S.cd[kind], pity: kit.S.pity };
    kit.S.firstDone[kind] = 1;
    if (kind === 'daily') kit.S.cd[kind] = now() + COOLDOWN_MS;
    save();
    const drops = Packs.open(kind);
    if (!drops) {
      if (!st.free) Points.add(st.price);
      if (before.fd) kit.S.firstDone[kind] = before.fd; else delete kit.S.firstDone[kind];
      if (before.cd) kit.S.cd[kind] = before.cd; else delete kit.S.cd[kind];
      kit.S.pity = before.pity;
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
    const guests = songGuests(song);
    const custom = customLineup(song);
    if (custom) return guests.concat(custom);
    return guests.concat(bestLineup(song));
  }
  // kartu terbaik otomatis (tanpa guest) - dipakai saat pemain belum menyusun lineup sendiri
  function bestLineup(song) {
    const oshi = getOshi(), team = songTeam(song), only = songOnly(song);
    const guests = songGuests(song);
    return Array.from(new Set(C().ownedIds()))
      .filter(id => C().memberOf(id) && C().best(id) >= 0 && (!team || member(id).team.toLowerCase() === team) && (!only || only.has(id)))
      .sort((a, b) => (C().best(b) - C().best(a)) || ((b === oshi) - (a === oshi)) || (rollKey(a) - rollKey(b)))
      .slice(0, Math.max(0, slotCount(song) - guests.length));
  }

  /* ==========================================================================
     ATURAN EDIT LINEUP (pilih kartu sendiri)
     - Lagu berisi Trainee                 -> TIDAK bisa diubah (semua trainee ikut)
     - Lagu dengan daftar member (only)    -> TIDAK bisa diubah (member sudah ditentukan)
     - Lagu tim (team: love/dream/passion) -> pilih maks 12 kartu, HANYA dari tim itu
     - Lagu dengan slots: N                -> pilih maks N kartu dari semua tim
     - Lagu lain (semua member)            -> pilih maks 12 kartu dari semua tim
     - Lagu dengan guest                   -> kartu guest tetap (terkunci), sisanya bebas
     Trainee & guest tidak pernah bisa dipilih manual. Grade kartu tidak berpengaruh:
     yang penting pemain sudah memiliki kartunya (kartu dipakai pada tier tertinggi).
     ========================================================================== */
  function lineupRule(song) {
    if (!song) return { editable: false, reason: 'none', guests: [], max: 0 };
    const guests = songGuests(song);
    const team = songTeam(song);
    if (guests.some(g => GUESTS[g] && GUESTS[g].trainee)) return { editable: false, reason: 'trainee', guests, team, max: 0 };
    if (songOnly(song)) return { editable: false, reason: 'fixed', guests, team, max: 0 };
    const slots = slotCount(song);
    const max = Math.max(0, Math.min(MAX_LINEUP, slots - guests.length));
    if (max < 1) return { editable: false, reason: 'fixed', guests, team, max: 0 };
    const fixedSlots = Math.floor(Number(song.slots)) > 0;
    return { editable: true, reason: '', guests, team, slots, max, fixedSlots };
  }
  // semua kartu member tim yang dimiliki & boleh dipakai di lagu ini (tanpa trainee / guest)
  function lineupPool(song) {
    const team = songTeam(song);
    return Array.from(new Set(C().ownedIds()))
      .filter(id => !GUESTS[id] && C().memberOf(id) && C().best(id) >= 0 && (!team || C().memberOf(id).team.toLowerCase() === team));
  }
  // lineup pilihan pemain yang masih sah (kartu masih dimiliki, sesuai aturan), atau null
  function customLineup(song) {
    const r = lineupRule(song);
    if (!r.editable) return null;
    const raw = kit.S.lineups && kit.S.lineups[songKey(song)];
    if (!Array.isArray(raw) || !raw.length) return null;
    const pool = new Set(lineupPool(song));
    const out = [];
    raw.forEach(id => { if (pool.has(id) && out.indexOf(id) < 0 && out.length < r.max) out.push(id); });
    return out.length ? out : null;
  }
  // simpan lineup pilihan pemain; ids kosong / null = kembali ke otomatis (kartu terbaik)
  function setCustomLineup(song, ids) {
    const k = songKey(song);
    if (!k || !lineupRule(song).editable) return;
    if (!kit.S.lineups) kit.S.lineups = {};
    if (Array.isArray(ids) && ids.length) kit.S.lineups[k] = ids.slice(0, MAX_LINEUP);
    else delete kit.S.lineups[k];
    save();
    changed();
  }

  kit.centerPick = null;
  kit.cpick = null;
  const songKey = (s) => (s && (s.id || s.title)) || '';
  const centerOf = (song, ids) => (kit.centerPick && kit.centerPick.song === songKey(song) && ids.indexOf(kit.centerPick.id) >= 0 ? kit.centerPick.id : null);
  kit.run = { mult: 1, bonus: 0, cards: [] };
  // slot: nomor pemain (mode 2 pemain). kit.vsCenters = [pilihan center P1, pilihan center P2] diisi oleh Versus.
  function beginRun(song, slot) {
    const ids = song ? autoLineup(song) : [];
    if (slot != null && kit.vsCenters) kit.centerPick = kit.vsCenters[slot] || null;
    const center = centerOf(song, ids);
    const b = calc(ids, song, center);
    const oshi = getOshi();
    kit.run = { mult: 1 + b.total / 100, bonus: b.total, center, breakdown: b, cards: ids.map(id => ({ id, tier: bestT(id), oshi: id === oshi, center: id === center })) };
    kit.showHud(kit.run, slot);
    return kit.run;
  }
  const getRun = () => kit.run;

  const listeners = [];
  function changed() { listeners.forEach(f => { try { f(); } catch (e) {  } }); refreshBadges(); try { kit.sqCache.clear(); kit.sqSig = ''; kit.renderSquad(); kit.warmSquad(); } catch (e) {  } }
  window.addEventListener('cards:change', changed);

  const root = h('div', 'shop-root');
  document.body.appendChild(root);
  kit.openName = null;

  function refreshBadges() {
    const b = $('shop-btn');
    if (b) b.classList.toggle('has-new', anyReady());
    const c = $('my-cards-btn');
    if (c && window.Cards && C().canCombineAny()) c.classList.add('has-new');
  }
  setInterval(() => { const g = $('game'); if ((g && g.style.display !== 'none') || document.hidden) return; refreshBadges(); }, 5000);

  Object.assign(kit, {
    TIER_BONUS, CENTER_BONUS, OSHI_MULT, SONG_MATCH, TEAM_BONUS, PITY_A, SHOP_ORDER, SALE, basePrice, MAX_LINEUP,
    priceOf, onSale, $, esc, h, snd, fmt, C, GUESTS, guestCenter, guestLabel, member, bestT, getOshi,
    tierBonus, songKey, getRun, listeners, root
  });
})();