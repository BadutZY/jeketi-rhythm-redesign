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
//  Dimuat SETELAH legacy/game, jadi kartu lagu (#song-grid .song-card) sudah ada.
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
    '<path d="M12 7.2V12l3.2 2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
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

  /* ---------- badge di kartu ---------- */
  function decorate(card) {
    var song = card && card._song;
    var cover = card && card.querySelector('.song-cover');
    if (!song || !cover) return;
    var sec = secondsOf(song);
    var badge = cover.querySelector('.song-duration');
    if (!sec) {
      if (badge) badge.remove();
      request(song, card.classList.contains('selected'));
      return;
    }
    var text = fmt(sec);
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'song-duration';
      badge.innerHTML = CLOCK_SVG + '<span class="song-duration-t"></span>';
      cover.appendChild(badge);
    }
    var t = badge.querySelector('.song-duration-t');
    if (t.textContent !== text) t.textContent = text;
    badge.setAttribute('aria-label', 'Durasi ' + text);
    badge.title = 'Durasi lagu ' + text;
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
        var added = list[i].addedNodes;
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