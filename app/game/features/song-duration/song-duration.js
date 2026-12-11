// =====================================================================
//  DURASI LAGU di kartu pilih lagu  (badge "jam" di pojok kanan atas cover)
// =====================================================================
//  OTOMATIS: durasi dibaca langsung dari file audio tiap lagu (field `audio` di
//  app/game/data/songs.js). Tidak perlu mengisi apa pun secara manual -> lagu baru
//  atau file .ogg yang diganti langsung tampil dengan durasi yang benar.
//
//  Cara baca: header OGG (8 KB awal) + 64 KB terakhir file -> sample rate & posisi
//  sampel terakhir, persis seperti ffprobe. Tidak bergantung pada tebakan browser.
//  Kalau server tidak mendukung Range request, file diunduh utuh sekali (masuk cache
//  browser, jadi tidak terbuang saat lagu dimainkan). File non-OGG memakai metadata <audio>.
//  Format m:ss, dibulatkan ke BAWAH -> sama persis dengan total waktu di menu pause.
//  Dimuat SETELAH bundle engine, jadi kartu lagu (#song-grid .song-card) sudah ada.
//
//  ANIMASI: badge tidak lagi dibuat/dihapus mendadak. Badge muncul dengan animasi pegas
//  (pop + putaran jarum jam + hitung naik angka + kilau) tepat saat kartunya terlihat di layar
//  (IntersectionObserver), menunggu animasi intro menu selesai, dan memutar ulang animasi
//  masuk saat modal Play Song ditutup (berbarengan dengan tombol play). Saat modal dibuka,
//  badge dianimasikan hilang. Gaya animasi ada di app/styles/song-select/song-duration.css.
// =====================================================================
window.SongDuration = (function () {
  var grid = document.getElementById('song-grid');
  var cache = {};       // url audio -> detik
  var waiting = {};     // url audio -> true selama sedang dibaca
  var failed = {};      // url audio -> jumlah gagal
  var queue = [];
  var active = 0, MAX_PARALLEL = 3, MAX_RETRY = 2;

  var CLOCK_SVG =
    '<svg class="song-duration-ico" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
    '<g class="song-duration-hand">' +
    '<path d="M12 7.2V12l3.2 2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</g>' +
    '</svg>';

  function fmt(sec) {
    var t = Math.max(0, Math.floor(Number(sec) || 0));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }

  function valid(sec) {
    return typeof sec === 'number' && isFinite(sec) && sec > 0;
  }

  function urlOf(song) {
    return song && song.audio ? String(song.audio) : '';
  }

  function secondsOf(song) {
    var u = urlOf(song);
    return u && valid(cache[u]) ? cache[u] : 0;
  }

  /* ---------- baca durasi dari file audio ---------- */
  function pump() {
    while (active < MAX_PARALLEL && queue.length) {
      var url = queue.shift();
      active++;
      measure(url, function () { active--; pump(); });
    }
  }

  function measure(url, done) {
    function finish(sec) {
      delete waiting[url];
      if (valid(sec)) cache[url] = sec;
      else failed[url] = (failed[url] || 0) + 1;
      refresh();
      done();
    }
    // 1) Cara utama: baca struktur file OGG (akurat, tidak tergantung server/browser).
    // 2) Cadangan (bukan OGG / gagal): metadata dari elemen <audio>.
    oggDuration(url).then(function (sec) {
      if (valid(sec)) finish(sec);
      else mediaDuration(url).then(finish);
    }, function () {
      mediaDuration(url).then(finish);
    });
  }

  /* --- OGG (Vorbis / Opus): durasi = granule halaman terakhir / sample rate --- */
  var HEAD_BYTES = 8192, TAIL_BYTES = 65536;

  function fetchRange(url, range) {
    return fetch(url, { headers: { Range: 'bytes=' + range } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer().then(function (buf) { return { partial: r.status === 206, bytes: new Uint8Array(buf) }; });
    });
  }

  function isOggS(b, i) {
    return b[i] === 0x4f && b[i + 1] === 0x67 && b[i + 2] === 0x67 && b[i + 3] === 0x53 && b[i + 4] === 0;
  }
  function u32(b, i) { return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + b[i + 3] * 16777216; }
  function u16(b, i) { return b[i] | (b[i + 1] << 8); }
  function granuleAt(b, i) {
    var lo = u32(b, i + 6), hi = u32(b, i + 10);
    if (lo === 0xffffffff && hi === 0xffffffff) return -1;   // halaman tanpa granule
    return hi * 4294967296 + lo;
  }

  // Info stream dari halaman pertama: sample rate, pre-skip (Opus), serial, granule awal
  function parseHead(b) {
    if (!isOggS(b, 0)) return null;
    var nseg = b[26], data = 27 + nseg, serial = u32(b, 14);
    var isVorbis = b[data] === 1 && String.fromCharCode(b[data + 1], b[data + 2], b[data + 3], b[data + 4], b[data + 5], b[data + 6]) === 'vorbis';
    if (isVorbis) return { rate: u32(b, data + 12), skip: 0, serial: serial };
    var magic = '';
    for (var k = 0; k < 8; k++) magic += String.fromCharCode(b[data + k]);
    if (magic === 'OpusHead') return { rate: 48000, skip: u16(b, data + 10), serial: serial };
    return null;
  }

  // Granule terbesar (halaman audio terakhir) dari potongan ujung file
  function lastGranule(b, serial) {
    for (var i = b.length - 27; i >= 0; i--) {
      if (!isOggS(b, i) || u32(b, i + 14) !== serial) continue;
      var g = granuleAt(b, i);
      if (g >= 0) return g;
    }
    return -1;
  }

  function oggDuration(url) {
    return fetchRange(url, '0-' + (HEAD_BYTES - 1)).then(function (head) {
      var info = parseHead(head.bytes);
      if (!info || !info.rate) return 0;
      var compute = function (tail) {
        var g = lastGranule(tail, info.serial);
        if (g <= 0) return 0;
        return (g - info.skip) / info.rate;
      };
      // Server tidak mendukung Range -> seluruh file sudah terunduh di "head"
      if (!head.partial) return compute(head.bytes);
      return fetchRange(url, '-' + TAIL_BYTES).then(function (tail) {
        return compute(tail.bytes);
      });
    });
  }

  /* --- cadangan: metadata <audio> (untuk mp3/m4a, atau kalau fetch diblokir) --- */
  function mediaDuration(url) {
    return new Promise(function (resolve) {
      var a = new Audio(), finished = false, timer = 0;
      function finish(sec) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        a.removeAttribute('src');
        try { a.load(); } catch (e) {  }
        resolve(sec);
      }
      a.preload = 'metadata';
      a.muted = true;
      a.addEventListener('loadedmetadata', function () {
        if (valid(a.duration)) { finish(a.duration); return; }
        a.addEventListener('durationchange', function () { if (valid(a.duration)) finish(a.duration); });
        try { a.currentTime = 1e7; } catch (e) { finish(0); }
      });
      a.addEventListener('error', function () { finish(0); });
      timer = setTimeout(function () { finish(0); }, 20000);
      a.src = url;
    });
  }

  function request(song, first) {
    var u = urlOf(song);
    if (!u || waiting[u] || valid(cache[u]) || (failed[u] || 0) >= MAX_RETRY) return;
    waiting[u] = true;
    if (first) queue.unshift(u); else queue.push(u);
    pump();
  }

  /* ---------- animasi badge ---------- */
  var menuEl = document.getElementById('menu-screen');
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var lastRevealAt = 0, staggerIdx = 0;

  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }

  // Angka menghitung naik dari 0:00 ke durasi sebenarnya (tabular-nums -> lebar tetap, tidak goyang).
  function countUp(el, sec, delayMs) {
    cancelAnimationFrame(el._sdRaf || 0);
    clearTimeout(el._sdTimer || 0);
    if (reduced) { el.textContent = fmt(sec); return; }
    el.textContent = '0:00';
    var dur = 750;
    el._sdTimer = setTimeout(function () {
      var t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur);
        el.textContent = fmt(sec * easeOutCubic(k));
        if (k < 1) el._sdRaf = requestAnimationFrame(step);
        else el.textContent = fmt(sec);
      })(t0);
    }, delayMs);
  }

  // Intro menu (kartu naik satu per satu) masih jalan -> tunda supaya animasi badge tidak terbuang.
  // Pemain baru: menu lagu ditahan (body.op-first) selama layar PILIH OSHI + starter pack,
  // jadi badge juga harus ikut tertahan (badge memaksa visibility: visible sehingga bisa
  // "bocor" tampil di atas layar oshi kalau tidak dijaga).
  function holdFirst() {
    return !!(document.body && document.body.classList.contains('op-first'));
  }

  function menuBusy(card) {
    return holdFirst() ||
      !!(menuEl && (menuEl.classList.contains('mn-in') || menuEl.classList.contains('mn-hold'))) ||
      !!(card && card.classList.contains('mn-rise'));
  }

  function playEnter(badge, delayMs) {
    var t = badge.querySelector('.song-duration-t');
    badge.style.setProperty('--sd-delay', (delayMs / 1000).toFixed(2) + 's');
    badge.classList.remove('sd-out');
    badge.classList.remove('sd-in');
    void badge.offsetWidth;                 // restart animasi CSS
    badge.classList.add('sd-in');
    badge._sdShown = true;
    if (t && badge._sdSec) countUp(t, badge._sdSec, delayMs + 120);
  }

  function reveal(card) {
    var badge = card.querySelector('.song-duration');
    if (!badge || badge._sdShown || badge._sdAway || !card._sdSeen) return;
    if (holdFirst()) return;               // ditahan sampai oshi dipilih (dilanjutkan oleh observer di bawah)
    if (menuBusy(card)) {
      if (badge._sdWait) return;
      badge._sdWait = true;
      setTimeout(function () { badge._sdWait = false; reveal(card); }, 140);
      return;
    }
    var now = performance.now();
    if (now - lastRevealAt > 450) staggerIdx = 0;
    lastRevealAt = now;
    var delay = card.classList.contains('selected') ? 0 : Math.min(staggerIdx++ * 90, 450);
    playEnter(badge, delay);
  }

  function hideBadge(badge) {
    if (!badge._sdShown) { badge.remove(); return; }
    badge._sdShown = false;
    badge.classList.remove('sd-in');
    badge.classList.add('sd-out');
    var done = function () { if (badge.classList.contains('sd-out')) badge.remove(); };
    if (reduced) done(); else { badge.addEventListener('animationend', done, { once: true }); setTimeout(done, 450); }
  }

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target._sdSeen = true; reveal(en.target); }
    });
  }, { threshold: 0.35 }) : null;

  /* ---------- sinkron dengan modal Play Song (#confirm-play) ---------- */
  // Buka modal  -> badge dianimasikan HILANG (jangan tertinggal di kartu setelah cover terbang).
  // Tutup modal -> badge MUNCUL lagi berbarengan dengan tombol play kartu (jeda sama dengan cpLabelsShow).
  var LBL_SEL = '.daily-badge, .song-treasure, .song-stamp, .song-best, .card-play-btn';
  var modalCard = null;

  function modalSourceCard() {
    var cv = grid && grid.querySelector('.song-cover.cp-src-empty');
    return (cv && cv.closest('.song-card')) || (grid && grid.querySelector('.song-card.selected')) || null;
  }

  function modalOpened() {
    var card = modalSourceCard();
    modalCard = card;
    var badge = card && card.querySelector('.song-duration');
    if (!badge || !badge._sdShown) return;
    var t = badge.querySelector('.song-duration-t');
    if (t) { cancelAnimationFrame(t._sdRaf || 0); clearTimeout(t._sdTimer || 0); if (badge._sdText) t.textContent = badge._sdText; }
    badge._sdShown = false;
    badge.classList.remove('sd-in', 'sd-out');
    void badge.offsetWidth;
    badge.classList.add('sd-away');
    badge._sdAway = true;
  }

  function modalClosed() {
    var card = modalCard || modalSourceCard();
    modalCard = null;
    if (!card) return;
    var badge = card.querySelector('.song-duration');
    if (!badge || !badge._sdAway) return;
    badge._sdAway = false;
    badge.classList.remove('sd-away');
    // tombol play adalah label terakhir di kartu -> ikut jeda animasinya (40ms + indeks * 85ms)
    var n = card.querySelectorAll(LBL_SEL).length;
    var delay = reduced ? 0 : 40 + Math.max(0, n - 1) * 85;
    playEnter(badge, delay);
  }

  /* ---------- sinkron dengan animasi masuk list lagu (features/transitions) ----------
     Kembali dari MY CARDS / CARD SHOP (atau dari layar judul) list lagu ditahan (.mn-hold) lalu tiap
     kartu naik (.mn-rise). Badge yang sudah tampil sebelumnya akan memutar ulang animasi CSS-nya
     begitu layar tampil lagi dan, karena badge memaksa visibility: visible, ia tampil SENDIRIAN
     sebelum list-nya. Maka: saat intro mulai, semua badge disembunyikan tanpa animasi; saat sebuah
     kartu mulai naik, badge-nya dimainkan berbarengan dengan kartu itu (jeda mengikuti jeda kartu). */
  function introOn() {
    return holdFirst() ||
      !!(menuEl && (menuEl.classList.contains('mn-in') || menuEl.classList.contains('mn-hold')));
  }

  function hideForIntro() {
    if (!grid) return;
    Array.prototype.forEach.call(grid.querySelectorAll('.song-duration'), function (badge) {
      if (badge._sdAway) return;
      var t = badge.querySelector('.song-duration-t');
      if (t) { cancelAnimationFrame(t._sdRaf || 0); clearTimeout(t._sdTimer || 0); if (badge._sdText) t.textContent = badge._sdText; }
      badge._sdShown = false;
      badge.classList.remove('sd-in', 'sd-out');
    });
  }

  function revealAllSeen() {
    if (!grid) return;
    Array.prototype.forEach.call(grid.querySelectorAll('.song-card'), function (card) { reveal(card); });
  }

  function cardRiseDelay(card) {
    var d = 0;
    try {
      var list = card.getAnimations ? card.getAnimations() : [];
      for (var i = 0; i < list.length; i++) {
        var dl = list[i].effect && list[i].effect.getTiming ? Number(list[i].effect.getTiming().delay) : 0;
        if (isFinite(dl)) { d = dl; break; }
      }
    } catch (e) {  }
    return d;
  }

  if (menuEl && grid && window.MutationObserver) {
    var introWas = introOn();
    var onIntroChange = function () {
      var on = introOn();
      if (on === introWas) return;
      introWas = on;
      if (on) hideForIntro(); else revealAllSeen();
    };
    new MutationObserver(onIntroChange).observe(menuEl, { attributes: true, attributeFilter: ['class'] });
    // body.op-first (pemain baru memilih oshi): badge disembunyikan dan baru dimainkan
    // bersama animasi masuk menu lagu setelah oshi dipilih.
    new MutationObserver(onIntroChange).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (introWas) hideForIntro();

    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var card = list[i].target;
        if (!card.classList || !card.classList.contains('song-card')) continue;
        var rising = card.classList.contains('mn-rise');
        if (!rising) { card._sdRise = false; continue; }
        if (card._sdRise) continue;
        card._sdRise = true;
        var badge = card.querySelector('.song-duration');
        if (!badge || badge._sdShown || badge._sdAway) continue;
        card._sdSeen = true;
        if (holdFirst()) continue;
        playEnter(badge, reduced ? 0 : cardRiseDelay(card) + 300);
      }
    }).observe(grid, { attributes: true, attributeFilter: ['class'], subtree: true });
  }

  var cpEl = document.getElementById('confirm-play');
  if (cpEl && grid) {
    var cpWas = cpEl.classList.contains('show');
    new MutationObserver(function () {
      var on = cpEl.classList.contains('show');
      if (on === cpWas) return;
      cpWas = on;
      if (on) modalOpened(); else modalClosed();
    }).observe(cpEl, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- badge di kartu ---------- */
  function decorate(card) {
    var song = card && card._song;
    var cover = card && card.querySelector('.song-cover');
    if (!song || !cover) return;
    var sec = secondsOf(song);
    var badge = cover.querySelector('.song-duration');
    if (!sec) {
      if (badge) hideBadge(badge);
      request(song, card.classList.contains('selected'));
      return;
    }
    var text = fmt(sec);
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'song-duration';
      badge.innerHTML = '<div class="song-duration-pill">' + CLOCK_SVG + '<span class="song-duration-t"></span></div>';
      cover.appendChild(badge);
    } else if (badge.classList.contains('sd-out')) {
      badge.classList.remove('sd-out');     // data kembali sebelum animasi keluar selesai
    }
    badge._sdSec = sec;
    var t = badge.querySelector('.song-duration-t');
    if (badge._sdText !== text) {
      badge._sdText = text;
      cancelAnimationFrame(t._sdRaf || 0);
      clearTimeout(t._sdTimer || 0);
      t.textContent = text;                 // kalau masih tersembunyi, angka diputar saat animasi masuk
    }
    badge.setAttribute('aria-label', 'Durasi ' + text);
    badge.title = 'Durasi lagu ' + text;
    if (!card._sdWatched) {
      card._sdWatched = true;
      if (io) io.observe(card);
      else { card._sdSeen = true; }
    }
    reveal(card);
  }

  function refresh() {
    if (!grid) return;
    Array.prototype.forEach.call(grid.querySelectorAll('.song-card'), decorate);
  }

  if (grid) {
    refresh();
    // buildMenu() bisa membangun ulang kartu -> pasang badge lagi otomatis.
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'attributes') continue;
        var added = m.addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType === 1 && n.classList.contains('song-card')) decorate(n);
        }
      }
    }).observe(grid, { childList: true });
    // Kalau sempat gagal (mis. jaringan putus), coba lagi saat menu pilih lagu dibuka.
    grid.addEventListener('pointerenter', refresh);
  }

  return { format: fmt, secondsOf: secondsOf, refresh: refresh };
})();