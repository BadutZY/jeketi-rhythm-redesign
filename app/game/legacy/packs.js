(() => {
  'use strict';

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

  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {  } };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const easeIn = (k) => k * k;
  const easeOutBack = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  const easeInOutCubic = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const PARTY = ['#ffd23f', '#ff7ab3', '#7fe0ff', '#ffffff', '#c9a0ff', '#8dff9c'];

  const rgbOf = (hex) => {
    const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0xffffff;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  // ---------------------------------------------------------------------------------------------
  // Mesin partikel canvas: spark, confetti, bintang, debu, cincin kejut, dan "mote" ambient.
  // Satu <canvas> + satu requestAnimationFrame, jadi jauh lebih halus daripada ratusan elemen DOM.
  // ---------------------------------------------------------------------------------------------
  function makeFx(cv, calm) {
    const ctx = cv.getContext('2d');
    const parts = [], rings = [], sprites = {};
    const MAX = 760;
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, alive = true;
    const api = { energy: 0, hook: null, accent: '#ffffff' };
    const q = calm ? 0.3 : 1;

    function sprite(color, soft) {
      const key = color + (soft ? 's' : 'g');
      if (sprites[key]) return sprites[key];
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const g = s.getContext('2d');
      const [r, gg, b] = rgbOf(color);
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      if (soft) {
        gr.addColorStop(0, 'rgba(255,255,255,.55)');
        gr.addColorStop(.55, 'rgba(255,255,255,.2)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
      } else {
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(.2, `rgba(${r},${gg},${b},.95)`);
        gr.addColorStop(.55, `rgba(${r},${gg},${b},.28)`);
        gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      }
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return (sprites[key] = s);
    }

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth || window.innerWidth;
      H = cv.clientHeight || window.innerHeight;
      cv.width = Math.max(1, Math.round(W * dpr));
      cv.height = Math.max(1, Math.round(H * dpr));
    }

    function add(p) { if (parts.length < MAX) parts.push(p); }
    const pick = (cols, i) => cols[i % cols.length];

    api.spark = (x, y, n, cols, o = {}) => {
      const { speed = 300, angle = 0, spread = Math.PI * 2, grav = 380, size = 7, life = 0.9, drag = 0.93 } = o;
      for (let i = 0; i < Math.round(n * q); i++) {
        const a = angle + (Math.random() - .5) * spread, sp = speed * rnd(.3, 1);
        add({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: grav, drag, t: 0, max: life * rnd(.55, 1.15), s: size * rnd(.6, 1.2), c: pick(cols, i) });
      }
    };

    api.confetti = (x, y, n, cols, o = {}) => {
      const { speed = 420, angle = 0, spread = Math.PI * 2, grav = 560, life = 1.8 } = o;
      for (let i = 0; i < Math.round(n * q); i++) {
        const a = angle + (Math.random() - .5) * spread, sp = speed * rnd(.35, 1);
        const w = rnd(6, 12);
        add({ k: 'conf', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: grav, drag: .965, t: 0, max: life * rnd(.7, 1.2),
          w, h: w * rnd(1.2, 2.1), rot: rnd(0, 6.28), vr: rnd(-8, 8), sp: rnd(0, 6.28), vs: rnd(5, 13), c: pick(cols, i) });
      }
    };

    api.stars = (x, y, n, cols, radius = 120, size = 14) => {
      for (let i = 0; i < Math.round(n * q); i++) {
        const a = rnd(0, 6.28), d = radius * Math.sqrt(Math.random()), sp = rnd(10, 50);
        add({ k: 'star', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24, g: -10, drag: .96,
          t: -rnd(0, .25), max: rnd(.7, 1.3), s: size * rnd(.6, 1.3), rot: rnd(0, 1.5), vr: rnd(-1.5, 1.5), c: pick(cols, i) });
      }
    };

    api.dust = (x, y, n, wide) => {
      for (let i = 0; i < Math.round(n * q); i++) {
        add({ k: 'puff', x: x + rnd(-wide * .4, wide * .4), y, vx: rnd(-1, 1) * wide * 1.3, vy: rnd(-50, -8), g: 0, drag: .9, t: 0, max: rnd(.7, 1.15), s: rnd(16, 34), c: '#ffffff' });
      }
    };

    api.ring = (x, y, color, o = {}) => {
      const { r0 = 8, r1 = 180, w = 6, max = 0.75, sq = 1, delay = 0 } = o;
      rings.push({ x, y, c: color, r0, r1, w, max, sq, t: -delay });
    };

    function spawnMote() {
      const [r, g, b] = rgbOf(api.accent);
      add({ k: 'mote', x: rnd(0, W), y: H + 12, vx: rnd(-10, 10), vy: -rnd(24, 70) * (1 + api.energy), g: 0, drag: 1, t: 0, max: rnd(4.5, 8),
        s: rnd(3, 8), c: api.accent, a: rnd(.35, .8), ph: rnd(0, 6.28), _rgb: [r, g, b] });
    }

    let moteAcc = 0;
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      if (api.hook) api.hook(dt, now);
      if (!W || !H) resize();
      if (!W || !H) return;

      if (!calm) {
        moteAcc += dt * (5 + api.energy * 30);
        while (moteAcc >= 1) { moteAcc -= 1; if (parts.length < 380) spawnMote(); }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t += dt;
        if (p.t < 0) continue;
        if (p.t >= p.max) { parts.splice(i, 1); continue; }
        const f = Math.pow(p.drag, dt * 60);
        p.vx *= f; p.vy *= f;
        p.vy += p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const k = p.t / p.max;

        if (p.k === 'spark') {
          const a = Math.pow(1 - k, 1.3), s = p.s * (1 - k * .55);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.c;
          ctx.lineWidth = Math.max(.8, s * .38);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * .04, p.y - p.vy * .04);
          ctx.stroke();
          const sp = sprite(p.c);
          ctx.drawImage(sp, p.x - s * 1.6, p.y - s * 1.6, s * 3.2, s * 3.2);
        } else if (p.k === 'conf') {
          p.rot += p.vr * dt; p.sp += p.vs * dt;
          const a = k < .72 ? 1 : 1 - (k - .72) / .28;
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = a;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.sp));
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        } else if (p.k === 'star') {
          p.rot += p.vr * dt;
          const tw = Math.sin(Math.PI * k), s = p.s * (.25 + tw * .95);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, tw * 1.4);
          const sp = sprite(p.c);
          ctx.drawImage(sp, p.x - s * 1.5, p.y - s * 1.5, s * 3, s * 3);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .12, -s * .12, s, 0);
          ctx.quadraticCurveTo(s * .12, s * .12, 0, s);
          ctx.quadraticCurveTo(-s * .12, s * .12, -s, 0);
          ctx.quadraticCurveTo(-s * .12, -s * .12, 0, -s);
          ctx.fill();
          ctx.restore();
        } else if (p.k === 'puff') {
          const s = p.s * (1 + k * 1.6);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = (1 - k) * .5;
          ctx.drawImage(sprite('#ffffff', true), p.x - s, p.y - s, s * 2, s * 2);
        } else { // mote
          const a = Math.sin(Math.PI * k) * p.a, wob = Math.sin(p.t * 1.6 + p.ph) * 14;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = a;
          const s = p.s * (1 + api.energy * .5);
          ctx.drawImage(sprite(p.c), p.x + wob - s * 1.5, p.y - s * 1.5, s * 3, s * 3);
        }
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt;
        if (r.t < 0) continue;
        if (r.t >= r.max) { rings.splice(i, 1); continue; }
        const k = r.t / r.max, e = 1 - Math.pow(1 - k, 3), rad = lerp(r.r0, r.r1, e);
        ctx.globalAlpha = Math.pow(1 - k, 1.4);
        ctx.strokeStyle = r.c;
        ctx.lineWidth = Math.max(.6, r.w * (1 - k * .85));
        ctx.beginPath();
        if (r.sq !== 1) ctx.ellipse(r.x, r.y, rad, rad * r.sq, 0, 0, 6.2832); else ctx.arc(r.x, r.y, rad, 0, 6.2832);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    api.start = () => { resize(); last = performance.now(); raf = requestAnimationFrame(frame); };
    api.stop = () => { alive = false; cancelAnimationFrame(raf); };
    api.resize = resize;
    return api;
  }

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

  function giveOshiCard() {
    try {
      if (localStorage.getItem(OSHI_GIFT_KEY) === '1') return;
      const oshi = window.Shop && Shop.getOshi ? Shop.getOshi() : null;
      if (!oshi || !window.Cards) return;
      if (!Cards.give(oshi, 'C')) return;
      localStorage.setItem(OSHI_GIFT_KEY, '1');
      window.dispatchEvent(new CustomEvent('cards:change'));
    } catch (e) {  }
  }

  function onFirstPlay() {
    if (claimed()) return;
    // Pemain baru menekan PLAY: transitions.js menitipkan posisi tombol play + waktu klik,
    // supaya layar pilih oshi langsung tersambung dengan animasi keluar layar judul.
    const intro = window.__oshiIntro || null;
    window.__oshiIntro = null;
    if (intro && window.Shop && Shop.pickOshi && !Shop.getOshi()) {
      // starter pack dibuka di bawah layar oshi yang sedang memudar -> menyambung tanpa jeda
      Shop.pickOshi(() => { giveOshiCard(); if (!claimed()) open('starter'); }, { intro });
      return;
    }
    setTimeout(() => {
      if (claimed()) return;
      if (window.Shop && !Shop.getOshi()) Shop.pickOshi(() => { giveOshiCard(); setTimeout(() => open('starter'), 350); });
      else { giveOshiCard(); open('starter'); }
    }, 500);
  }

  window.Packs = {
    PACKS, open, onFirstPlay, needsStarter: () => !claimed(),
    resetStarter() {
      try { localStorage.removeItem(STARTER_KEY); localStorage.removeItem(OSHI_GIFT_KEY); } catch (e) {  }
      if (window.Shop) Shop.setOshi(null);
    },
  };
})();