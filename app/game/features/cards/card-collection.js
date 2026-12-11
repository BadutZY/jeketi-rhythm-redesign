/* ==========================================================================
   CARD COLLECTION
   --------------------------------------------------------------------------
   Data kartu member (tier, tim, trainee, guest) dan koleksi pemain di localStorage:
   jumlah kartu, kartu baru, combine, jual kartu dan hadiah kartu.
   State bersama antar file kartu disimpan di window.CardsKit.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  Object.assign(kit, {
    syncHeart, entry, tierFor, award, give, bestOf, removeCards, canCombine, combine, sellSpare
  });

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
  const persist = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(kit.store)); } catch (e) {  } };
  kit.store = load();

  const keyOf = (m, t) => m.id + ':' + t.id;

  const SEEN_KEY = 'jeketi.cardsSeen';
  let seen = (() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return {}; } })();
  const persistSeen = () => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {  } };
  (() => { let ch = false; Object.keys(kit.store).forEach(k => { if (!seen[k]) { seen[k] = 1; ch = true; } }); if (ch) persistSeen(); })();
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
    const e = kit.store[keyOf(m, t)];
    if (e) return e;
    return CFG.previewAll ? { n: 1, fresh: false } : null;
  }
  const ownedCount = (m) => TIERS.filter(t => entry(m, t)).length;
  const hasFresh = (m) => TIERS.some(t => { const e = kit.store[keyOf(m, t)]; return !!(e && e.fresh); });
  const canCombineMember = (m) => TIERS.some((t, i) => canCombine(m.id, i));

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
    const k = keyOf(m, t), prev = kit.store[k];
    kit.store[k] = { n: (prev ? prev.n : 0) + 1, fresh: prev ? !!prev.fresh : true };
    persist();
    if (!seen[k]) { seen[k] = 1; persistSeen(); }
    kit.refreshBadge();
    return { m, t, isNew: !prev, n: kit.store[k].n };
  }

  const memberOf = (id) => MEMBERS.find(x => x.id === id);
  const tierIndex = (tid) => TIERS.findIndex(t => t.id === tid);
  const countOf = (id, ti) => { const e = kit.store[id + ':' + TIERS[ti].id]; return e ? e.n : 0; };
  function bestOf(id) { for (let i = TIERS.length - 1; i >= 0; i--) if (countOf(id, i) > 0) return i; return -1; }
  function removeCards(id, ti, n) {
    const k = id + ':' + TIERS[ti].id, e = kit.store[k];
    if (!e || e.n < n) return false;
    e.n -= n;
    if (e.n <= 0) delete kit.store[k];
    persist(); kit.refreshBadge();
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

  Object.assign(kit, {
    TIERS, TEAMS, MEMBERS, SPECIAL_TIER, TRAINEES, OTHERS, SPECIAL_TABS, kindTxt, BURST_COLORS,
    persist, keyOf, isSeen, isOshiId, ownedCount, hasFresh, canCombineMember, memberOf, tierIndex,
    countOf, COMBINE_NEED, combineNeed, SELL_VALUE, ownedIds, canCombineAny
  });
})();
