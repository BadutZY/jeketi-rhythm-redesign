/* ==========================================================================
   COMBINE ANIMATION
   --------------------------------------------------------------------------
   Animasi combine kartu: deploy, spin, impact, reveal dan handoff dalam satu timeline.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.CardsKit || (window.CardsKit = {});
  const {
    TIERS, BURST_COLORS, makeCard, snd, V, vTitle, vWrap, sfx, openViewer, refreshAll, combineNeed,
    combine
  } = kit;
  Object.assign(kit, { playCombine });

  // ======================================================================
  //  COMBINE ANIMATION v2
  //  Satu timeline (requestAnimationFrame) untuk semuanya, tanpa setTimeout
  //  berantai, jadi tidak ada patahan antar fase:
  //   1. DEPLOY  : kartu asli di viewer "terbelah" jadi N kartu dan melebar
  //                ke orbit elips (dari posisi kartu yang sama persis).
  //   2. SPIN    : kartu berputar makin cepat, orbit menyempit, cahaya + spark
  //                tersedot ke pusat.
  //   3. IMPACT  : fusi -> flash, shockwave, partikel, guncangan halus.
  //   4. REVEAL  : kartu hasil (kartu ASLI di viewer, bukan salinan) muncul
  //                tepat di titik fusi, membesar, lalu flip. Tidak ada
  //                pergantian elemen / posisi, jadi tidak ada "loncat".
  //   5. HANDOFF : judul, info dan tombol naik pelan-pelan; overlay lepas.
  // ======================================================================
  kit.combining = false;

  function playCombine(m, ti) {
    if (kit.combining) return;
    const T = ti + 1, n = combineNeed(ti), cols = BURST_COLORS[TIERS[T].id];
    const PARTY = ['#ffd23f', '#ff7ab3', '#7fe0ff', '#ffffff', '#c9a0ff', '#8dff9c'];

    // posisi kartu sumber (sebelum data berubah)
    const src = vWrap.querySelector('.tcard');
    const sr = src ? src.getBoundingClientRect() : null;

    // data diubah di awal (sebelum frame pertama) supaya tidak ada hitch saat animasi jalan
    const d = combine(m.id, ti);
    if (!d) { openViewer(m, TIERS[ti], {}); return; }
    kit.combining = true;
    clearTimeout(kit.revealTimer);
    const title = d.isNew ? 'NEW TIER!' : 'COMBINED!';

    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const phone = matchMedia('(pointer: coarse)').matches;
    const vw = window.innerWidth, vh = window.innerHeight;
    const W = sr && sr.width > 40 ? sr.width : Math.min(vw * .56, 300);
    const H = sr && sr.height > 40 ? sr.height : W * 4 / 3;
    const S = sr ? { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2 } : { x: vw / 2, y: vh * .45 };
    const C = { x: S.x, y: S.y };
    let F = null;
    const kx = W / 240;

    // ---- geometri orbit ----
    const k = n >= 5 ? .5 : n === 4 ? .56 : n === 3 ? .62 : .7;
    const cw1 = W * k, ch1 = H * k;
    const rx = Math.max(cw1 * .5, Math.min(cw1 * (.55 + .3 * n), vw / 2 - cw1 * .62 - 8));
    const ry = Math.max(ch1 * .14, Math.min(rx * .42, Math.min(S.y, vh - S.y) - ch1 * .62 - 6));
    const THETA = (RM ? .6 : 1.35 + .5 * T) * Math.PI * 2;
    const a0 = []; for (let i = 0; i < n; i++) a0.push(.35 + i * Math.PI * 2 / n);

    // ---- timeline (ms) ----
    const STG = RM ? 0 : 40;
    const D1 = RM ? 280 : 660;
    const G = RM ? 520 : [0, 1000, 1150, 1300, 1500][T];
    const tI = D1 + G;
    const tPrep = Math.min(260, D1 * .5);
    const FLIP = 360, REL = 700, END = RM ? 900 : (T >= 3 ? 2300 : 1900);

    // ---- DOM ----
    const stage = V.querySelector('.cv-stage');
    const ov = document.createElement('div');
    ov.className = 'cmb t' + T;
    ov.style.setProperty('--ca', cols[0]);
    ov.style.setProperty('--cx', S.x + 'px');
    ov.style.setProperty('--cy', S.y + 'px');
    ov.innerHTML = '<div class="cmb-bg"><div class="cmb-tint"></div></div>' +
      (phone ? '' : '<div class="cmb-rays"></div>') + '<div class="cmb-core"></div><div class="cmb-row"></div>' +
      (!phone && T >= 3 ? '<div class="cmb-pillar"></div>' : '') +
      '<canvas class="cmb-fx"></canvas><div class="cmb-flash"></div>';
    document.body.appendChild(ov);
    const q = (s) => ov.querySelector(s);
    const bg = q('.cmb-bg'), tint = q('.cmb-tint'), rays = q('.cmb-rays'), core = q('.cmb-core'),
          row = q('.cmb-row'), pillar = q('.cmb-pillar'), cv = q('.cmb-fx'), fl = q('.cmb-flash');
    core.style.width = (cw1 * 1.8) + 'px';
    if (pillar) pillar.style.width = (W * .9) + 'px';

    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const ctx = cv.getContext('2d');

    const wraps = [], trails = [];
    for (let i = 0; i < n; i++) {
      const w = document.createElement('div');
      w.className = 'cmb-c';
      w.style.setProperty('--cw', W + 'px');
      w.style.width = W + 'px';
      w.style.zIndex = i;
      w.style.transform = `translate3d(${S.x - W / 2}px,${S.y - H / 2}px,0)`;
      const cc = makeCard(m, TIERS[ti], true, false, true);
      cc.classList.add('flat');
      w.appendChild(cc);
      row.appendChild(w); wraps.push(w); trails.push([]);
    }

    // ---- helpers ----
    const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
    const eOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const eOutBack = (x, c) => { const c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const eInOut = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const smooth = (x) => x * x * (3 - 2 * x);
    const lerp = (a, b, x) => a + (b - a) * x;
    const rnd = Math.random;
    const stepList = (list, fn) => { for (let i = list.length - 1; i >= 0; i--) if (fn(list[i]) === false) { list[i] = list[list.length - 1]; list.pop(); } };
    const star = (x, y, r, rot) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? r * .26 : r, a = rot + i * Math.PI / 4;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    };

    // ---- state ----
    const sparks = [], bits = [], conf = [], rings = [], streaks = [], stars = [], motes = [];
    let hero = null, raf = 0, t0 = 0, last = 0, ti0 = 0, rayRot = 0, sparkAcc = 0, moteAcc = 0;
    let didPrep = false, impacted = false, heroStarted = false, flipped = false, bgFaded = false,
        released = false, shakeReset = false, finished = false, coreScale = 1, coreOp = 0;
    const maxSparks = phone ? 70 : 140;
    const TL = phone ? 8 : 12;

    bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: RM ? 120 : 240, easing: 'ease-out', fill: 'forwards' });
    stage.classList.add('cmb-fade');

    // ---- prep: isi viewer dengan kartu hasil (tersembunyi di bawah overlay) ----
    function prep() {
      didPrep = true;
      openViewer(m, TIERS[T], { handoff: true, title, isNew: d.isNew, n: d.n });
      stage.classList.add('cmb-hold');
      stage.classList.remove('cmb-fade');
      hero = vWrap.querySelector('.tcard');
      const r = hero ? hero.getBoundingClientRect() : null;
      F = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: S.x, y: S.y };
    }

    // ---- impact ----
    function impact(t) {
      impacted = true; ti0 = t;
      row.style.display = 'none';
      sparks.length = 0;
      C.x = F.x; C.y = F.y;
      snd('mergeBoom', T);
      try { if (navigator.vibrate) navigator.vibrate(T >= 3 ? 40 : 20); } catch (e) {  }

      fl.animate([{ opacity: 0 }, { opacity: Math.min(.95, .72 + T * .05), offset: .12 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
      core.animate([
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) scale(${coreScale})`, opacity: Math.max(.9, coreOp) },
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) scale(${2.6 + T * .45})`, opacity: 0 },
      ], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
      if (rays) rays.animate([
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) rotate(${rayRot}deg) scale(1)`, opacity: .85 },
        { transform: `translate(${C.x}px,${C.y}px) translate(-50%,-50%) rotate(${rayRot + 50}deg) scale(1.3)`, opacity: 0 },
      ], { duration: 800, easing: 'ease-out', fill: 'forwards' });
      if (pillar) {
        const px = C.x - W * .45;
        pillar.animate([
          { transform: `translateX(${px}px) scaleX(.7)`, opacity: .95 },
          { transform: `translateX(${px}px) scaleX(.08)`, opacity: 0 },
        ], { duration: 650, easing: 'ease-out', fill: 'forwards' });
      }
      tint.animate([{ opacity: .9 }, { opacity: .25 }], { duration: 700, easing: 'ease-out', fill: 'forwards' });

      const lite = (phone ? .65 : 1) * (RM ? .4 : 1);
      const pal = T >= 2 ? cols.concat(PARTY) : cols;
      const R1 = W * (1.5 + T * .3);
      const nRing = T >= 3 ? 3 : T === 2 ? 2 : 1;
      for (let i = 0; i < nRing; i++) rings.push({ age: -i * .11, life: .75 + i * .1, r0: W * .1, r1: R1 * (1 - i * .12), col: cols[i % cols.length], lw: 14 - i * 3 });

      const nb = Math.round([0, 26, 40, 58, 84][T] * lite);
      for (let i = 0; i < nb; i++) {
        const ang = i / nb * Math.PI * 2 + rnd() * .5, sp = (160 + rnd() * 520) * kx * (.8 + T * .12);
        bits.push({ x: C.x, y: C.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 40, size: 2 + rnd() * 3.5, life: .7 + rnd() * .7, age: 0, col: pal[i % pal.length] });
      }
      const ns = Math.round((14 + T * 4) * lite);
      for (let i = 0; i < ns; i++) {
        const a = rnd() * Math.PI * 2, L = W * (.55 + rnd() * .4);
        streaks.push({ a, l0: L, l1: L + W * (1.1 + rnd() * 1.3), len: W * (.25 + rnd() * .35), life: .38 + rnd() * .22, age: 0, w: 2 + rnd() * 3.5, col: i % 3 ? '#fff' : cols[i % cols.length] });
      }
      if (T >= 2) {
        const nc = Math.round([0, 0, 18, 28, 44][T] * lite);
        for (let i = 0; i < nc; i++) conf.push({ x: C.x, y: C.y, vx: (rnd() - .5) * 700 * kx, vy: -(200 + rnd() * 560) * kx, rot: rnd() * 6.28, vr: (rnd() - .5) * 14, w: 6 + rnd() * 6, h: 3 + rnd() * 4, life: 1.4 + rnd() * .6, age: 0, col: PARTY[i % PARTY.length], fl: rnd() * 6.28 });
      }
      if (T >= 3) {
        const nst = Math.round((T === 4 ? 16 : 9) * lite);
        for (let i = 0; i < nst; i++) {
          const ang = rnd() * Math.PI * 2, sp = (140 + rnd() * 360) * kx;
          stars.push({ x: C.x, y: C.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: (9 + rnd() * 13) * kx, rot: rnd() * 3, vr: (rnd() - .5) * 4, life: .9 + rnd() * .7, age: 0, col: pal[i % pal.length] });
        }
      }
    }

    function startHero() {
      heroStarted = true;
      if (!hero) return;
      hero.style.opacity = '';
      const s0 = Math.max(.25, k * .36);
      hero.animate([
        { transform: `scale(${s0}) rotate(-10deg)`, opacity: 0 },
        { opacity: 1, offset: .16 },
        { transform: 'scale(1) rotate(0deg)', opacity: 1 },
      ], { duration: RM ? 200 : 900, easing: 'cubic-bezier(.17,1.3,.3,1)' });
    }

    function release() {
      released = true; kit.combining = false;
      ov.style.pointerEvents = 'none';
      stage.classList.remove('cmb-fade', 'cmb-hold');
      stage.classList.add('cmb-pop');
      vTitle.style.animation = 'none'; void vTitle.offsetWidth; vTitle.style.animation = '';
      setTimeout(() => stage.classList.remove('cmb-pop'), 1500);
    }

    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf); clearTimeout(safety);
      kit.combining = false;
      if (!didPrep) openViewer(m, TIERS[T], { title, isNew: d.isNew, n: d.n });
      stage.classList.remove('cmb-fade', 'cmb-hold');
      vWrap.style.transform = '';
      if (hero && hero.style.opacity === '0') hero.style.opacity = '';
      ov.remove();
      refreshAll();
    }
    const safety = setTimeout(finish, tI + END + 4000);

    // ---- frame ----
    function frame(now) {
      if (finished) return;
      if (!t0) { t0 = now; last = now; snd('mergeCharge', tI / 1000, T); }
      const t = now - t0, dt = Math.min(.05, Math.max(0, (now - last) / 1000));
      last = now;
      try { step(t, dt); } catch (err) { console.error(err); finish(); return; }
      if (!finished) raf = requestAnimationFrame(frame);
    }

    function step(t, dt) {
      if (!didPrep && t >= tPrep) prep();
      if (!impacted && t >= tI) { if (!didPrep) prep(); impact(t); }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      if (!impacted) {
        const tau = clamp01((t - D1) / G);
        if (F) {
          const kk = eInOut(clamp01((t - tPrep) / (tI - tPrep)));
          C.x = lerp(S.x, F.x, kk); C.y = lerp(S.y, F.y, kk);
        }

        // kartu
        for (let i = 0; i < n; i++) {
          const du = clamp01((t - i * STG) / (D1 - (n - 1) * STG));
          const e = eOutBack(du, 1.05);
          const a = a0[i] + THETA * tau * tau * tau;
          const sn = Math.sin(a), cs = Math.cos(a);
          const rad = 1 - Math.pow(tau, 2.4);
          const X = C.x + cs * rx * rad * e, Y = C.y + sn * ry * rad * e;
          const depth = 1 + .16 * sn * (1 - tau);
          const collapse = (1 - .6 * tau * tau * tau) * (1 - .12 * smooth(clamp01((tau - .85) / .15)));
          const s = lerp(1, k * depth, e) * collapse;
          let rot = lerp(0, cs * 7, e) * (1 - tau);
          if (tau > .65) rot += 200 * eInOut((tau - .65) / .35) * (i % 2 ? 1 : -1);
          const op = (1 - smooth(clamp01((tau - .86) / .14))) * (1 - .2 * (1 - (sn * .5 + .5)) * e * (1 - tau));
          const w = wraps[i];
          w.style.transform = `translate3d(${(X - W / 2).toFixed(2)}px,${(Y - H / 2).toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
          w.style.opacity = op.toFixed(3);
          w.style.zIndex = Math.round((sn + 1) * 50) + i;

          // jejak cahaya
          if (tau > .02) {
            const tr = trails[i];
            tr.push(X, Y, s);
            if (tr.length > TL * 3) tr.splice(0, 3);
            const cnt = tr.length / 3, gl = smooth(clamp01((tau - .05) / .4));
            ctx.strokeStyle = cols[i % cols.length];
            for (let j = 1; j < cnt; j++) {
              const f = j / cnt;
              ctx.globalAlpha = f * .55 * gl;
              ctx.lineWidth = Math.max(1, cw1 * .15 * tr[j * 3 + 2] / k * f);
              ctx.beginPath(); ctx.moveTo(tr[j * 3 - 3], tr[j * 3 - 2]); ctx.lineTo(tr[j * 3], tr[j * 3 + 1]); ctx.stroke();
            }
          }
        }

        // inti cahaya + sinar
        coreScale = .3 + (1 + T * .12 - .3) * Math.pow(tau, 1.8);
        coreOp = .1 * smooth(clamp01(t / D1)) + .9 * Math.pow(tau, 1.4);
        core.style.transform = `translate(${C.x}px,${C.y}px) translate(-50%,-50%) scale(${coreScale.toFixed(3)})`;
        core.style.opacity = coreOp.toFixed(3);
        tint.style.opacity = Math.pow(tau, 1.6).toFixed(3);
        if (rays) {
          rayRot += dt * (18 + 110 * tau);
          rays.style.transform = `translate(${C.x}px,${C.y}px) translate(-50%,-50%) rotate(${rayRot.toFixed(1)}deg)`;
          rays.style.opacity = (.7 * Math.pow(tau, 1.2)).toFixed(3);
        }

        // spark tersedot ke pusat
        if (t > D1 * .5 && sparks.length < maxSparks) {
          sparkAcc += dt * (12 + 70 * tau) * (.6 + T * .3) * (phone ? .6 : 1);
          while (sparkAcc >= 1) {
            sparkAcc--;
            sparks.push({ a: rnd() * 6.283, r: Math.max(rx, cw1) * (1 + rnd() * .9), life: .45 + rnd() * .4, age: 0, w: 1.2 + rnd() * 2, col: cols[(rnd() * cols.length) | 0], sw: 1.6 + rnd() * 1.8, px: 0, py: 0, init: false });
          }
        }
        stepList(sparks, (s) => {
          s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
          const rr = s.r * Math.pow(1 - u, 1.7), aa = s.a + s.sw * u * u;
          const x = C.x + Math.cos(aa) * rr, y = C.y + Math.sin(aa) * rr * .62;
          if (!s.init) { s.px = x; s.py = y; s.init = true; }
          ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * u) * (.35 + .65 * tau));
          ctx.strokeStyle = s.col; ctx.lineWidth = s.w;
          ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(x, y); ctx.stroke();
          s.px += (x - s.px) * .22; s.py += (y - s.py) * .22;
        });

        // pijar putih di pusat
        if (tau > .45) {
          const g2 = smooth((tau - .45) / .55), rr = cw1 * (.5 + 1.1 * g2);
          const gr = ctx.createRadialGradient(C.x, C.y, 0, C.x, C.y, rr);
          gr.addColorStop(0, '#fff'); gr.addColorStop(.35, cols[0]); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = .9 * g2 * g2; ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(C.x, C.y, rr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        return;
      }

      // ---------- setelah impact ----------
      const since = t - ti0;

      stepList(streaks, (s) => {
        s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
        const inner = lerp(s.l0, s.l1, eOutCubic(u)), outer = inner + s.len * (1 - u);
        ctx.globalAlpha = 1 - u; ctx.strokeStyle = s.col; ctx.lineWidth = s.w * (1 - u * .6);
        ctx.beginPath(); ctx.moveTo(C.x + Math.cos(s.a) * inner, C.y + Math.sin(s.a) * inner); ctx.lineTo(C.x + Math.cos(s.a) * outer, C.y + Math.sin(s.a) * outer); ctx.stroke();
      });
      stepList(rings, (r) => {
        r.age += dt; if (r.age < 0) return;
        const u = r.age / r.life; if (u >= 1) return false;
        ctx.globalAlpha = Math.pow(1 - u, 1.3); ctx.strokeStyle = r.col; ctx.lineWidth = 1.5 + r.lw * (1 - u);
        ctx.beginPath(); ctx.arc(C.x, C.y, lerp(r.r0, r.r1, eOutCubic(u)), 0, Math.PI * 2); ctx.stroke();
      });
      const drag = Math.exp(-2.4 * dt);
      stepList(bits, (b) => {
        b.age += dt; const u = b.age / b.life; if (u >= 1) return false;
        b.vx *= drag; b.vy = b.vy * drag + 380 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const a = Math.pow(1 - u, 1.2), sz = b.size * (1 - u * .5);
        ctx.fillStyle = b.col; ctx.strokeStyle = b.col;
        ctx.globalAlpha = a * .35; ctx.beginPath(); ctx.arc(b.x, b.y, sz * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a; ctx.lineWidth = sz * .9;
        ctx.beginPath(); ctx.moveTo(b.x - b.vx * .025, b.y - b.vy * .025); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.x, b.y, sz, 0, Math.PI * 2); ctx.fill();
      });
      stepList(stars, (s) => {
        s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
        const dr = Math.exp(-2 * dt);
        s.vx *= dr; s.vy = s.vy * dr + 60 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        ctx.globalAlpha = Math.sin(Math.PI * Math.pow(u, .7)); ctx.fillStyle = s.col;
        star(s.x, s.y, s.r * (1 - u * .35), s.rot);
      });

      // sparkle yang melayang di sekitar kartu hasil
      if (T >= 2 && !RM && since > 150 && since < 1500 && F) {
        moteAcc += dt * (10 + T * 6) * (phone ? .6 : 1);
        while (moteAcc >= 1) {
          moteAcc--;
          motes.push({ x: F.x + (rnd() - .5) * W * 1.25, y: F.y + (rnd() - .5) * H * 1.15, vy: -(14 + rnd() * 30), r: (3 + rnd() * 5) * kx, rot: rnd() * 3, life: .8 + rnd() * .7, age: 0, col: PARTY[(rnd() * PARTY.length) | 0] });
        }
      }
      stepList(motes, (s) => {
        s.age += dt; const u = s.age / s.life; if (u >= 1) return false;
        s.y += s.vy * dt; s.rot += dt * 2;
        ctx.globalAlpha = Math.sin(Math.PI * u) * .9; ctx.fillStyle = s.col;
        star(s.x, s.y, s.r, s.rot);
      });

      ctx.globalCompositeOperation = 'source-over';
      stepList(conf, (c) => {
        c.age += dt; const u = c.age / c.life; if (u >= 1) return false;
        c.vx *= Math.exp(-1.4 * dt); c.vy = c.vy * Math.exp(-.7 * dt) + 820 * dt;
        c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.fl += dt * 9;
        const ca = Math.cos(c.rot) * dpr, sa = Math.sin(c.rot) * dpr;
        ctx.setTransform(ca, sa, -sa, ca, c.x * dpr, c.y * dpr);
        ctx.globalAlpha = u > .75 ? (1 - u) / .25 : 1; ctx.fillStyle = c.col;
        ctx.fillRect(-c.w / 2, -c.h / 2 * Math.abs(Math.cos(c.fl)), c.w, c.h * Math.abs(Math.cos(c.fl)));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
      ctx.globalAlpha = 1;

      // guncangan halus
      if (!RM && since < 460) {
        const u = since / 460, amp = (2.5 + T * 2.2) * (1 - u) * (1 - u);
        vWrap.style.transform = `translate(${(Math.sin(since * .13) * amp).toFixed(1)}px,${(Math.cos(since * .17) * amp * .8).toFixed(1)}px)`;
      } else if (!shakeReset) { shakeReset = true; vWrap.style.transform = ''; }

      if (!heroStarted && since >= 30) startHero();
      if (!bgFaded && since >= 80) {
        bgFaded = true;
        bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      }
      if (!flipped && since >= FLIP) { flipped = true; if (hero) hero.classList.remove('flipped'); sfx(TIERS[T]); }
      if (!released && since >= REL) release();
      if (since >= END) finish();
    }

    raf = requestAnimationFrame(frame);
  }
})();
