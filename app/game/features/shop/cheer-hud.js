/* ==========================================================================
   CHEER HUD
   --------------------------------------------------------------------------
   Kartu lineup yang bersorak di samping lintasan saat bermain, serta strip
   kartu dan center di layar hasil.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.ShopKit || (window.ShopKit = {});
  const { h, bestT, mkCard } = kit;
  Object.assign(kit, { showHud, hideHud, setCheerPaused, fillStrips, fillStripFrom, fillCenter, pulse });

  // Satu instance per pemain (mode 2 pemain memakai dua HUD: kiri dan kanan). Mode 1 pemain hanya memakai slot 0.
  const insts = [{ hud: null, cheer: null, lastPulse: 0 }, { hud: null, cheer: null, lastPulse: 0 }];
  let cheerPaused = false;
  function cheerCard(I, id) {
    const cheer = I.cheer;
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
  function layoutCheer(I, initial) {
    const { hud, cheer } = I;
    const ids = cheer.ids, n = ids.length, i = cheer.i;
    const want = new Map();
    want.set(ids[i], 'c');
    if (n >= 2) want.set(ids[(i + 1) % n], 'r');
    if (n >= 3) want.set(ids[(i - 1 + n) % n], 'l');
    want.forEach((pos, id) => {
      const w = cheerCard(I, id);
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
          if (c && c.lite && c === I.cheer && c.els.get(id) === w) c.els.delete(id);
        }
      }, 650);
    });
  }
  function cheerLoop(I) {
    const { hud, cheer } = I;
    if (!hud || !cheer) return;
    const tier = +document.body.dataset.tier || 0;
    if (cheer.ids.length > 1 && !cheerPaused && !document.hidden) {
      cheer.i = (cheer.i + 1) % cheer.ids.length;
      layoutCheer(I);
      pulseEl(cheerCard(I, cheer.ids[cheer.i]), cheer.lite ? 1.08 : 1.14);
      if (cheer.lite) warmAhead(I, cheer, 2);
    }
    cheer.timer = setTimeout(() => cheerLoop(I), cheer.lite ? Math.max(3000, 3800 - tier * 450) : 3800 - tier * 450);
  }
  function warmAhead(I, c, ahead) {
    const id = c.ids[(c.i + ahead) % c.ids.length];
    setTimeout(() => {
      if (I.cheer !== c || document.body.classList.contains('carousel-scrolling')) return;
      try {
        const w = cheerCard(I, id);
        w.querySelectorAll('img').forEach(im => { if (im.decode) im.decode().catch(() => {}); });
      } catch (e) {  }
    }, 900);
  }
  function cheerWarm(I, c) {
    let k = 0;
    const next = () => {
      if (I.cheer !== c || k >= c.ids.length) return;
      const w = cheerCard(I, c.ids[k++]);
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
  // slot: 0 = pemain 1 (atau satu-satunya pemain), 1 = pemain 2 (mode 2 pemain, HUD di sisi kanan)
  function showHud(r, slot) {
    const I = insts[slot || 0];
    hideHud(slot || 0);
    cheerPaused = false;
    if (!r || !r.cards.length || !window.Cards) return;
    const lite = r.cards.length > 12;
    const hud = h('div', 'card-cheer' + (lite ? ' lite' : '') + (slot ? ' vs-cheer vs-cheer-2' : (window.Versus && Versus.on() ? ' vs-cheer vs-cheer-1' : '')));
    hud.innerHTML = '<b class="cc-bonus">+' + r.bonus + '%</b>';
    I.hud = hud;
    const cheer = I.cheer = { ids: r.cards.map(c => c.id), center: r.center || null, i: 0, els: new Map(), timer: 0, lite };
    document.body.appendChild(hud);
    layoutCheer(I, true);
    cheer.timer = setTimeout(() => cheerLoop(I), 3800);
    if (lite) warmAhead(I, cheer, 2); else setTimeout(() => cheerWarm(I, cheer), 250);
  }
  // tanpa argumen = sembunyikan semua HUD
  function hideHud(slot) {
    insts.forEach((I, k) => {
      if (slot != null && slot !== k) return;
      if (I.cheer) clearTimeout(I.cheer.timer);
      if (I.hud) I.hud.remove();
      I.hud = null; I.cheer = null;
    });
  }
  function setCheerPaused(p) { cheerPaused = !!p; insts.forEach(I => { if (I.hud) I.hud.classList.toggle('paused', cheerPaused); }); }
  function fillStrips() {
    document.querySelectorAll('.eq-strip').forEach(el => {
      el.textContent = '';
      if (!kit.run || !kit.run.cards.length || !window.Cards) return;
      const row = h('div', 'eq-row');
      kit.run.cards.forEach(c => {
        const card = mkCard(c.id, bestT(c.id));
        card.style.pointerEvents = 'none';
        if (c.center) card.appendChild(h('b', 'eq-center', Icon.svg('star') + ' CENTER'));
        row.appendChild(card);
      });
      el.appendChild(h('div', 'eq-label', 'EQUIPPED CARDS <b>+' + kit.run.bonus + '%</b>'));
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
    } else if (kit.run && kit.run.center) { id = kit.run.center; }
    if (!id || !window.Cards) return;
    try {
      const card = mkCard(id, ti >= 0 ? ti : bestT(id));
      card.style.pointerEvents = 'none';
      el.appendChild(card);
      el.appendChild(h('b', 'eq-center rl-center-tag', '\u2605 CENTER'));
    } catch (e) {  }
  }
  function pulse(slot) {
    const I = insts[slot || 0];
    if (!I.hud || !I.cheer) return;
    const now = performance.now();
    if (now - I.lastPulse < (I.cheer.lite ? 450 : 130)) return;
    I.lastPulse = now;
    pulseEl(I.hud.querySelector('.pos-c'), I.cheer.lite ? 1.1 : 1.2);
  }
})();
