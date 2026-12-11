/* ==========================================================================
   NEW PLAYER NOTICE
   --------------------------------------------------------------------------
   Modal INFO untuk pemain baru. Gaya ada di styles/notices/new-player-notice.css.
   ========================================================================== */

(function newPlayerNotice() {
  const IOS_ONLY = false;
  const KEY = 'jeketi.iosNotice';
  const MSG = 'maaf kalo beberapa device ios ga ada suara lagunya atau notes ga sesuai sama beat, sampai saat ini belum ada fix... tolong main di device lain atau laptop dulu ya huhuhu';
  if (IOS_ONLY && !IS_IOS) return;
  try { if (localStorage.getItem(KEY)) return; } catch (e) {  }
  let sawStarter = false, timer = 0;
  const needsStarter = () => { try { return !!(window.Packs && Packs.needsStarter()); } catch (e) { return false; } };
  // ---- tampilan modal INFO (animasi masuk / keluar, semua gaya ada di app/styles/notices/new-player-notice.css) ----
  // Urutan masuk: latar memburam -> kartu melompat naik (pegas) -> ikon "i" berputar masuk + cincin berdenyut
  // -> huruf judul jatuh satu per satu -> kata pesan muncul berurutan -> tombol OK memantul masuk -> kilau menyapu.
  // Keluar: kartu menyusut naik & memudar, latar jernih lagi. Mode "kurangi gerakan" = tanpa animasi.
  const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/></svg>';
  const show = () => {
    if (document.querySelector('.inf-ov')) return;
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const letters = 'INFO'.split('').map((c, i) => '<i style="--i:' + i + '">' + c + '</i>').join('');
    const words = MSG.split(/(\s+)/).filter((w) => w !== '');
    let n = 0;
    const msgHtml = words.map((w) => /^\s+$/.test(w) ? w : '<i style="--i:' + (n++) + '">' + esc(w) + '</i>').join('');
    const okAt = (0.85 + n * 0.035 + 0.35).toFixed(2) + 's';
    const sparks = [[8, 14, 9, 1.0], [93, 22, 12, 1.5], [4, 62, 7, 2.1], [97, 70, 9, 1.2], [20, 96, 11, 1.8], [80, 98, 8, 2.4], [50, -4, 8, 1.4]]
      .map((p) => '<span class="inf-sp" style="--x:' + p[0] + '%;--y:' + p[1] + '%;--s:' + p[2] + 'px;--d:' + p[3] + 's">' + SPARK + '</span>').join('');
    const el = document.createElement('div');
    el.className = 'inf-ov';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'inf-t');
    el.innerHTML = '<div class="inf-burst"></div><div class="inf-card" style="--ok:' + okAt + '">' +
      '<div class="inf-shine"></div>' + sparks +
      '<div class="inf-ico"><b>i</b></div>' +
      '<div class="inf-title" id="inf-t" aria-label="INFO">' + letters + '</div>' +
      '<div class="inf-msg">' + msgHtml + '</div>' +
      '<button type="button" class="inf-ok">OK</button></div>';
    const btn = el.querySelector('.inf-ok');
    let closing = false;
    const onKey = (e) => {
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape' || e.code === 'Space') {
        e.preventDefault(); e.stopPropagation(); close();
      }
    };
    const close = () => {
      if (closing) return;
      closing = true;
      try { localStorage.setItem(KEY, '1'); } catch (e) {  }
      window.removeEventListener('keydown', onKey, true);
      el.classList.add('out');
      let gone = false;
      const rm = () => { if (gone) return; gone = true; el.remove(); };
      el.addEventListener('animationend', (ev) => { if (ev.target === el) rm(); });
      setTimeout(rm, 480);
    };
    btn.addEventListener('click', close);
    window.addEventListener('keydown', onKey, true);
    document.body.appendChild(el);
  };
  timer = setInterval(() => {
    if (needsStarter()) { sawStarter = true; return; }
    if (!sawStarter) return;
    const onSongSelect = menuScreen.style.display !== 'none' && mode === 'idle' && !document.getElementById('pack-overlay');
    if (!onSongSelect) return;
    clearInterval(timer);
    setTimeout(show, 600);
  }, 700);
})();
