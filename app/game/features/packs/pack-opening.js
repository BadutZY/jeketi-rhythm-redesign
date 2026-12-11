/* ==========================================================================
   PACK OPENING
   --------------------------------------------------------------------------
   Layar pembukaan pack: pack 3D, sobek, kartu keluar satu per satu dan ringkasan.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PacksKit || (window.PacksKit = {});
  const {
    STARTER_KEY, PACKS, BURST, snd, wait, roll, buzz, clamp01, clamp, lerp, rnd, easeIn, easeOutBack,
    easeInOutCubic, PARTY, makeFx
  } = kit;
  Object.assign(kit, { open });

  function clipShapes() {
    const N = 24, M = 40, tear = [], topEdge = [], bottomEdge = [];
    for (let i = 0; i <= N; i++) tear.push([i / N * 100, 15 + (i % 2 ? 1.8 : -1.4) + (Math.random() - .5) * 2]);
    for (let i = 0; i <= M; i++) { topEdge.push([i / M * 100, i % 2 ? 1.6 : 0]); bottomEdge.push([i / M * 100, i % 2 ? 98.4 : 100]); }
    const poly = (pts) => 'polygon(' + pts.map(p => `${p[0].toFixed(2)}% ${p[1].toFixed(2)}%`).join(',') + ')';
    const up = tear.map(([x, y]) => [x, y - 1.4]), down = tear.map(([x, y]) => [x, y + 1.4]);
    return {
      top: poly(topEdge.concat(tear.slice().reverse())),
      body: poly(tear.concat(bottomEdge.slice().reverse())),
      frayBelow: poly(tear.concat(down.slice().reverse())),
      frayAbove: poly(up.concat(tear.slice().reverse())),
    };
  }

  let busy = false;

  function open(id = 'starter') {
    const pack = PACKS[id];
    if (!pack || busy || !window.Cards) return null;
    busy = true;
    if (typeof stopPreview === 'function') stopPreview();

    const drops = roll(pack, id);
    if (window.Shop && id !== 'starter') Shop.noteResult(drops.some(d => d.t.id === 'A' || d.t.id === 'S' || d.t.id === 'SS'));
    if (id === 'starter') { try { localStorage.setItem(STARTER_KEY, '1'); } catch (e) {  } }
    const n = drops.length;

    const art =
      '<div class="pk-art">' +
        '<div class="pk-brand">JEKETI RHYTHM</div>' +
        `<div class="pk-center"><div class="pk-emblem">${Icon.svg(pack.emblem)}</div><div class="pk-name">${pack.name}</div><div class="pk-count">${n} cards</div></div>` +
        '<div class="pk-foot">BOOSTER PACK</div>' +
        '<i class="pk-puff"></i><i class="pk-wrinkle"></i><i class="pk-holo"></i><i class="pk-foil"></i><i class="pk-glint"></i>' +
        '<i class="pk-crimp"></i><i class="pk-crimp b"></i>' +
      '</div>';

    const ov = document.createElement('div');
    ov.id = 'pack-overlay';
    ov.dataset.phase = 'idle';
    ov.style.setProperty('--p1', pack.p1);
    ov.style.setProperty('--p2', pack.p2);
    ov.style.setProperty('--accent', pack.accent);
    ov.innerHTML =
      '<div class="pk-bg"></div>' +
      '<div class="pk-rays"></div>' +
      '<button class="pk-skip" type="button">Skip</button>' +
      `<div class="pk-head"><h2>${pack.greeting || pack.name}</h2><p>${pack.sub || ''}</p></div>` +
      '<div class="pk-stage">' +
        '<div class="pk-grid"><i class="pk-aura"></i><i class="pk-floor"></i>' +
          '<div class="pk-float"><div class="pk-tilt">' +
            `<div class="pk-pack" role="button" tabindex="0" aria-label="Rip open ${pack.name}">` +
              `<div class="pk-body">${art}</div>` +
              '<div class="pk-fray"><i></i></div><i class="pk-leak"></i><i class="pk-spark"></i>' +
              `<div class="pk-flap r"><div class="pk-part">${art}<i class="pk-fray-u"></i><i class="pk-bend"></i></div></div>` +
              `<div class="pk-flap l"><div class="pk-part">${art}<i class="pk-fray-u"></i><i class="pk-bend"></i></div></div>` +
              '<div class="pk-guide"><i></i></div>' +
            '</div>' +
          '</div></div>' +
          '<i class="pk-light"></i><i class="pk-beam"></i>' +
          '<div class="pk-deck"></div></div>' +
        '<div class="pk-info"></div>' +
        '<div class="pk-hint">Swipe across the pack to rip it open!</div>' +
        '<button class="pk-done" type="button">Collect</button>' +
      '</div>' +
      `<div class="pk-row">${'<div class="pk-slot"></div>'.repeat(n)}</div>` +
      '<canvas class="pk-canvas"></canvas><div class="pk-flash"></div>';
    document.body.appendChild(ov);

    const $ = (s) => ov.querySelector(s);
    const packEl = $('.pk-pack'), tiltEl = $('.pk-tilt'), deckEl = $('.pk-deck'), infoEl = $('.pk-info'), hintEl = $('.pk-hint'),
          headTitle = $('.pk-head h2'), headSub = $('.pk-head p'), flashEl = $('.pk-flash'), auraEl = $('.pk-aura'),
          stageEl = $('.pk-stage'), rowEl = $('.pk-row'), gridEl = $('.pk-grid'), raysEl = $('.pk-rays');
    const slots = Array.from(ov.querySelectorAll('.pk-slot'));
    slots.forEach((sl, i) => { sl.style.setProperty('--k', i); sl.dataset.tier = drops[i].t.id.toLowerCase(); sl.dataset.label = drops[i].isNew ? 'NEW' : '×' + drops[i].n; if (drops[i].isNew) sl.dataset.new = '1'; });
    const shapes = clipShapes();
    ov.querySelectorAll('.pk-part').forEach(el => { el.style.clipPath = shapes.top; });
    $('.pk-body').style.clipPath = shapes.body;
    $('.pk-fray i').style.clipPath = shapes.frayBelow;
    ov.querySelectorAll('.pk-fray-u').forEach(el => { el.style.clipPath = shapes.frayAbove; });
    Cards.enableTilt(ov);

    const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const anim = (el, frames, opts) => (!calm && el && el.animate ? el.animate(frames, opts) : null);
    const fx = makeFx($('.pk-canvas'), calm);
    fx.accent = pack.accent;
    const onResize = () => fx.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    let phase = 'idle', idx = 0, closed = false, p = 0, lastStep = 0, drag = null, bob = null;
    const cards = [];
    const setPhase = (v) => { phase = v; ov.dataset.phase = v; };
    const tierIdx = (d) => Cards.TIERS.indexOf(d.t);

    // ---- kemiringan 3D pack (mengikuti pointer; kalau tidak ada pointer, bergoyang sendiri) ----
    let rx = 0, ry = 0, trx = 0, tryy = 0, pointerAt = -1e9, lastHx = -1, lastHy = -1;
    ov.addEventListener('pointermove', (e) => {
      if (phase !== 'idle' || drag || e.pointerType === 'touch') return;
      const r = gridEl.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / (r.width * 1.1);
      const y = (e.clientY - (r.top + r.height / 2)) / (r.height * 1.1);
      tryy = clamp(x, -1, 1) * 15;
      trx = clamp(-y, -1, 1) * 13;
      pointerAt = performance.now();
    });
    fx.hook = (dt, now) => {
      const live = phase === 'idle' && !drag;
      if (live && now - pointerAt > 1800) {
        const t = now / 1000;
        tryy = Math.sin(t * 1.1) * 9;
        trx = Math.cos(t * .85) * 6;
      }
      if (!live) { trx = 0; tryy = 0; }
      const k = 1 - Math.pow(.0009, dt);
      rx = lerp(rx, trx, k); ry = lerp(ry, tryy, k);
      if (Math.abs(rx) + Math.abs(ry) > .02) tiltEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      else if (tiltEl.style.transform) tiltEl.style.transform = '';
      if (live) {
        const nx = Math.round(50 + ry * 3.2), ny = Math.round(34 - rx * 3.2);
        if (nx !== lastHx || ny !== lastHy) { lastHx = nx; lastHy = ny; packEl.style.setProperty('--hx', nx + '%'); packEl.style.setProperty('--hy', ny + '%'); }
      }
    };
    fx.start();

    setTimeout(() => {
      if (closed) return;
      snd('thump');
      const r = gridEl.getBoundingClientRect();
      fx.dust(r.left + r.width / 2, r.bottom - r.height * .02, 16, r.width * .55);
      fx.ring(r.left + r.width / 2, r.bottom - r.height * .02, pack.accent, { r1: r.width * .95, w: 3, max: .7, sq: .24 });
      anim(stageEl, [{ scale: '1' }, { scale: '1.012' }, { scale: '1' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }, 570);

    // ---- efek bantu ----
    const HYPE = { C: 0, B: 170, A: 680, S: 980, SS: 1300 }; // lama "menahan napas" sebelum kartu dibalik
    const SHOUT = { A: 'RARE!', S: 'SUPER RARE!', SS: 'LEGENDARY!' };
    const halo = document.createElement('i'), sun = document.createElement('i'), dim = document.createElement('i'), aurora = document.createElement('i');
    halo.className = 'pk-halo'; sun.className = 'pk-sun'; dim.className = 'pk-dim'; aurora.className = 'pk-aurora';
    deckEl.parentNode.insertBefore(sun, deckEl);
    deckEl.parentNode.insertBefore(halo, deckEl);
    deckEl.parentNode.insertBefore(aurora, deckEl);
    ov.insertBefore(dim, ov.firstChild);
    let glows = [];
    const clearGlows = () => { glows.forEach(a => a.cancel()); glows = []; };
    const keep = (a) => { if (a) glows.push(a); };

    function punch(power) {
      anim(stageEl, [{ scale: '1' }, { scale: String(1 + .034 * power), offset: .22 }, { scale: '1' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    function quake(big) {
      [stageEl, rowEl].forEach(el => {
        el.classList.remove('quake', 'quake-big');
        void el.offsetWidth;
        el.classList.add(big ? 'quake-big' : 'quake');
        setTimeout(() => el.classList.remove('quake', 'quake-big'), 600);
      });
    }
    function flash() { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }

    function fadeGlows() {
      const was = [halo, sun, dim, aurora].map(el => [el, getComputedStyle(el).opacity]);
      clearGlows();
      was.forEach(([el, o]) => anim(el, [{ opacity: o }, { opacity: 0 }], { duration: 480, easing: 'ease-out' }));
    }

    async function charge(c, d) {
      clearGlows();
      const ti = tierIdx(d), ms = calm ? 0 : HYPE[d.t.id], col = BURST[d.t.id][0];
      [halo, sun, aurora].forEach(el => el.style.setProperty('--hc', col));
      if (!ms) return;
      fx.energy = Math.min(1, .35 + ti * .22);
      keep(anim(aurora, [{ opacity: 0, scale: '.6', rotate: '0deg' }, { opacity: ti >= 2 ? 1 : .75, scale: '1', rotate: '160deg' }], { duration: ms + 260, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }));
      keep(anim(halo, [{ opacity: 0, scale: '0.5' }, { opacity: ti >= 2 ? 1 : .6, scale: '1.15' }], { duration: ms, easing: 'ease-in', fill: 'forwards' }));
      if (ms >= 340) keep(anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in', fill: 'forwards' }));
      // detak jantung + getaran yang makin kuat menjelang kartu dibalik
      const steps = Math.max(10, Math.round(ms / 36)), fr = [];
      for (let i = 0; i <= steps; i++) {
        const k = i / steps, side = i % 2 ? 1 : -1;
        const beat = Math.pow(Math.max(0, Math.sin(k * Math.PI * (2 + ti))), 3);
        fr.push({
          offset: k,
          translate: (i < steps ? side * 5 * k * k : 0).toFixed(2) + 'px ' + (-10 * k).toFixed(2) + 'px',
          rotate: (i < steps ? side * 1.7 * k * k : 0).toFixed(2) + 'deg',
          scale: (1 + .03 * k + .045 * beat * k).toFixed(4),
        });
      }
      anim(c, fr, { duration: ms, easing: 'linear' });
      // sparks naik dari kartu selagi menahan napas
      const t0 = performance.now();
      const rise = (now) => {
        if (closed || now - t0 > ms) return;
        const r = c.getBoundingClientRect();
        fx.spark(r.left + r.width * rnd(.1, .9), r.bottom - r.height * .05, 1 + ti, [col, '#ffffff'], { speed: 120 + ti * 40, angle: -Math.PI / 2, spread: .7, grav: -40, size: 5, life: .9 });
        requestAnimationFrame(rise);
      };
      requestAnimationFrame(rise);
      if (ms >= 500) snd('mergeCharge', ms / 1000, clamp(ti, 1, 3));
      else snd('shake', 1);
      await wait(ms);
    }

    function impact(c, d) {
      const t = d.t.id, big = !!SHOUT[t], col = BURST[t][0];
      anim(c, [{ scale: '1.1' }, { scale: big ? '1.22' : '1.15', offset: 0.3 }, { scale: '0.985', offset: 0.68 }, { scale: '1' }], { duration: 640, easing: 'cubic-bezier(.3,0,.2,1)' });
      clearGlows();
      keep(anim(halo, [{ opacity: 1, scale: '1.5' }, { opacity: 0.6, scale: '1.05' }], { duration: 900, easing: 'ease-out', fill: 'forwards' }));
      keep(anim(aurora, [{ opacity: big ? 1 : .6, scale: '1', rotate: '160deg' }, { opacity: big ? .8 : .4, scale: '1.1', rotate: '260deg' }], { duration: 1600, easing: 'ease-out', fill: 'forwards' }));
      if (!big) return;
      keep(anim(dim, [{ opacity: 1 }, { opacity: 0.7 }], { duration: 600, fill: 'forwards' }));
      keep(anim(sun, [{ opacity: 0, scale: '0.3' }, { opacity: 1, scale: '1' }], { duration: 700, easing: 'cubic-bezier(.2, 1.15, .4, 1)', fill: 'forwards' }));
      keep(anim(sun, [{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 16000, iterations: Infinity }));
      if (calm) return;
      const r = c.getBoundingClientRect(), tag = document.createElement('div');
      tag.className = 'pk-shout';
      tag.textContent = SHOUT[t];
      tag.style.setProperty('--hc', col);
      tag.style.left = (r.left + r.width / 2) + 'px';
      tag.style.top = (r.top + r.height * 0.84) + 'px';
      ov.appendChild(tag);
      tag.animate([
        { opacity: 0, scale: '2.6', rotate: '-12deg' },
        { opacity: 1, scale: '0.92', rotate: '-5deg', offset: 0.18 },
        { opacity: 1, scale: '1', rotate: '-6deg', offset: 0.28 },
        { opacity: 1, scale: '1.05', rotate: '-6deg', offset: 0.86 },
        { opacity: 0, scale: '1.18', rotate: '-6deg' },
      ], { duration: 1500, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).onfinish = () => tag.remove();
    }

    function tween(from, to, dur, ease, fn) {
      return new Promise(res => {
        const t0 = performance.now();
        const step = (now) => {
          if (closed) return res();
          const k = Math.min(1, (now - t0) / dur);
          fn(from + (to - from) * ease(k));
          if (k < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
    }

    function applyP(v, tilt = 0) {
      p = v;
      packEl.style.setProperty('--p', v.toFixed(4));
      raysEl.style.opacity = (v * .8).toFixed(3);
      auraEl.style.opacity = (.3 + v * .7).toFixed(3);
      auraEl.style.transform = `scale(${(.92 + v * .6).toFixed(3)})`;
      fx.energy = v;
      const j = v * v * 5;
      packEl.style.setProperty('--jx', ((Math.random() - .5) * j).toFixed(1) + 'px');
      packEl.style.setProperty('--jy', ((Math.random() - .5) * j).toFixed(1) + 'px');
      packEl.style.setProperty('--rot', tilt.toFixed(2) + 'deg');
      packEl.style.setProperty('--hx', (100 - v * 100).toFixed(0) + '%');
      packEl.style.setProperty('--hy', (30 + v * 20).toFixed(0) + '%');
      while (v - lastStep >= .04) {
        lastStep += .04;
        snd('tear', lastStep);
        buzz(5);
        const r = packEl.getBoundingClientRect();
        const tx = r.left + lastStep * r.width, ty = r.top + r.height * .15;
        fx.spark(tx, ty, 3, [pack.accent, '#ffffff'], { speed: 260, angle: -Math.PI / 2, spread: 2.2, size: 5, life: .7 });
        if (Math.round(lastStep / .04) % 3 === 0) fx.confetti(tx, ty, 1, [pack.accent, '#ffffff'], { speed: 160, angle: -Math.PI / 2, spread: 1.6 });
      }
      if (v < lastStep - .08) lastStep = Math.floor(v / .04) * .04;
    }

    async function springBack() {
      setPhase('snapping');
      const from = p;
      await tween(from, 0, 360, easeOutBack, (v) => applyP(Math.max(0, v)));
      applyP(0);
      raysEl.style.opacity = '';
      auraEl.style.opacity = '';
      auraEl.style.transform = '';
      packEl.classList.remove('grab');
      gridEl.classList.remove('holding');
      auraEl.classList.remove('charging');
      fx.energy = 0;
      lastStep = 0;
      setPhase('idle');
    }

    async function finishTear(auto) {
      setPhase('opening');
      hintEl.textContent = '';
      packEl.classList.add('grab');
      gridEl.classList.add('holding');
      auraEl.classList.add('charging');
      const from = p;
      if (auto) { snd('shake', 1); await wait(90); }
      await tween(from, 1, auto ? 520 : Math.max(120, (1 - from) * 420), easeIn, (v) => applyP(v, 4 * v));
      applyP(1);
      completeRip();
    }

    async function completeRip() {
      packEl.classList.remove('grab');
      packEl.classList.add('torn');
      ov.classList.add('open');
      snd('rip');
      buzz([25, 30, 90]);
      flash();
      punch(1.3);
      quake(true);
      fx.energy = 1;
      const r = gridEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .15, my = r.top + r.height * .5;
      fx.ring(cx, cy, '#ffffff', { r1: r.width * 1.5, w: 8, max: .7 });
      fx.ring(cx, my, pack.accent, { r1: r.width * 2.3, w: 5, max: 1.05, delay: .06 });
      fx.spark(cx, cy, 90, [pack.accent, '#ffffff'].concat(PARTY.slice(0, 3)), { speed: 640, angle: -Math.PI / 2, spread: Math.PI * 1.3, size: 8, life: 1.1 });
      fx.confetti(cx, cy, 34, PARTY.concat([pack.accent]), { speed: 560, angle: -Math.PI / 2, spread: Math.PI * 1.1 });
      await wait(190);
      if (closed) return;
      snd('whoosh');
      drops.forEach((d, i) => {
        const c = Cards.makeCard(d.m, d.t, true);
        c.classList.add('pk-deckcard', 'flipped');
        c.style.setProperty('--k', i);
        c.style.zIndex = n - i;
        deckEl.appendChild(c);
        cards.push(c);
        // kartu menyembur keluar dalam kipas, lalu merapat jadi satu tumpukan
        const mid = i - (n - 1) / 2;
        anim(c, [
          { translate: '0 62%', rotate: '0deg', scale: '.78', opacity: 0 },
          { translate: `${(mid * 27).toFixed(1)}% -26%`, rotate: `${(mid * 9).toFixed(1)}deg`, scale: '1.04', opacity: 1, offset: .5, easing: 'cubic-bezier(.35,0,.2,1)' },
          { translate: '0 0', rotate: '0deg', scale: '1', opacity: 1 },
        ], { duration: 1100, delay: (n - 1 - i) * 85, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
      await wait(720 + n * 70);
      if (closed) return;
      packEl.style.display = 'none';
      fx.energy = .35;
      setPhase('ready');
      hintEl.textContent = 'Tap to reveal your first card';
    }

    packEl.addEventListener('pointerdown', (e) => {
      if (phase !== 'idle') return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: 0, w: packEl.getBoundingClientRect().width };
      try { packEl.setPointerCapture(e.pointerId); } catch (err) {  }
      packEl.classList.add('grab');
      gridEl.classList.add('holding');
      auraEl.classList.add('charging');
      hintEl.textContent = 'Keep going!';
      snd('shake', 0);
    });
    packEl.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id || phase !== 'idle') return;
      const dx = e.clientX - drag.x0;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(e.clientY - drag.y0));
      const v = clamp01(dx / (drag.w * .82));
      applyP(v, Math.max(-3, Math.min(8, dx / drag.w * 6)));
      if (v >= 1) { drag = null; finishTear(false); }
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const tap = drag.moved < 10 && performance.now() - drag.t0 < 450;
      drag = null;
      if (phase !== 'idle') return;
      if (tap) finishTear(true);
      else if (p >= .5) finishTear(false);
      else { hintEl.textContent = 'Swipe across the pack to rip it open!'; springBack(); }
    };
    packEl.addEventListener('pointerup', release);
    packEl.addEventListener('pointercancel', release);

    function celebrate(c, d, last) {
      const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const ti = tierIdx(d), cols = BURST[d.t.id], k = [1, 1.25, 1.8, 2.4, 3.2][ti];
      fx.ring(cx, cy, cols[0], { r1: r.width * (1.1 + ti * .3), w: 6, max: .75 });
      if (ti >= 1) fx.ring(cx, cy, '#ffffff', { r1: r.width * (1.7 + ti * .4), w: 3, max: .95, delay: .05 });
      if (ti >= 2) fx.ring(cx, cy, cols[0], { r1: r.width * (2.5 + ti * .4), w: 4, max: 1.2, delay: .12 });
      fx.spark(cx, cy, 24 * k, cols.concat('#ffffff'), { speed: 280 + ti * 80, size: 6 + ti, life: 1 });
      fx.confetti(cx, cy, (6 + idx * 1.5) * k, cols.concat(PARTY.slice(0, 3)), { speed: 360 + ti * 90, grav: 520 });
      if (ti >= 2) fx.stars(cx, cy, 8 + ti * 4, cols, r.width * .85, 14 + ti * 2);
      snd('pull', idx, ti);
      buzz(ti >= 3 ? [20, 20, 60] : 14 + idx * 5);
      punch(.55 + ti * .3);
      if (ti >= 2 || last) quake(ti >= 3 || last);
      if (d.isNew) setTimeout(() => snd('slam'), 150);
      if (last) { flash(); fx.confetti(cx, cy, 20, PARTY, { speed: 640 }); }
    }

    async function revealTop() {
      const d = drops[idx], c = cards[idx], last = idx === n - 1, col = BURST[d.t.id][0];
      setPhase('revealing');
      hintEl.textContent = '';
      c.classList.add('lift');
      await wait(300);
      if (closed) return;
      await charge(c, d);
      if (closed) return;
      c.classList.remove('flipped');
      snd('flip');
      const swell = anim(c, [{ scale: '1' }, { scale: '1.1' }], { duration: 430, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
      await wait(430);
      if (closed) return;
      celebrate(c, d, last);
      impact(c, d);
      if (swell) swell.cancel();
      infoEl.innerHTML = `<div class="pk-plate" style="--tc:${col}"><b>${d.m.name}</b><span>Team ${d.m.team}</span>` +
        (d.isNew ? '<em>NEW</em>' : `<em class="dup">×${d.n}</em>`) + '</div>';
      await wait(300);
      if (closed) return;
      bob = anim(c, [{ translate: '0 0' }, { translate: '0 -1.8%' }, { translate: '0 0' }], { duration: 2600, iterations: Infinity, easing: 'ease-in-out' });
      fx.energy = .35;
      setPhase('revealed');
      hintEl.textContent = idx === n - 1 ? 'Tap to collect your cards' : 'Tap to keep it';
    }

    // kartu terbang ke slot: lintasan lengkung, bergerak halus dari kecepatan awal sampai mendarat
    function flyFrames(dx, dy, s0, arc, tilt, N) {
      const fr = [];
      for (let i = 0; i <= N; i++) {
        const k = i / N, e = easeInOutCubic(k), b = Math.sin(Math.PI * e);
        fr.push({
          offset: k,
          translate: `${lerp(dx, 0, e).toFixed(2)}px ${(lerp(dy, 0, e) - b * arc).toFixed(2)}px`,
          scale: (lerp(s0, 1, e) * (1 + .1 * b)).toFixed(4),
          rotate: (b * tilt).toFixed(2) + 'deg',
        });
      }
      fr[N].translate = '0px 0px'; fr[N].scale = '1'; fr[N].rotate = '0deg';
      return fr;
    }

    function trail(c, ms, col) {
      if (calm) return;
      const t0 = performance.now();
      const step = (now) => {
        if (closed || now - t0 > ms) return;
        const r = c.getBoundingClientRect();
        fx.spark(r.left + r.width / 2, r.top + r.height / 2, 2, [col, '#ffffff'], { speed: 70, life: .55, size: 5, grav: 0, drag: .9 });
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    function sendCard() {
      const c = cards[idx], slot = slots[idx], d = drops[idx], col = BURST[d.t.id][0];
      infoEl.innerHTML = '';
      const first = c.getBoundingClientRect();
      if (bob) { bob.cancel(); bob = null; }
      c.classList.remove('pk-deckcard', 'lift');
      c.style.zIndex = '';
      slot.appendChild(c);
      const last = c.getBoundingClientRect();
      const dx = (first.left + first.width / 2) - (last.left + last.width / 2);
      const dy = (first.top + first.height / 2) - (last.top + last.height / 2);
      const DUR = 720;
      anim(c, flyFrames(dx, dy, first.width / last.width, Math.min(130, Math.abs(dy) * .35 + 50), dx > 0 ? -7 : 7, 18), { duration: DUR, easing: 'linear' });
      fadeGlows();
      trail(c, DUR, col);
      snd('deal');
      const i = idx;
      setTimeout(() => {
        if (closed) return;
        slot.classList.add('landed');
        const r = slot.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        fx.ring(cx, cy, col, { r1: r.width * 1.2, w: 3, max: .6 });
        fx.spark(cx, cy, 10, [col, '#ffffff'], { speed: 160, size: 5, life: .7 });
      }, DUR - 80);
      anim(slot, [{ scale: '1' }, { scale: '1.15', offset: 0.4 }, { scale: '0.96', offset: 0.72 }, { scale: '1' }], { delay: DUR - 220, duration: 420, easing: 'cubic-bezier(.3,0,.2,1)' });
      idx++;
      cards.slice(idx).forEach((cc, j) => cc.style.setProperty('--k', j));
      return i;
    }

    async function sendTop() {
      setPhase('flying');
      hintEl.textContent = '';
      sendCard();
      await wait(560);
      if (closed) return;
      if (idx < n) { setPhase('ready'); hintEl.textContent = `Tap to reveal card ${idx + 1} of ${n}`; }
      else { await wait(220); if (!closed) finish(); }
    }

    async function skipAll() {
      if (phase !== 'ready' && phase !== 'revealed') return;
      setPhase('flying');
      hintEl.textContent = '';
      while (idx < n) {
        if (closed) return;
        const c = cards[idx];
        if (c.classList.contains('flipped')) { c.classList.remove('flipped'); snd('flip'); await wait(240); }
        sendCard();
        await wait(150);
      }
      await wait(620);
      if (!closed) finish();
    }

    function finish() {
      if (closed) return;
      setPhase('done');
      headTitle.textContent = 'Added to My Cards!';
      const tally = {};
      drops.forEach(d => { tally[d.t.id] = (tally[d.t.id] || 0) + 1; });
      const newCount = drops.filter(d => d.isNew).length;
      headSub.innerHTML = Object.keys(tally)
        .sort((a, b) => Cards.TIERS.findIndex(x => x.id === b) - Cards.TIERS.findIndex(x => x.id === a))
        .map(t => `<span class="pk-chip" data-t="${t}">${t} ×${tally[t]}</span>`).join('') +
        (newCount ? `<span class="pk-chip new">${newCount} NEW</span>` : '');
      snd('fanfare');
      fadeGlows();
      fx.energy = .7;
      // gelombang kemenangan di deretan kartu
      slots.forEach((sl, i) => anim(sl, [{ translate: '0 0', rotate: '0deg' }, { translate: '0 -34px', rotate: (i - (n - 1) / 2) * 3 + 'deg', offset: 0.45 }, { translate: '0 0', rotate: '0deg' }], { delay: 160 + i * 90, duration: 700, easing: 'cubic-bezier(.35, 0, .3, 1)' }));
      slots.forEach((sl, i) => setTimeout(() => {
        if (closed) return;
        const r = sl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, col = BURST[drops[i].t.id];
        fx.ring(cx, cy, col[0], { r1: r.width * 1.5, w: 3, max: .7 });
        fx.stars(cx, cy, 3 + tierIdx(drops[i]) * 2, col, r.width * .6, 12);
      }, 240 + i * 90));
      flash();
      quake(true);
      buzz([30, 40, 30, 40, 100]);
      const W = window.innerWidth, H = window.innerHeight;
      [0, 180, 360].forEach((dl) => setTimeout(() => {
        if (closed) return;
        const cols = PARTY.concat([pack.accent]);
        fx.confetti(W * .06, H, 26, cols, { speed: 1000, angle: -Math.PI / 2 + .45, spread: .9, grav: 620, life: 2.6 });
        fx.confetti(W * .94, H, 26, cols, { speed: 1000, angle: -Math.PI / 2 - .45, spread: .9, grav: 620, life: 2.6 });
        fx.spark(W * .06, H, 12, cols, { speed: 800, angle: -Math.PI / 2 + .45, spread: .9, life: 1.2 });
        fx.spark(W * .94, H, 12, cols, { speed: 800, angle: -Math.PI / 2 - .45, spread: .9, life: 1.2 });
        snd('pop');
        buzz(12);
      }, dl + 120));
    }

    function close() {
      if (closed) return;
      closed = true;
      window.removeEventListener('keydown', onKey, true);
      ov.style.pointerEvents = 'none';
      // kartu meluncur satu per satu menuju tombol MY CARDS, baru layar memudar
      const goal = document.getElementById('my-cards-btn');
      const gr = goal && goal.getBoundingClientRect();
      const full = !calm && phase === 'done';
      if (full) {
        slots.forEach((sl, i) => {
          const r = sl.getBoundingClientRect();
          const x = gr && gr.width ? gr.left + gr.width / 2 - (r.left + r.width / 2) : 0;
          const y = gr && gr.width ? gr.top + gr.height / 2 - (r.top + r.height / 2) : window.innerHeight * 0.5;
          const fr = [], N = 14;
          for (let j = 0; j <= N; j++) {
            const k = j / N, fly = k < .22 ? 0 : easeInOutCubic((k - .22) / .78);
            const pre = k < .22 ? Math.sin(k / .22 * Math.PI / 2) : 1;
            fr.push({
              offset: k,
              translate: `${(x * fly).toFixed(1)}px ${(y * fly - 26 * pre * (1 - fly)).toFixed(1)}px`,
              scale: (k < .22 ? lerp(1, 1.08, pre) : lerp(1.08, .15, fly)).toFixed(4),
              rotate: (k < .22 ? lerp(0, -4, pre) : lerp(-4, 24, fly)).toFixed(1) + 'deg',
              opacity: k < .8 ? 1 : (1 - (k - .8) / .2).toFixed(3),
            });
          }
          anim(sl, fr, { delay: i * 65, duration: 620, easing: 'linear', fill: 'forwards' });
        });
      }
      const hold = full ? 420 + n * 65 : 0;
      setTimeout(() => ov.classList.add('out'), hold);
      setTimeout(() => { fx.stop(); window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onResize); ov.remove(); }, hold + 420);
      busy = false;
      if (id === 'starter' && typeof setPreviewHold === 'function') setPreviewHold(false);
      const b = document.getElementById('my-cards-btn');
      if (b) { b.classList.add('attn'); setTimeout(() => b.classList.remove('attn'), 5200); }
      window.dispatchEvent(new CustomEvent('packs:closed', { detail: { pack: id, drops } }));
    }

    function advance() {
      if (phase === 'ready') revealTop();
      else if (phase === 'revealed') sendTop();
    }

    function onKey(e) {
      if (!ov.isConnected || !['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        if (phase === 'done') close();
        else if (phase === 'idle') finishTear(true);
        else advance();
      }
    }
    window.addEventListener('keydown', onKey, true);

    ov.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (phase === 'ready' || phase === 'revealed') fx.ring(e.clientX, e.clientY, '#ffffff', { r0: 4, r1: 54, w: 2.5, max: .45 });
      advance();
    });
    $('.pk-skip').addEventListener('click', skipAll);
    $('.pk-done').addEventListener('click', close);

    // Opsi "Skip Pack Animation" (Option): langsung tampilkan semua kartu tanpa sobek / reveal satu per satu.
    let skipOn = false;
    try { skipOn = JSON.parse(localStorage.getItem('jeketi.options') || '{}').skipPack === true; } catch (e) {  }
    if (skipOn) {
      setPhase('flying');
      ov.classList.add('open', 'instant');
      packEl.style.display = 'none';
      hintEl.textContent = '';
      idx = n;
      drops.forEach((d, i) => {
        const c = Cards.makeCard(d.m, d.t, true);
        c.classList.add('pk-instant');
        c.style.setProperty('--k', i);
        slots[i].appendChild(c);
        cards.push(c);
        setTimeout(() => { if (!closed) { snd('deal', i, Cards.TIERS.indexOf(d.t)); slots[i].classList.add('landed'); } }, 160 + i * 110);
      });
      setTimeout(() => { if (!closed) finish(); }, 260 + n * 110);
    }

    return drops;
  }
})();
