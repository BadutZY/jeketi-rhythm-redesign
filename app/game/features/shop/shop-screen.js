/* ==========================================================================
   SHOP SCREEN
   --------------------------------------------------------------------------
   Layar Card Shop: daftar pack, tombol beli, modal ODDS & RULES dan tombol shop.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const {
    PITY_A, SHOP_ORDER, SALE, basePrice, priceOf, onSale, $, esc, h, snd, fmt, C, member, getOshi,
    cooldownLeft, packStatus, openPack, changed, root, refreshBadges
  } = kit;
  Object.assign(kit, { hide, renderShop, openShop });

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
  window.addEventListener('points:change', () => { if (kit.openName === 'shop') refreshPts(shop); refreshBadges(); });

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
    kit.openName = name;
  }
  function hide() {
    root.querySelectorAll('.sh-screen').forEach(el => el.classList.remove('show'));
    kit.openName = null;
    clearInterval(tick); tick = 0;
  }

  const shop = mkScreen('shop', 'CARD SHOP');
  shop.body.innerHTML = '<div class="sh-row"></div><div class="sh-foot"><button class="sh-odds" type="button">ODDS &amp; RULES</button></div>';
  const row = shop.body.querySelector('.sh-row');
  let tick = 0;
  // Esc = tombol BACK / tutup modal. Tanpa ini Esc di Card Shop hanya ditelan handler global (lane-input.js) tanpa efek.
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || kit.openName !== 'shop') return;
    if (document.querySelector('#pack-overlay, #tz, #card-viewer.show, #member-sheet.show, #sell-confirm, #gifts-overlay, #center-stage.show, #lineup-editor.show, #option-overlay.show')) return;
    const ms = document.querySelectorAll('.sh-modal.in'), top = ms[ms.length - 1];
    const b = top ? top.querySelector('.sh-mx') : shop.el.querySelector('.sh-back');
    if (b) { e.preventDefault(); b.click(); }
  });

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
    if (st.needsOshi) { kit.pickOshi(() => renderShop()); return; }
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
  window.addEventListener('packs:closed', () => { if (kit.openName === 'shop') renderShop(); changed(); });
  window.addEventListener('tt:ready', () => { if (kit.openName === 'shop') renderShop(); changed(); });

  function tickShop() {
    if (kit.openName !== 'shop') return;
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

  function openShop() {
    show('shop');
    renderShop();
    clearInterval(tick);
    tick = setInterval(tickShop, 1000);
  }
  const sb = $('shop-btn');
  if (sb) sb.addEventListener('click', openShop);
})();