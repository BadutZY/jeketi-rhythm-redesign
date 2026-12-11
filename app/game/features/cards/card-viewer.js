/* ==========================================================================
   CARD VIEWER
   --------------------------------------------------------------------------
   Viewer satu kartu: flip, ganti tier, tombol combine / sell / oshi,
   konfirmasi jual dan tampilan kartu hasil drop.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  const {
    TIERS, BURST_COLORS, persist, keyOf, syncHeart, $, reduceMotion, makeCard, makeSpecial,
    enableTilt, renderTabs, renderRow, renderProgress, refreshBadge, toast, snd, screenOpen,
    tierIndex, countOf, bestOf, combineNeed, SELL_VALUE, canCombine, sellSpare
  } = kit;
  Object.assign(kit, { switchTier, sfx, openViewer, refreshAll, closeViewer, reveal });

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
  kit.revealTimer = 0;
  const viewerOpen = () => V.classList.contains('show');
  kit.viewing = null;          // { m, t } kartu yang sedang dibuka di viewer
  let viewFresh = new Set();   // tier yang baru didapat saat viewer dibuka dari album (ditandai di tangga tier)
  let switching = false;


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
    if (kit.combining || !kit.viewing || kit.viewing.m.guest) return;
    const t = TIERS.find(x => x.id === i.dataset.t);
    if (!t || t === kit.viewing.t) return;
    if (!countOf(kit.viewing.m.id, tierIndex(t.id))) {
      snd('locked');
      i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake');
      return;
    }
    switchTier(kit.viewing.m, t);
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
    clearTimeout(kit.revealTimer);
    vWrap.innerHTML = '';
    const c = m.guest ? makeSpecial(m) : makeCard(m, t, true);
    vWrap.appendChild(c);
    vTitle.textContent = opts.title || (opts.reveal ? (opts.isNew ? 'NEW CARD!' : `DUPLICATE ×${opts.n}`) : '');
    vInfo.innerHTML = m.guest
      ? `<b>${m.name}</b><span>${m.caption || (m.trainee ? 'JKT48' : 'Guest')}</span><em class="chip t-${t.id.toLowerCase()}">${m.label} · ${m.trainee ? 'Trainee' : 'Special'}</em>`
      : `<b>${m.name}</b><span>Team ${m.team}</span><em class="chip t-${t.id.toLowerCase()}">${t.id} · ${t.name}</em><span class="cv-ladder">${TIERS.map((x, k) => '<i data-t="' + x.id + '" class="' + (countOf(m.id, k) ? 'on' : '') + (x.id === t.id ? ' cur' : '') + (viewFresh.has(x.id) && x.id !== t.id ? ' nw' : '') + '">' + x.id + '</i>').join('')}</span>`;
    V.classList.add('show');
    kit.viewing = { m, t };
    // Kartu spesial (trainee / other) tidak punya belakang -> tidak bisa di-flip.
    vHint.style.display = m.guest ? 'none' : '';
    if (!m.guest) c.addEventListener('click', () => { snd('flip'); c.classList.toggle('flipped'); });

    const k = keyOf(m, t);
    if (kit.store[k] && kit.store[k].fresh) { kit.store[k].fresh = false; persist(); refreshBadge(); }

    drawActions(m, t);

    if (opts.reveal) {
      c.classList.add('flipped');
      kit.revealTimer = setTimeout(() => { c.classList.remove('flipped'); burst(t); sfx(t); }, 650);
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
        kit.playCombine(m, ti);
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
  function refreshAll() { renderProgress(); if (kit.sheetOpen()) kit.renderMemberSheet(false); if (screenOpen()) { renderTabs(); renderRow(false); } window.dispatchEvent(new CustomEvent('cards:change')); }

  let vClearT = 0;
  function closeViewer() {
    clearTimeout(kit.revealTimer);
    if (!viewerOpen()) return;
    V.classList.remove('show');
    kit.viewing = null; viewFresh = new Set();
    if (kit.sheetOpen()) kit.renderMemberSheet(false);
    const w = vWrap; clearTimeout(vClearT);
    vClearT = setTimeout(() => { if (!viewerOpen()) w.innerHTML = ''; }, 420);
    if (screenOpen()) { renderTabs(); renderRow(false); renderProgress(); }
  }
  V.addEventListener('click', (e) => {
    if (e.target.closest('.cv-close')) closeViewer();
    else if (e.target === V || e.target.classList.contains('cv-stage')) { snd('close'); closeViewer(); }
  });

  function reveal(drop, force) {
    if (!drop) return;
    const results = $('results');
    if (!force && !(results && results.classList.contains('show'))) return;
    openViewer(drop.m, drop.t, { reveal: true, isNew: drop.isNew, n: drop.n });
  }

  Object.assign(kit, { V, vTitle, vWrap, viewerOpen });
})();
