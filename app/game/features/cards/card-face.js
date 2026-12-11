/* ==========================================================================
   CARD FACE
   --------------------------------------------------------------------------
   Pembuatan elemen kartu (depan / belakang, kartu spesial) dan efek tilt 3D.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  const { TIERS, TEAMS, SPECIAL_TIER, SPECIAL_TABS, kindTxt, isOshiId, syncHeart, entry } = kit;
  Object.assign(kit, { makeCard, makeSpecial, enableTilt });

  const $ = (id) => document.getElementById(id);
  const screen = $('cards-screen'), tabsEl = $('cards-tabs'), rowEl = $('cards-row');
  const progEl = $('cards-progress'), membersEl = $('cards-members'), toastEl = $('cards-toast'), openBtn = $('my-cards-btn');
  const sheetEl = $('cards-sheet');
  kit.team = TEAMS[0].id; // tim yang sedang dibuka
  kit.special = null; // null = tab tim | 'trainee' | 'other'
  const specialOf = () => SPECIAL_TABS.find(s => s.key === kit.special) || null;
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

  Object.assign(kit, {
    $, screen, tabsEl, rowEl, progEl, membersEl, toastEl, openBtn, sheetEl, specialOf, reduceMotion,
    topTier
  });
})();
