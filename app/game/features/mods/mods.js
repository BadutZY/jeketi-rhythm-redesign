/* ==========================================================================
   MODS  (terinspirasi osu!)  ->  window.Mods
   --------------------------------------------------------------------------
   MAIN MODE   (pilih satu)
     AUTOPLAY      game dimainkan otomatis, semua PERFECT, TIDAK dapat point/rekor
     NO FAIL       tidak bisa gagal (miss tetap mengurangi life, tapi tanpa Game Over)
     SUDDEN DEATH  satu MISS langsung Game Over (GOOD / BAD masih aman)
     PERFECT       harus PERFECT semua; selain itu langsung Game Over
   DIFFICULTY  (pilih satu)
     EASY          jendela hit lebih lebar + life lebih banyak
     HARD ROCK     jendela hit lebih sempit + life lebih sedikit
   VISIBILITY  (pilih satu)
     HIDDEN        note memudar sebelum sampai garis; saat MISS note muncul lagi sementara
     FLASHLIGHT    note baru terlihat ketika sudah dekat garis, bagian atas lintasan digelapkan
   SPEED       (pilih satu)
     HALF TIME     lagu + note lebih lambat (HT_RATE x)
     DOUBLE TIME   lagu + note lebih cepat (DT_RATE x)
     NIGHTCORE     seperti Double Time, tapi nada lagu ikut naik (NC_RATE x)
   LANES       (pilih satu)
     MIRROR        lajur dibalik kiri <-> kanan
     RANDOM        lajur diacak (acakan sama sepanjang lagu, berubah tiap main)

   ATURAN GABUNG
     - Dalam SATU grup hanya boleh satu mod. Memilih mod lain di grup yang sama otomatis
       menggantikan yang sebelumnya (seperti osu!).
     - Mod dari grup yang berbeda bebas ditumpuk (mis. HARD ROCK + HIDDEN + DOUBLE TIME + MIRROR).

   BONUS POINT
     Setiap mod punya pengali point (PTS). Mod yang membuat game lebih sulit menambah point, mod yang
     membuat lebih mudah menguranginya. Beberapa mod digabung dengan DIKALIKAN (Mods.pointMult).
     AUTOPLAY = 0 (tidak dapat point). Pengali dipakai di engine (app/game/engine) saat layar hasil.

   File ini hanya mengurus state + tampilan panel + angka-angka tuning (Mods.TUNE).
   Logika gameplay-nya ada di engine (app/game/engine) (variabel RUN_MODS / PLAY_RATE).
   Dimuat SEBELUM bundle engine (lihat app/game/manifest.ts).
   ========================================================================== */
