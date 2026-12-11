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
  function pulse() {
    if (!hud || !cheer) return;
    const now = performance.now();
    if (now - lastPulse < (cheer.lite ? 450 : 130)) return;
    lastPulse = now;
    pulseEl(hud.querySelector('.pos-c'), cheer.lite ? 1.1 : 1.2);
  }
})();
