(() => {
  'use strict';

  const TREASURES = {
    ayo_senyumlah: { cards: [['trisha', 'A']] },
    wakaka_people: { cards: [['marsha', 'A'], ['greesel', 'A']], text: { found: 'GLICA FOUND', button: 'GLICA?' } },
    '12_seconds': { equipped: 'A' },
    dekat_namun_jauh: { cards: [['danella', 'A'], ['daisy', 'A']] },
    bagai_cinta_pertama: { equipped: 'S' },
    jurus_rahasia_teleport_revoice: { oneOf: [['ella', 'A'], ['aralie', 'A'], ['oniel', 'A'], ['cynthia', 'A'], ['freya', 'A']] },
    refrain_penuh_harapan_revoice: { oneOf: [['greesel', 'A'], ['eli', 'A'], ['lyn', 'A'], ['lulu', 'A']] },
    seesaw_game_penuh_air_mata_revoice: { oneOf: [['lulu', 'A'], ['oniel', 'A'], ['freya', 'A'], ['eli', 'A']] },
    kamulah_yang_memberi_tahu_aku: { oneOf: [['cynthia', 'A'], ['lyn', 'A'], ['freya', 'A'], ['nachia', 'A']] },
    pujangga_revoice: { oneOf: [['lulu', 'S'], ['lulu', 'S'], ['lulu', 'S'], ['lulu', 'S'], ['aralie', 'S']] },
    andai_ku_bukan_idola: { cards: [['fiony', 'A']] },
    beginners_gamble: { equipped: 'A' },
    raja_hati: { equipped: 'A' },
    sahabat_atau_cinta: { equipped: 'S' },
    percik_kecil: { equipped: 'A' },
    oh_my_pumpkin: { equipped: 'A' },
    go_and_fight: { cards: [['michie', 'A']] },
    bibir_yang_telah_dicuri: { cards: [['indah', 'A']] },
    kusangatsuka: { cards: [['feni', 'A']] },
    ingatan_kosmos: { equipped: 'A' },
    laptime_masa_remaja: { equipped: 'A' },
    belalang_yang_membangkang: { equipped: 'S' },
    magic_hour: { equipped: 'A' },
    langit_biru_cinta_searah: { equipped: 'A' },
    must_be_now: { equipped: 'A' },
    apa_yang_sang_gadis_perbuat_di_musim_panas: { equipped: 'A' },
    eureka_milik_kita: { equipped: 'A' },
    jiwaru_days: { equipped: 'A' },
    green_flash: { equipped: 'A' },
    better: { equipped: 'A' },
    seventeen: { equipped: 'A' },
    aitakatta: { equipped: 'A' },
    sayonara_crawl: { equipped: 'A' },
    kebun_binatang_saat_hujan: { equipped: 'A' },
    'Ponytail_dan_Shu-Shu': { equipped: 'A' },
    masa_depan_yang_menyilaukan_mata: { equipped: 'A' },
    benang_sari_putik_dan_kupu_kupu_malam: { cards: [['marsha', 'A'], ['greesel', 'A']], text: { found: 'GLICA FOUND', button: 'GLICA?' } },
    dialog_dengan_kenari: { equipped: 'A' },
    only_today: { equipped: 'S' },
    '109_marukyuu': { equipped: 'A' },
    flying_high: { equipped: 'A' },
    cara_ceroboh_untuk_mencinta: { equipped: 'A' },
    cara_meminum_ramune: { equipped: 'A' },
    balerina_dalam_sepi: { equipped: 'A' },
    burung_unta_si_pembohong: { equipped: 'A' },
    finland_miracle: { equipped: 'A' },
    rapsodi: { equipped: 'A' },
    menanti: { equipped: 'A' },
    sweet___bitter: { equipped: 'A' },
    relax: { equipped: 'A' },
    bukan_alpukat: { equipped: 'S' },
    fajar_sang_idola: { equipped: 'A' },
    bersama_sama_semuanya: { equipped: 'S' },
    sobakasu_no_kiss: { equipped: 'A' },
    high_tension: { equipped: 'A' },
    kenyataan_yang_ternoda: { equipped: 'A' },
    after_rain: { equipped: 'A' },
    musim_yang_selanjutnya: { equipped: 'A' },
    everyday_kachuusha: { equipped: 'A' },
    seesaw_game_penuh_air_mata: { equipped: 'A' },
    uza: { equipped: 'A' },
    saka_agari: { equipped: 'A' },
    balada_serangga: { equipped: 'A' },
    to_be_continued: { equipped: 'A' },
    telapak_tangan: { equipped: 'A' },
    dirimu_melody: { equipped: 'A' },
    cinta_pertama: { equipped: 'A' },
    sungai_impian: { equipped: 'A' },
    pesawat_kertas_365_hari: { equipped: 'A' },
    persentase_meteor: { equipped: 'A' },
    arah_sang_cinta_dan_balasannya: { equipped: 'A' },
    papan_penanda_isi_hati: { equipped: 'A' },
    sakura_no_hanabiratachi: { equipped: 'A' },
    dua_orang_yang_terlarang: { equipped: 'S' },
    beach_sandal: { equipped: 'A' },
    dont_disturb: { equipped: 'A' },
    fortune_cookie_yang_mencinta: { equipped: 'A' },
    baby_baby_baby: { equipped: 'A' },
    bingo: { equipped: 'A' },
    himawari: { equipped: 'A' },
    river: { equipped: 'A' },
    jejak_awan_pesawat: { equipped: 'A' },
    cahaya_panjang: { equipped: 'A' },
    ekor_malaikat: { equipped: 'A' },
    jurus_rahasia_teleport: { equipped: 'A' },
    Heavy_Rotation: { equipped: 'A' },
    overture: { cards: [['marsha', 'A']] },
    dai_dai_dai: { anyMember: 'S' },
    onyx: { anyMember: 'A' },
    heart_gata_virus: { anyMember: 'A' },
    punkish: { anyMember: 'S' },
    kusuka_hari_minggu: { anyMember: 'A' },
    sambil_menggandeng_erat_tanganku: { anyMember: 'A' },
  };

  const DEFAULT_CHANCE = 0.48;
  const CHIME_GAIN = 3;

  const END_DAY = null;

  const TZ_KEY = 'jeketi.treasure';
  const BURST_COLORS = {
    C: ['#e0a56b', '#f6c897'], B: ['#ff3b3b', '#ffb23d', '#ffffff'], A: ['#b06bff', '#e9d2ff', '#ffffff'],
    S: ['#ffd23f', '#fffbd2', '#ffb300'], SS: ['#ffe680', '#ff9fd0', '#7fe0ff', '#ffffff', '#c9a0ff'],
  };
  const active = () => {
    if (!END_DAY) return true;
    const k = window.TT && TT.ok() ? TT.dayKey() : null;
    return !!k && String(k) < END_DAY;
  };
  const snd = (name, ...a) => { try { window.SFX && SFX[name](...a); } catch (e) {  } };
  function sfx(t) {
    snd('cardTap', Cards.TIERS.indexOf(t));
    try {
      if (t.id === 'S' || t.id === 'SS') { if (typeof playStampSound === 'function') playStampSound('S'); }
      if (t.id !== 'C' && t.id !== 'B' && typeof playRecordSound === 'function') playRecordSound();
    } catch (e) {  }
  }

  let tzStore = (() => { try { return JSON.parse(localStorage.getItem(TZ_KEY)) || {}; } catch (e) { return {}; } })();
  const tzSave = () => { try { localStorage.setItem(TZ_KEY, JSON.stringify(tzStore)); } catch (e) {  } };

  let ac = null;
  function audio() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      try { ac = new A(); } catch (e) { return null; }
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function chime() {
    const a = audio();
    if (!a) return;
    const t0 = a.currentTime + 0.01;
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 8;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    const master = a.createGain();
    master.gain.value = CHIME_GAIN;
    master.connect(comp); comp.connect(a.destination);
    const tone = (f, t, vol, len, type) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + len + 0.05);
    };
    tone(523.25, t0, 0.14, 0.18, 'sine');
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, t0 + 0.04 + i * 0.07, 0.15, 0.55, 'triangle'));
    tone(3136, t0 + 0.32, 0.05, 0.6, 'sine');
  }

  let tzToastEl = null, tzToastTimer = 0;
  function tzToast(title, sub) {
    if (!tzToastEl) {
      tzToastEl = document.createElement('div');
      tzToastEl.id = 'tz-toast';
      document.body.appendChild(tzToastEl);
    }
    tzToastEl.innerHTML = '<b></b><small></small>';
    tzToastEl.firstChild.textContent = title;
    tzToastEl.lastChild.textContent = sub || '';
    tzToastEl.classList.remove('show');
    void tzToastEl.offsetWidth;
    tzToastEl.classList.add('show');
    clearTimeout(tzToastTimer);
    tzToastTimer = setTimeout(() => tzToastEl.classList.remove('show'), 2200);
  }

  let lastId = null;
  function textFor(id) {
    const t = (TREASURES[id] && TREASURES[id].text) || {};
    return { found: t.found || 'TREASURE FOUND', button: t.button || 'ACCEPT' };
  }

  function tzPlay(drops, done) {
    const words = textFor(lastId);
    if (!Array.isArray(drops)) drops = [drops];
    const n = drops.length;
    const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const ov = document.createElement('div');
    ov.id = 'tz';
    if (n > 1) ov.classList.add('multi');
    ov.style.setProperty('--n', n);
    // Peti dibuat 2 lapis (belakang: tutup + rongga, depan: badan) supaya kartu bisa
    // naik DARI DALAM peti: kartu berada di antara kedua lapis dan dipotong di bibir peti.
    ov.innerHTML =
      '<div class="tz-title"></div>' +
      '<div class="tz-stage">' +
        '<div class="tz-glow"></div>' +
        '<div class="tz-chest tz-cb"><div class="tz-in"></div><div class="tz-lid"></div></div>' +
        '<div class="tz-beam"></div>' +
        '<div class="tz-card"></div>' +
        '<div class="tz-chest tz-cf"><div class="tz-body"><i class="tz-seam"></i></div></div>' +
      '</div>' +
      '<div class="tz-info"></div><button type="button" class="tz-accept"></button><div class="cv-burst"></div>';
    document.body.appendChild(ov);
    ov.querySelector('.tz-title').textContent = words.found + '!';
    ov.querySelector('.tz-accept').textContent = words.button;
    Cards.enableTilt(ov);
    const q = (sel) => ov.querySelector(sel);
    const stage = q('.tz-stage'), cb = q('.tz-cb'), cf = q('.tz-cf'), glow = q('.tz-glow'), beam = q('.tz-beam'),
          cardBox = q('.tz-card'), title = q('.tz-title'), info = q('.tz-info'), btn = q('.tz-accept'), fx = q('.cv-burst');
    const parts = [cb, cf];

    const cards = drops.map(d => {
      const c = Cards.makeCard(d.m, d.t, true);
      c.classList.add('flipped');
      cardBox.appendChild(c);
      info.insertAdjacentHTML('beforeend',
        `<div class="tz-one cv-info"><span class="tz-new">${d.isNew ? 'NEW CARD!' : 'DUPLICATE ×' + d.n}</span>` +
        `<b>${d.m.name}</b><span>Team ${d.m.team}</span><em class="chip t-${d.t.id.toLowerCase()}">${d.t.id} · ${d.t.name}</em></div>`);
      return c;
    });
    info.style.visibility = 'hidden';
    btn.style.visibility = 'hidden';
    cardBox.style.opacity = 0;

    const best = drops.reduce((a, d) => (Cards.TIERS.indexOf(d.t) > Cards.TIERS.indexOf(a.t) ? d : a), drops[0]);
    const cols = BURST_COLORS[best.t.id];

    // ---- Geometri (dihitung dari layout, tidak terpengaruh transform) ----
    const sr = stage.getBoundingClientRect();
    const chW = cf.offsetWidth, chH = cf.offsetHeight;
    const cx = sr.left + sr.width / 2;
    const cy = sr.top + sr.height * 0.70;                 // sama dengan `top: 70%` di CSS
    const rim = cy + chH / 2 - chH * 0.58 + 2;            // garis bibir peti (tepi atas badan)
    const rects = cards.map(c => c.getBoundingClientRect());

    // Kartu dipotong di bibir peti: bagian di bawah garis ini tidak terlihat (= di dalam peti).
    if (!calm) cardBox.style.clipPath = `inset(-9999px -9999px ${Math.max(0, sr.bottom - rim)}px -9999px)`;
    beam.style.left = (cx - sr.left) + 'px';
    beam.style.bottom = (sr.bottom - rim) + 'px';

    let ready = false, closed = false;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    // ---- Efek kecil ----
    function sparks(x, y, count, spreadX, lift) {
      if (calm) return;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('i');
        const col = cols[i % cols.length];
        p.className = 'tz-spark';
        p.style.left = x + 'px'; p.style.top = y + 'px';
        p.style.width = p.style.height = (4 + Math.random() * 6).toFixed(1) + 'px';
        p.style.background = col; p.style.boxShadow = '0 0 10px ' + col;
        ov.appendChild(p);
        const dx = (Math.random() - .5) * spreadX, up = lift * (.45 + Math.random() * .75);
        const a = p.animate([
          { translate: '0 0', scale: '1', opacity: 1 },
          { translate: `${(dx * .6).toFixed(0)}px ${(-up).toFixed(0)}px`, scale: String(.6 + Math.random() * .8), opacity: 1, offset: .55 },
          { translate: `${dx.toFixed(0)}px ${(-up * .55).toFixed(0)}px`, scale: '0', opacity: 0 },
        ], { duration: 900 + Math.random() * 700, delay: Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
        a.onfinish = () => p.remove();
      }
    }
    function flash(x, y) {
      if (calm) return;
      const f = document.createElement('div');
      f.className = 'tz-flash';
      f.style.setProperty('--fx', x + 'px'); f.style.setProperty('--fy', y + 'px');
      ov.appendChild(f);
      f.animate([{ opacity: 0 }, { opacity: 1, offset: .18 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => f.remove();
    }
    function ring() {
      if (calm) return;
      const r = document.createElement('i');
      r.className = 'tz-ring';
      r.style.left = (cx - sr.left) + 'px'; r.style.top = (rim - sr.top) + 'px';
      r.style.width = (chW * .9) + 'px'; r.style.height = (chW * .26) + 'px';
      stage.appendChild(r);
      r.animate([{ scale: '.35', opacity: 1 }, { scale: '2.3', opacity: 0 }],
        { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => r.remove();
    }

    // ---- Timeline ----
    const T_DROP = 180, T_SHAKE = 720, T_OPEN = 1250, T_RISE = 1330;
    const D = 1400, STAG = 70;                                           // durasi naik + jeda antar kartu
    const T_REL = T_RISE + Math.round(D * .43) + (n - 1) * STAG;         // kartu sudah di atas peti -> lepas potongan
    const T_LAND = T_RISE + Math.round(D * .88) + (n - 1) * STAG;        // kartu mendarat di posisi akhir
    const T_READY = T_LAND + 420;

    at(T_DROP, () => snd('deal'));

    // 1) Peti bergetar, celah tutup mulai bersinar
    at(T_SHAKE, () => {
      parts.forEach(p => p.classList.add('shake'));
      stage.classList.add('charge');
    });

    // 2) Tutup terbuka: kilatan cahaya, cincin, percikan, sorot cahaya ke atas
    at(T_OPEN, () => {
      snd('flip');
      stage.classList.remove('charge'); stage.classList.add('go');
      parts.forEach(p => p.classList.add('open'));
      if (calm) return;
      parts.forEach(p => p.animate([
        { transform: 'none' }, { transform: 'scale(1.06, .93)', offset: .35 }, { transform: 'none' },
      ], { duration: 380, easing: 'ease-out' }));
      flash(cx, rim);
      ring();
      sparks(cx, rim - 4, ({ C: 8, B: 10, A: 14, S: 20, SS: 26 }[best.t.id] || 10), chW * 1.1, chW * 1.1);
      beam.animate([
        { scale: '.55 0', opacity: 0 },
        { scale: '1 1', opacity: .9, offset: .4 },
        { scale: '1 1', opacity: .85 },
      ], { duration: 800, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    });

    // 3) Kartu naik dari dalam peti, tertahan sebentar di atas, lalu meluncur ke depan
    at(T_RISE, () => {
      cardBox.style.opacity = 1;
      if (calm) return;
      const topSafe = 18;
      cards.forEach((c, i) => {
        const sp = i - (n - 1) / 2;
        const fr = rects[i], w = fr.width, h = fr.height;
        const fx0 = fr.left + w / 2, fy0 = fr.top + h / 2;
        const s0 = .52;
        const s1 = Math.max(.35, Math.min(.72, (rim - 5 - topSafe) / h));
        const x0 = cx + sp * w * s0 * .5 - fx0, y0 = rim + 6 + h * s0 / 2 - fy0;
        const x1 = cx + sp * w * s1 * 1.04 - fx0, y1 = rim - 5 - h * s1 / 2 - fy0;
        const rot = (sp * 7 - (n === 1 ? 3 : 0)) + 'deg';
        c.animate([
          { translate: `${x0}px ${y0}px`, scale: s0, rotate: '0deg', easing: 'cubic-bezier(.22,.8,.3,1)' },
          { translate: `${x1}px ${y1}px`, scale: s1, rotate: rot, offset: .40, easing: 'cubic-bezier(.4,0,.6,1)' },
          { translate: `${x1}px ${y1 - 7}px`, scale: s1 * 1.02, rotate: rot, offset: .50, easing: 'cubic-bezier(.3,1.2,.45,1)' },
          { translate: '0px 0px', scale: 1, rotate: '0deg' },
        ], { duration: D, delay: i * STAG, fill: 'backwards' });
      });
    });

    // 4) Kartu sudah bebas dari peti: potongan dilepas, kartu pindah ke depan, balik badan, peti tenggelam
    at(T_REL, () => {
      cardBox.style.clipPath = '';
      cardBox.style.zIndex = 4;
      cards.forEach((c, i) => setTimeout(() => c.classList.remove('flipped'), i * STAG));
      sfx(best.t);
      if (calm) {
        parts.forEach(p => { p.style.opacity = 0; });
        glow.style.opacity = .75;
        title.classList.add('show');
        return;
      }
      parts.forEach(p => p.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(55%) scale(.88)', opacity: 0 },
      ], { duration: 650, delay: 40, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }));
      beam.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
      glow.animate([{ opacity: 0, scale: '.5' }, { opacity: 1, scale: '1.08', offset: .5 }, { opacity: .75, scale: '1' }],
        { duration: 1300, easing: 'ease-out', fill: 'forwards' });
      at(T_REL + 220, () => title.classList.add('show'));
    });

    // 5) Mendarat: ledakan partikel + kartu melayang pelan
    at(T_LAND, () => {
      const r = stage.getBoundingClientRect();
      const mx = r.left + r.width / 2, my = r.top + r.height / 2;
      fx.style.left = mx + 'px'; fx.style.top = my + 'px';
      const cnt = ({ C: 10, B: 12, A: 16, S: 24, SS: 32 }[best.t.id] || 12);
      fx.innerHTML = '';
      for (let i = 0; i < cnt; i++) {
        const p = document.createElement('i');
        p.style.setProperty('--a', (Math.PI * 2 * i / cnt + Math.random() * .4) + 'rad');
        p.style.setProperty('--d', (r.width * (.6 + Math.random() * .7) / (n > 1 ? 1.6 : 1)).toFixed(0) + 'px');
        p.style.setProperty('--c', cols[i % cols.length]);
        fx.appendChild(p);
      }
      at(1100, () => { fx.innerHTML = ''; });
      if (calm) return;
      cardBox.animate([{ translate: '0 0' }, { translate: '0 -7px' }, { translate: '0 0' }],
        { duration: 2800, iterations: Infinity, easing: 'ease-in-out', delay: 350 });
    });

    at(T_READY, () => {
      [info, btn].forEach((el, i) => {
        el.style.visibility = '';
        el.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }],
          { duration: 480, delay: i * 110, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
      ready = true;
    });

    function finish() {
      if (closed || !ready) return;
      closed = true;
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey, true);
      snd('close');
      ov.classList.add('out');
      setTimeout(() => { ov.remove(); try { done && done(); } catch (e) { console.error(e); } }, 230);
    }
    function onKey(e) {
      if (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      finish();
    }
    btn.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
    document.addEventListener('keydown', onKey, true);
  }

  function resolve(song) {
    const tr = TREASURES[song.id];
    if (!tr) return [];
    if (tr.cards) return tr.cards;
    if (tr.oneOf) return [tr.oneOf[Math.floor(Math.random() * tr.oneOf.length)]];
    if (tr.anyMember) {
      const pool = Cards.MEMBERS.filter(m => m.id !== song.guest);
      const list = pool.length ? pool : Cards.MEMBERS;
      return [[list[Math.floor(Math.random() * list.length)].id, tr.anyMember]];
    }
    if (tr.equipped) {
      let ids = [];
      try {
        const run = window.Shop && Shop.getRun && Shop.getRun();
        ids = ((run && run.cards) || []).map(c => c && c.id);
      } catch (e) {  }
      ids = ids.filter((id, i) => id && id !== song.guest && Cards.memberOf(id) && ids.indexOf(id) === i);
      if (!ids.length) ids = Cards.MEMBERS.map(m => m.id);
      return [[ids[Math.floor(Math.random() * ids.length)], tr.equipped]];
    }
    return [];
  }

  window.Treasure = {
    roll(song) {
      const tr = song && TREASURES[song.id];
      if (!tr || !active() || tzStore[song.id]) return false;
      return Math.random() < (typeof tr.chance === 'number' ? tr.chance : DEFAULT_CHANCE);
    },
    text: textFor,
    isFound(id) { return active() && !!tzStore[id]; },
    collect(song) {
      if (!song || !TREASURES[song.id]) return null;
      const drops = resolve(song).map(([id, tier]) => Cards.give(id, tier)).filter(Boolean);
      if (!drops.length) return null;
      tzStore[song.id] = 1; tzSave();
      lastId = song.id;
      window.dispatchEvent(new CustomEvent('cards:change'));
      return drops;
    },
    play: tzPlay,
    toast: tzToast,
    hunt() {
      audio();
      tzToast('TREASURE HUNT!', 'Hit the chest note, then finish the song');
    },
    secured() {
      chime();
      tzToast('TREASURE SECURED!', 'Finish the song to open it');
    },
    reset(id) { if (id) delete tzStore[id]; else tzStore = {}; tzSave(); },
  };
})();