(() => {
  'use strict';

  const KEY = 'jeketi.mods';
  const HT_RATE = 0.75;                      // kecepatan Half Time
  const DT_RATE = 1.5;                       // kecepatan Double Time (1.5 = standar osu!)
  const NC_RATE = 1.5;                       // kecepatan Nightcore (nada ikut naik)

  // Angka tuning yang dibaca engine (app/game/engine). Ubah di sini kalau ingin menyeimbangkan mod.
  const TUNE = {
    EZ_WINDOW: 1.3,        // Easy: semua jendela hit x1.3
    EZ_LIFE: 1.5,          // Easy: batas miss x1.5 (life lebih panjang)
    HR_WINDOW: 0.75,       // Hard Rock: semua jendela hit x0.75
    HR_LIFE: 0.6,          // Hard Rock: batas miss x0.6 (life lebih pendek)
    HD_FADE_START: 0.5,    // Hidden: mulai memudar saat note menempuh 50% waktu approach
    HD_FADE_END: 0.72,     // Hidden: sudah hilang total di 72%
    HD_REVEAL_MS: 3000,    // Hidden: setelah MISS, note terlihat normal selama sekian ms lalu memudar lagi
    FL_FADE_START: 0.56,   // Flashlight: note mulai tampak di 56% approach
    FL_FADE_END: 0.76,     // Flashlight: tampak penuh di 76%
    FL_DARK: 0.5,          // Flashlight: gelap maksimum di bagian atas lintasan (0..1)
  };

  // Pengali point tiap mod (1 = normal). > 1 lebih sulit = point lebih banyak, < 1 lebih mudah = point lebih sedikit.
  const PTS = {
    auto: 0,
    nf: 0.85, sd: 1.1, pf: 1.25,
    ez: 0.8, hr: 1.2,
    hd: 1.1, fl: 1.2,
    ht: 0.7, dt: 1.25, nc: 1.3,
    mr: 1.05, rd: 1.1,
  };
  const fmtMult = (m) => '\u00d7' + (Math.round(m * 100) / 100).toFixed(2);

  // Grup mod. Dalam satu grup hanya satu mod yang boleh aktif.
  const GROUPS = [
    { id: 'main',  label: 'MAIN MODE',  hint: 'pick one', ids: ['auto', 'nf', 'sd', 'pf'] },
    { id: 'speed', label: 'SPEED',      hint: 'pick one', ids: ['ht', 'dt', 'nc'] },
    { id: 'diff',  label: 'DIFFICULTY', hint: 'pick one', ids: ['ez', 'hr'] },
    { id: 'view',  label: 'VISIBILITY', hint: 'pick one', ids: ['hd', 'fl'] },
    { id: 'lane',  label: 'LANES',      hint: 'pick one', ids: ['mr', 'rd'] },
  ];
  const ROWS = [['main', 'speed'], ['diff', 'view', 'lane']];     // susunan baris di panel
  const ORDER = ['auto', 'nf', 'sd', 'pf', 'ht', 'dt', 'nc', 'ez', 'hr', 'hd', 'fl', 'mr', 'rd'];
  const MAIN = GROUPS[0].ids.slice();
  const KEYCODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyQ', 'KeyW', 'KeyE'];
  const KEYLABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E'];
  const groupOf = (id) => GROUPS.find((g) => g.ids.indexOf(id) >= 0) || null;
  const groupById = (gid) => GROUPS.find((g) => g.id === gid);

  const EASE_SOFT = 'cubic-bezier(.4, 0, .12, 1)';
  const EASE_IN = 'cubic-bezier(.4, 0, .9, .5)';
  const EASE_SPRING = 'cubic-bezier(.34, 1.45, .5, 1)';

  const pct = (k) => Math.round(Math.abs(k - 1) * 100);

  const DEFS = {
    auto: {
      name: 'AUTOPLAY', short: 'AUTO', tag: 'NO POINTS', c: '#3f9bff', c2: '#2260b4',
      desc: 'The game plays itself. Every note is PERFECT. You earn <b>no points</b> and no records.',
    },
    nf: {
      name: 'NO FAIL', short: 'NF', tag: 'NO GAME OVER', c: '#2fbf7e', c2: '#1b8052',
      desc: "You can't fail. Misses still drain the life bar, but there is <b>no Game Over</b>.",
    },
    sd: {
      name: 'SUDDEN DEATH', short: 'SD', tag: 'MISS = FAIL', c: '#ff4d5e', c2: '#b5222f',
      desc: 'A single <b>MISS</b> ends the run instantly. GOOD, BAD and the rest are still fine.',
    },
    pf: {
      name: 'PERFECT', short: 'PF', tag: 'PERFECT ONLY', c: '#f2b01e', c2: '#b07800',
      desc: 'Every note must be <b>PERFECT</b>. GREAT, GOOD, BAD or MISS is an instant Game Over.',
    },
    ez: {
      name: 'EASY', short: 'EZ', tag: 'MORE FORGIVING', c: '#7fd13b', c2: '#4a8f14',
      desc: 'Hit windows are <b>' + pct(TUNE.EZ_WINDOW) + '% wider</b> and the life bar lasts <b>' + pct(TUNE.EZ_LIFE) + '% longer</b>. A gentler way to learn a song.',
    },
    hr: {
      name: 'HARD ROCK', short: 'HR', tag: 'LESS FORGIVING', c: '#ff7a2f', c2: '#b84a07',
      desc: 'Hit windows are <b>' + pct(TUNE.HR_WINDOW) + '% tighter</b> and the life bar is <b>' + pct(TUNE.HR_LIFE) + '% shorter</b>. Everything is harsher.',
    },
    hd: {
      name: 'HIDDEN', short: 'HD', tag: 'FADES OUT', c: '#d45ee6', c2: '#8b2a9c',
      desc: 'Notes <b>fade out</b> before they reach the line. A <b>MISS</b> brings them back into view for a few seconds.',
    },
    fl: {
      name: 'FLASHLIGHT', short: 'FL', tag: 'SPOTLIGHT', c: '#17b8c9', c2: '#0b7886',
      desc: 'Notes only show up <b>close to the line</b> and the upper track goes dark. Read the song, not the screen.',
    },
    ht: {
      name: 'HALF TIME', short: 'HT', tag: HT_RATE + '\u00d7 SPEED', c: '#8a94ad', c2: '#4f5873',
      desc: 'The song and the notes run <b>' + HT_RATE + '\u00d7 slower</b>. Great for practice.',
    },
    dt: {
      name: 'DOUBLE TIME', short: 'DT', tag: DT_RATE + '\u00d7 SPEED', c: '#9a63ff', c2: '#5f33b8',
      desc: 'The song and the notes run <b>' + DT_RATE + '\u00d7 faster</b>.',
    },
    nc: {
      name: 'NIGHTCORE', short: 'NC', tag: NC_RATE + '\u00d7 + PITCH', c: '#ff6f91', c2: '#b8355a',
      desc: 'Like Double Time (<b>' + NC_RATE + '\u00d7</b>) but the <b>pitch rises</b> too, just like a nightcore edit.',
    },
    mr: {
      name: 'MIRROR', short: 'MR', tag: 'LEFT \u2194 RIGHT', c: '#2db6e8', c2: '#16799f',
      desc: 'Lanes are <b>flipped left \u2194 right</b>. Lane 1 becomes lane 4 and lane 2 becomes lane 3.',
    },
    rd: {
      name: 'RANDOM', short: 'RD', tag: 'SHUFFLED', c: '#e8a317', c2: '#a06a00',
      desc: 'Lanes are <b>shuffled</b> at random. The same shuffle is used for the whole song and changes every run.',
    },
  };

  const ICONS = {
    auto: 'M12 2a1 1 0 0 1 1 1v1.07A7 7 0 0 1 19 11v1h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-1H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1v-1a7 7 0 0 1 6-6.93V3a1 1 0 0 1 1-1zM9 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM9.5 16h5v1.3h-5z',
    nf: 'M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3zM10.6 14.7l5.1-5.1-1.2-1.2-3.9 3.9-1.6-1.6-1.2 1.2 2.8 2.8z',
    sd: 'M12 2C7.6 2 4 5.3 4 9.4c0 2.4 1.2 4.5 3 5.8V19a1 1 0 0 0 1 1h1v2h2v-2h2v2h2v-2h1a1 1 0 0 0 1-1v-3.8c1.8-1.3 3-3.4 3-5.8C20 5.3 16.4 2 12 2zM8.8 8.3a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zm6.4 0a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM12 12.6l1.3 2.4h-2.6z',
    pf: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z',
    ez: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
    hr: 'M13.2 2L4.5 13.4h5.7L9 22l9.5-12.2h-6z',
    hd: 'M12 2a8 8 0 0 0-8 8v12l2.7-2.3L9.3 22 12 19.7 14.7 22l2.6-2.3L20 22V10a8 8 0 0 0-8-8zM9 8.6a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zm6 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z',
    fl: 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z',
    ht: 'M6 2h12v5.2L13.6 12l4.4 4.8V22H6v-5.2l4.4-4.8L6 7.2V2zm2.4 2.4v2.1L12 10.4l3.6-3.9V4.4zM12 13.6l-3.6 3.9v2.1h7.2v-2.1z',
    dt: 'M3.5 6l8 6-8 6V6zm9 0l8 6-8 6V6z',
    nc: 'M20.6 14.6A9 9 0 0 1 9.4 3.4a9 9 0 1 0 11.2 11.2z',
    mr: 'M2 19L9 5v14zM22 19L15 5v14zM11 4h2v3h-2zM11 9h2v3h-2zM11 14h2v3h-2zM11 19h2v2h-2z',
    rd: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 6.6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8 14.4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
    mods: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  };
  const ic = (name, cls) => '<svg class="md-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill-rule="evenodd" clip-rule="evenodd" d="' + ICONS[name] + '"/></svg>';
  const gi = (name) => (window.Icon ? window.Icon.svg(name) : '');

  /* ------------------------------- STATE -------------------------------- */
  const state = {};
  ORDER.forEach((id) => { state[id] = false; });

  // Dalam satu grup hanya satu mod yang boleh aktif (yang pertama menurut ORDER dipertahankan).
  function sanitize() {
    GROUPS.forEach((g) => {
      let seen = false;
      g.ids.forEach((id) => {
        if (!state[id]) return;
        if (seen) state[id] = false; else seen = true;
      });
    });
  }
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      ORDER.forEach((id) => { state[id] = o[id] === true; });
    } catch (e) {  }
    sanitize();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {  } }

  // Pengali point gabungan semua mod yang aktif (dikalikan, dibulatkan 2 desimal). AUTOPLAY = 0.
  const pointMult = (s) => {
    s = s || state;
    if (s.auto) return 0;
    let m = 1;
    ORDER.forEach((id) => { if (s[id]) m *= PTS[id]; });
    return Math.round(m * 100) / 100;
  };
  const snapshot = () => Object.assign({}, state);
  const list = (s) => { s = s || state; return ORDER.filter((id) => !!s[id]); };
  const rateOf = (s) => { s = s || state; return s.dt ? DT_RATE : s.nc ? NC_RATE : s.ht ? HT_RATE : 1; };

  function emit() {
    syncButton();
    try { window.dispatchEvent(new CustomEvent('mods:change', { detail: snapshot() })); } catch (e) {  }
  }

  // Menyalakan / mematikan satu mod. Mod lain dalam grup yang sama otomatis dilepas.
  function toggle(id) {
    if (!DEFS[id]) return null;
    let replaced = null;
    const on = !state[id];
    const g = groupOf(id);
    if (on && g) {
      g.ids.forEach((m) => { if (m !== id && state[m]) { state[m] = false; replaced = m; } });
    }
    state[id] = on;
    save();
    emit();
    return { id, on, replaced };
  }
  function clear() {
    const had = list().length > 0;
    ORDER.forEach((id) => { state[id] = false; });
    save();
    emit();
    return had;
  }

  /* ------------------------------ HELPERS ------------------------------- */
  const reduced = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  const an = (store, el, kf, o) => {
    if (!el || !el.animate) return null;
    try { const a = el.animate(kf, o); store.push(a); return a; } catch (e) { return null; }
  };
  const cancelAll = (store) => { store.forEach((a) => { try { a.cancel(); } catch (e) {  } }); store.length = 0; };
  const sfx = (name, a) => { try { ensureAudio(); UI_SND[name](a); } catch (e) {  } };
  const vib = (ms) => { try { buzz(ms); } catch (e) {  } };

  function chipsHtml(s, full) {
    return list(s).map((id) => {
      const d = DEFS[id];
      return '<span class="md-chip" data-mod="' + id + '" title="' + d.name + '" style="--mc:' + d.c + ';--mc2:' + d.c2 + '">' + (full ? d.name : d.short) + '</span>';
    }).join('');
  }

  // Tombol MODS di modal "PLAY THIS SONG?": label berubah mengikuti mod yang aktif.
  function syncButton() {
    const l = list();
    document.querySelectorAll('.cp-mods').forEach((b) => {
      const t = b.querySelector('.cp-mods-t');
      if (t) t.textContent = l.length ? l.map((id) => DEFS[id].short).join('+') : 'MODS';
      b.classList.toggle('on', l.length > 0);
      b.setAttribute('aria-label', l.length ? 'Mods: ' + l.map((id) => DEFS[id].name).join(', ') : 'Mods');
    });
  }
  const buttonInner = () => ic('mods') + '<span class="cp-mods-t">MODS</span>';

  /* -------------------------------- HUD --------------------------------- */
  // Chip kecil di bawah life bar selama bermain (tidak menutupi lintasan).
  const hudEl = document.createElement('div');
  hudEl.id = 'mods-hud';
  hudEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(hudEl);
  let hudHas = false, hudWant = false;
  // Di dalam game mod ditampilkan sebagai lencana ikon bulat (nama lengkap ada di title).
  function badgesHtml(s) {
    return list(s).map((id) => {
      const d = DEFS[id];
      return '<span class="md-badge" data-mod="' + id + '" title="' + d.name + '" style="--mc:' + d.c + ';--mc2:' + d.c2 + '">' + ic(id) + '</span>';
    }).join('');
  }
  function hud(s) {
    hudEl.innerHTML = badgesHtml(s);
    hudHas = list(s).length > 0;
    hudEl.classList.toggle('show', hudHas && hudWant);
  }
  function hudVisible(v) {
    hudWant = !!v;
    hudEl.classList.toggle('show', hudHas && hudWant);
  }

  /* ------------------------------- PANEL -------------------------------- */
  let root = null, backdrop, bg, xBtn, tipEl, tipIn, sumEl, resetBtn;
  const cards = {};
  let st = 'closed', host = null, closeTimer = 0, shown = [];
  const anims = [], fx = [];
  // Tooltip info mod: muncul di dekat kursor (mengikuti kursor), atau di atas kartu untuk sentuhan / keyboard.
  let tipId = null, tipKey = '', tipMsg = '', tipNote = '', tipAnchor = null, tipX = 0, tipY = 0, tipTimer = 0, tipHideTimer = 0, ptrType = 'mouse';

  const multCls = (id) => (PTS[id] > 1 ? 'up' : PTS[id] < 1 ? 'down' : '');
  function cardHtml(id) {
    const d = DEFS[id];
    return '<button type="button" class="md-card" data-mod="' + id + '" aria-pressed="false" style="--mc:' + d.c + ';--mc2:' + d.c2 + '">' +
      '<span class="md-check">' + gi('check') + '</span>' +
      '<i class="md-key">' + KEYLABELS[ORDER.indexOf(id)] + '</i>' +
      '<span class="md-ico">' + ic(id) + '</span>' +
      '<b class="md-name">' + d.name + '</b>' +
      '<span class="md-tag">' + d.tag + '</span>' +
      '<span class="md-mult ' + multCls(id) + '">' + fmtMult(PTS[id]) + ' PTS' + '</span>' +
      '</button>';
  }

  function groupHtml(g) {
    return '<div class="md-group md-g-' + g.id + '" data-group="' + g.id + '" data-n="' + g.ids.length + '">' +
      '<div class="md-gl"><span>' + g.label + '</span><em>' + g.hint + '</em></div>' +
      '<div class="md-cards">' + g.ids.map(cardHtml).join('') + '</div>' +
      '</div>';
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'mods-panel';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'md-title');
    root.innerHTML =
      '<div class="md-backdrop"></div>' +
      '<div class="md-box">' +
        '<div class="md-bg"></div>' +
        '<button type="button" class="md-x" aria-label="Close">' + gi('close') + '</button>' +
        '<div class="md-head">' +
          '<div class="md-title" id="md-title">' + ic('mods') + '<span>MODS</span></div>' +
          '<div class="md-sub">Pick one mod per group. Mods from different groups stack. Hover or tap a mod to see what it does.</div>' +
        '</div>' +
        '<div class="md-grid">' +
          ROWS.map((row) => '<div class="md-row">' + row.map((gid) => groupHtml(groupById(gid))).join('') + '</div>').join('') +
        '</div>' +
        '<div class="md-foot">' +
          '<div class="md-sum"></div>' +
          '<button type="button" class="md-reset">' + gi('refresh') + '<span>RESET</span></button>' +
                  '</div>' +
      '</div>' +
      '<div class="md-tip" role="tooltip"><div class="md-tip-in"></div></div>';
    document.body.appendChild(root);

    backdrop = root.querySelector('.md-backdrop');
    bg = root.querySelector('.md-bg');
    xBtn = root.querySelector('.md-x');
    tipEl = root.querySelector('.md-tip');
    tipIn = tipEl.firstChild;
    sumEl = root.querySelector('.md-sum');
    resetBtn = root.querySelector('.md-reset');
    ORDER.forEach((id) => { cards[id] = root.querySelector('.md-card[data-mod="' + id + '"]'); });

    ORDER.forEach((id) => {
      const el = cards[id];
      el.addEventListener('click', (e) => pick(id, e));
      // Mouse: tooltip muncul di dekat kursor dan ikut bergerak.
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || st !== 'open') return;
        tipShow(id, { x: e.clientX, y: e.clientY });
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || tipId !== id || tipAnchor) return;
        tipX = e.clientX; tipY = e.clientY;
        tipPlace();
      });
      el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') tipHide(false); });
      // Keyboard (Tab): tooltip menempel di atas kartu yang difokuskan.
      el.addEventListener('focus', () => {
        if (st !== 'open' || !el.matches(':focus-visible')) return;
        tipShow(id, { anchor: el });
      });
      el.addEventListener('blur', () => tipHide(true));
    });
    root.addEventListener('pointerdown', (e) => { ptrType = e.pointerType || 'mouse'; }, true);
    root.querySelector('.md-grid').addEventListener('scroll', () => tipHide(true), { passive: true });
    xBtn.addEventListener('click', () => close());
    backdrop.addEventListener('click', () => close());
    resetBtn.addEventListener('click', () => {
      if (st !== 'open' || !list().length) return;
      const before = list();
      clear();
      sfx('chip', 0);
      vib(10);
      before.forEach((id) => an(fx, cards[id], [{ scale: '1' }, { scale: '.93', offset: .4 }, { scale: '1' }], { duration: 280, easing: 'ease-out' }));
      render(false);
      tipShow(null, { msg: 'All mods cleared', anchor: resetBtn, auto: 1600 });
    });
  }

  /* ----------------------------- TOOLTIP INFO ----------------------------- */
  function tipModHtml(id, note) {
    const d = DEFS[id], m = PTS[id], on = !!state[id];
    const pts = id === 'auto'
      ? '<span class="md-pts none">NO POINTS</span>'
      : '<span class="md-pts ' + multCls(id) + '">' + fmtMult(m) + ' PTS</span>';
    const hint = id === 'auto' ? '' : m > 1 ? 'Harder, more points' : m < 1 ? 'Easier, fewer points' : 'Normal points';
    return '<div class="md-tip-head">' +
        '<span class="md-tip-ico">' + ic(id) + '</span>' +
        '<span class="md-tip-ttl"><b>' + d.name + '</b><em>' + d.tag + '</em></span>' +
        '<span class="md-tip-st ' + (on ? 'on' : 'off') + '">' + (on ? 'ON' : 'OFF') + '</span>' +
      '</div>' +
      '<p class="md-tip-desc">' + d.desc + '</p>' +
      (note ? '<p class="md-tip-note">' + note + '</p>' : '') +
      '<div class="md-tip-foot">' + pts + (hint ? '<span class="md-tip-hint">' + hint + '</span>' : '') + '</div>';
  }
  // mode: 'fresh' = baru muncul (animasi penuh), 'swap' = pindah ke mod lain (animasi singkat), 'none' = hanya menyegarkan isi
  function tipRender(mode) {
    if (!tipIn) return;
    mode = mode || 'none';
    if (mode !== 'none') { tipIn.dataset.anim = ''; void tipIn.offsetWidth; }   // paksa animasi mulai dari awal
    tipIn.dataset.anim = mode;
    if (tipMsg) {
      tipIn.style.setProperty('--mc', '#7b4ae0');
      tipIn.style.setProperty('--mc2', '#5632ad');
      tipIn.classList.add('msg');
      tipIn.innerHTML = '<p class="md-tip-msg">' + tipMsg + '</p>';
      return;
    }
    const d = DEFS[tipId];
    if (!d) return;
    tipIn.style.setProperty('--mc', d.c);
    tipIn.style.setProperty('--mc2', d.c2);
    tipIn.classList.remove('msg');
    tipIn.innerHTML = tipModHtml(tipId, tipNote);
  }
  // Posisi: di kanan-bawah kursor; kalau mentok tepi layar otomatis pindah ke kiri / atas.
  function tipPlace() {
    if (!tipEl || (!tipId && !tipMsg)) return;
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const vw = window.innerWidth, vh = window.innerHeight, m = 8;
    let x, y, ox = '0%', oy = '0%';              // titik asal animasi: sudut yang paling dekat dengan kursor
    if (tipAnchor) {
      const r = tipAnchor.getBoundingClientRect();
      x = r.left + r.width / 2 - w / 2;
      y = r.top - h - 10;
      ox = '50%'; oy = '100%';
      if (y < m) { y = r.bottom + 10; oy = '0%'; }
    } else {
      const gap = 18;
      x = tipX + gap;
      y = tipY + gap;
      if (x + w > vw - m) { x = tipX - gap - w; ox = '100%'; }
      if (y + h > vh - m) { y = tipY - gap - h; oy = '100%'; }
    }
    if (tipIn) tipIn.style.transformOrigin = ox + ' ' + oy;
    x = Math.max(m, Math.min(x, vw - w - m));
    y = Math.max(m, Math.min(y, vh - h - m));
    tipEl.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
  }
  // opts: { x, y } ikut kursor | { anchor } menempel di elemen | { note } catatan tambahan | { msg } teks saja | { auto } ms hilang otomatis
  function tipShow(id, opts) {
    if (!tipEl) return;
    opts = opts || {};
    clearTimeout(tipTimer);
    clearTimeout(tipHideTimer);
    const prevKey = tipEl.classList.contains('show') ? tipKey : '';
    tipId = id;
    tipMsg = opts.msg || '';
    tipNote = opts.note || '';
    tipAnchor = opts.anchor || null;
    tipKey = id || ('msg:' + tipMsg);
    if (typeof opts.x === 'number') { tipX = opts.x; tipY = opts.y; }
    tipPlace();
    tipRender(!prevKey ? 'fresh' : prevKey !== tipKey ? 'swap' : 'none');
    tipPlace();
    tipEl.classList.add('show');
    if (opts.auto) tipTimer = setTimeout(() => tipHide(true), opts.auto);
  }
  function tipHide(now) {
    clearTimeout(tipTimer);
    clearTimeout(tipHideTimer);
    const go = () => {
      tipId = null; tipKey = ''; tipMsg = ''; tipNote = ''; tipAnchor = null;
      if (tipEl) tipEl.classList.remove('show');
      if (tipIn) tipIn.dataset.anim = '';
    };
    if (now) go(); else tipHideTimer = setTimeout(go, 60);
  }
  window.addEventListener('resize', () => tipHide(true));

  // Sinkronkan tampilan kartu + ringkasan dengan state.
  function render(animateChips) {
    const l = list();
    ORDER.forEach((id) => {
      const on = !!state[id];
      cards[id].classList.toggle('on', on);
      cards[id].setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    resetBtn.disabled = l.length === 0;
    if (!l.length) {
      sumEl.innerHTML = '<span class="md-none">No mods selected</span>';
    } else {
      const pm = pointMult();
      sumEl.innerHTML = chipsHtml(null, true) +
        '<span class="md-total ' + (pm > 1 ? 'up' : pm < 1 ? 'down' : '') + '"><i>P</i>' + (pm === 0 ? 'NO POINTS' : 'POINTS ' + fmtMult(pm)) + '</span>';
      if (animateChips && !reduced()) {
        Array.from(sumEl.children).forEach((chip) => {
          if (shown.indexOf(chip.dataset.mod) >= 0) return;
          an(fx, chip, [
            { opacity: 0, scale: '.5' },
            { opacity: 1, scale: '1.08', offset: .65 },
            { opacity: 1, scale: '1' },
          ], { duration: 380, easing: EASE_SPRING, fill: 'backwards' });
        });
      }
    }
    shown = l;
    if (tipId && !tipMsg) tipRender();
  }

  function pick(id, ev) {
    if (st !== 'open' || !DEFS[id]) return;
    const r = toggle(id);
    if (!r) return;
    const card = cards[id];
    render(true);
    // Info setelah memilih: mouse = tetap di dekat kursor, sentuhan / keyboard = di atas kartu lalu hilang sendiri.
    const viaMouse = !!ev && ev.type === 'click' && ev.detail > 0 && (ev.pointerType || ptrType) === 'mouse';
    let note = '';
    if (r.on) {
      sfx('chip', 2);
      vib(14);
      card.classList.remove('just');
      void card.offsetWidth;
      card.classList.add('just');
      if (!reduced()) {
        an(fx, card, [
          { scale: '1' }, { scale: '.9', offset: .22 }, { scale: '1.07', offset: .6 }, { scale: '1' },
        ], { duration: 420, easing: 'ease-out' });
        an(fx, card.querySelector('.md-ico'), [
          { rotate: '0deg', scale: '.8' }, { rotate: '-14deg', scale: '1.18', offset: .45 }, { rotate: '6deg', scale: '1', offset: .75 }, { rotate: '0deg', scale: '1' },
        ], { duration: 520, easing: EASE_SPRING });
      }
      if (r.replaced) {
        const old = cards[r.replaced];
        const g = groupOf(id);
        if (old && !reduced()) an(fx, old, [{ scale: '1' }, { scale: '.9', offset: .4 }, { scale: '1' }], { duration: 300, easing: 'ease-out' });
        note = 'Replaced <b>' + DEFS[r.replaced].name + '</b>. Only one ' + (g ? g.label.toLowerCase() : 'mod') + ' mod at a time.';
      }
    } else {
      sfx('chip', 0);
      vib(8);
      if (!reduced()) an(fx, card, [{ scale: '1' }, { scale: '.94', offset: .4 }, { scale: '1' }], { duration: 260, easing: 'ease-out' });
    }
    if (viaMouse) tipShow(id, { x: ev.clientX, y: ev.clientY, note });
    else tipShow(id, { anchor: card, note, auto: note ? 2800 : 2200 });
  }

  function acquireHost() {
    host = document.getElementById('confirm-play');
    if (host) { host.classList.add('behind'); host.inert = true; }
  }
  function releaseHost() {
    if (host) { host.classList.remove('behind'); host.inert = false; host = null; }
  }

  function playIn() {
    cancelAll(anims);
    if (reduced()) { an(anims, root, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' }); return; }
    an(anims, backdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    an(anims, bg, [
      { opacity: 0, transform: 'translateY(28px) scale(.92)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 640, easing: EASE_SOFT, fill: 'backwards' });
    const rise = (els, from, step, o) => els.forEach((el, i) => an(anims, el, [
      { opacity: 0, translate: '0 16px', scale: '.9' },
      { opacity: 1, translate: '0 0', scale: '1' },
    ], Object.assign({ duration: 520, delay: from + i * step, easing: EASE_SPRING, fill: 'backwards' }, o || {})));
    an(anims, xBtn, [
      { opacity: 0, rotate: '-90deg', scale: '.4' },
      { opacity: 1, rotate: '0deg', scale: '1' },
    ], { duration: 560, delay: 260, easing: EASE_SPRING, fill: 'backwards' });
    rise([root.querySelector('.md-head')], 140, 0, { easing: EASE_SOFT, duration: 520 });
    rise(Array.from(root.querySelectorAll('.md-gl')), 220, 50, { easing: EASE_SOFT, duration: 460 });
    rise(ORDER.map((id) => cards[id]), 250, 38);
    rise([root.querySelector('.md-foot')], 640, 70, { easing: EASE_SOFT, duration: 480 });
  }

  function playOut() {
    cancelAll(anims);
    cancelAll(fx);
    if (reduced()) {
      an(anims, root, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
      return 130;
    }
    an(anims, backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 360, delay: 90, easing: 'ease-in', fill: 'forwards' });
    an(anims, bg, [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(22px) scale(.94)' },
    ], { duration: 340, delay: 40, easing: EASE_IN, fill: 'forwards' });
    const parts = [root.querySelector('.md-head'), xBtn, root.querySelector('.md-foot')]
      .concat(Array.from(root.querySelectorAll('.md-gl')), ORDER.map((id) => cards[id]));
    parts.forEach((el, i) => an(anims, el, [
      { opacity: 1, translate: '0 0' },
      { opacity: 0, translate: '0 10px' },
    ], { duration: 210, delay: Math.min(i, 8) * 12, easing: 'ease-in', fill: 'forwards' }));
    return 400;
  }

  function open() {
    if (st !== 'closed') return false;
    build();
    st = 'open';
    clearTimeout(closeTimer);
    shown = list();
    render(false);
    tipHide(true);
    acquireHost();
    root.classList.add('show');
    playIn();
    sfx('ask');
    setTimeout(() => { if (st === 'open') xBtn.focus({ preventScroll: true }); }, 100);
    return true;
  }

  function close() {
    if (st !== 'open') return false;
    st = 'closing';
    tipHide(true);
    releaseHost();                       // modal PLAY di belakang kembali terang sambil panel memudar
    sfx('close');
    const dur = playOut();
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      cancelAll(anims);
      cancelAll(fx);
      root.classList.remove('show');
      st = 'closed';
      const btn = document.querySelector('#confirm-play.show .cp-mods');
      if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) {  } }
    }, dur + 30);
    return true;
  }

  // Esc = tutup. 1-9, 0, Q, W, E = nyalakan / matikan mod sesuai urutan kartu.
  function onKey(e) {
    if (e.code === 'Escape') { e.preventDefault(); close(); return; }
    if (st !== 'open') return;
    const code = e.code.replace(/^Numpad(\d)$/, 'Digit$1');
    const i = KEYCODES.indexOf(code);
    if (i >= 0 && i < ORDER.length) { e.preventDefault(); pick(ORDER[i]); }
  }

  load();

  window.Mods = {
    HT_RATE, DT_RATE, NC_RATE, TUNE, ORDER, MAIN, GROUPS, DEFS,
    snapshot, list, rate: rateOf,
    has: (id) => !!state[id],
    any: () => list().length > 0,
    groupOf, toggle, clear,
    open, close, onKey,
    isOpen: () => st !== 'closed',
    PTS, pointMult, fmtMult,
    chipsHtml, badgesHtml, hud, hudVisible, syncButton, buttonInner,
  };
})();