/* ==========================================================================
   MEMBER SHEET
   --------------------------------------------------------------------------
   Lembar member: semua tier satu member tampil berdampingan beserta jumlahnya.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  const {
    TIERS, persist, keyOf, isSeen, isOshiId, entry, ownedCount, topTier, makeCard, enableTilt,
    renderTabs, renderRow, refreshBadge, toast, snd, screenOpen, openViewer, tierIndex, combineNeed,
    canCombine
  } = kit;
  Object.assign(kit, { renderMemberSheet, openMemberSheet, closeMemberSheet });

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
  kit.msMember = null;
  let msFresh = new Set();
  const sheetOpen = () => MS.classList.contains('show');

  function renderMemberSheet(deal) {
    const m = kit.msMember;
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
    kit.msMember = m;
    msFresh = new Set();
    let ch = false;
    TIERS.forEach(x => { const e = kit.store[keyOf(m, x)]; if (e && e.fresh) { msFresh.add(x.id); e.fresh = false; ch = true; } });
    if (ch) { persist(); refreshBadge(); renderTabs(); }
    renderMemberSheet(true);
    MS.classList.add('show');
  }
  function closeMemberSheet() {
    if (!sheetOpen()) return;
    MS.classList.remove('show');
    kit.msMember = null; msFresh = new Set();
    if (screenOpen()) { renderTabs(); renderRow(false); }
  }
  MS.addEventListener('click', (e) => {
    if (e.target.closest('.ms-close')) { snd('close'); closeMemberSheet(); return; }
    const c = e.target.closest('.tcard');
    if (c) {
      const t = TIERS.find(x => x.id === c.dataset.t);
      if (!kit.msMember || !t) return;
      if (!entry(kit.msMember, t)) {
        snd('locked');
        toast(`${t.id} · ${t.hint}`);
        c.classList.remove('wobble'); void c.offsetWidth; c.classList.add('wobble');
        return;
      }
      snd('cardTap', tierIndex(t.id));
      openViewer(kit.msMember, t, {});
      return;
    }
    if (e.target === MS || e.target.classList.contains('ms-stage') || e.target.classList.contains('ms-row')) { snd('close'); closeMemberSheet(); }
  });

  Object.assign(kit, { MS, sheetOpen });
})();
