/* ==========================================================================
   PACK FX
   --------------------------------------------------------------------------
   Mesin partikel canvas untuk pembukaan pack: spark, confetti, bintang,
   debu, cincin kejut dan partikel ambient, beserta helper easing.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PacksKit || (window.PacksKit = {});
  Object.assign(kit, { makeFx });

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

  Object.assign(kit, { buzz, clamp01, clamp, lerp, rnd, easeIn, easeOutBack, easeInOutCubic, PARTY });
})();
