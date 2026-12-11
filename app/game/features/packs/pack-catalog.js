/* ==========================================================================
   PACK CATALOG
   --------------------------------------------------------------------------
   Daftar pack (harga, isi, peluang tier, warna) dan pengacakan isi pack.
   State bersama antar file pack disimpan di window.PacksKit.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PacksKit || (window.PacksKit = {});
  Object.assign(kit, { roll });

  const STARTER_KEY = 'jeketi.starterClaimed';
  const OSHI_GIFT_KEY = 'jeketi.oshiGifted';

  const PACKS = {
    starter: {
      name: 'Starter Pack', count: 5, price: 0,
      odds: { C: 1 },
      p1: '#ff7ab3', p2: '#9c1f5a', accent: '#ffd23f', emblem: 'star',
      greeting: '<span class="pk-welcome">Welcome to</span>' +
      '<img class="pk-logo" src="images/title.gif" alt="JEKETI RHYTHM" draggable="false" onerror="this.replaceWith(document.createTextNode(\'JEKETI RHYTHM\'))">', sub: 'Here is a free Starter Pack, just for you',
    },
    daily: {
      name: 'Daily Pack', count: 5, price: 0, minBest: 'B',
      odds: { C: 70, B: 24, A: 6 },
      p1: '#6fd68a', p2: '#1d6b45', accent: '#e8ffb0', emblem: 'sun', sub: 'Your free pack for today',
    },
    standard: {
      name: 'Standard Pack', count: 5, price: 1000, minBest: 'B',
      odds: { C: 70, B: 24, A: 6 },
      p1: '#6cb8ff', p2: '#1d4a9c', accent: '#d8f0ff', emblem: 'star', sub: 'At least one B or better',
    },
    premium: {
      name: 'Premium Pack', count: 5, price: 2400, minBest: 'A',
      odds: { C: 35, B: 45, A: 20 },
      p1: '#ffd54a', p2: '#9a5b00', accent: '#fff6c2', emblem: 'crown', sub: 'At least one A guaranteed',
    },
    oshi: {
      name: 'Oshi Pack', count: 5, price: 1600, minBest: 'B', oshi: 0.5,
      odds: { C: 70, B: 24, A: 6 },
      p1: '#ff7ab3', p2: '#9c1f5a', accent: '#ffe0f0', emblem: 'heart', sub: 'Boosted chance of your oshi',
    },
  };

  const BURST = {
    C: ['#e0a56b', '#f6c897'], B: ['#dfe6ef', '#ffffff'], A: ['#ffd54a', '#fff0a0'],
    S: ['#ffd23f', '#fffbd2', '#ffb300'], SS: ['#ffe680', '#ff9fd0', '#7fe0ff', '#ffffff', '#c9a0ff'],
  };

  const snd = (name, ...a) => { try { window.SFX && SFX[name](...a); } catch (e) {  } };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const claimed = () => { try { return localStorage.getItem(STARTER_KEY) === '1'; } catch (e) { return false; } };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function roll(pack, packId) {
    const { TIERS, MEMBERS } = Cards;
    const members = shuffle(MEMBERS.slice()).slice(0, pack.count);
    const entries = Object.entries(pack.odds);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    const picks = members.map(m => {
      let r = Math.random() * total, id = entries[0][0];
      for (const [tid, w] of entries) { if ((r -= w) < 0) { id = tid; break; } }
      return { m, t: TIERS.find(x => x.id === id) };
    });
    const oshi = window.Shop ? Shop.getOshi() : null;
    if (pack.oshi && oshi) {
      picks.forEach(p => { if (Math.random() < pack.oshi && !picks.some(q => q.m.id === oshi)) p.m = MEMBERS.find(x => x.id === oshi); });
    }
    const idx = (id) => TIERS.findIndex(x => x.id === id);
    const need = (window.Shop && packId !== 'starter' && Shop.pityA()) ? 'A' : pack.minBest;
    if (need && !picks.some(p => idx(p.t.id) >= idx(need))) {
      const p = picks[Math.floor(Math.random() * picks.length)];
      p.t = TIERS[idx(need)];
    }
    picks.sort((a, b) => TIERS.indexOf(a.t) - TIERS.indexOf(b.t));
    return picks.map(p => Cards.give(p.m.id, p.t.id));
  }

  Object.assign(kit, { STARTER_KEY, OSHI_GIFT_KEY, PACKS, BURST, snd, wait, claimed });
})();
