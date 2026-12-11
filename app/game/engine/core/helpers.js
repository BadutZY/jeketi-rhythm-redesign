/* ==========================================================================
   HELPERS
   --------------------------------------------------------------------------
   Utilitas umum tanpa state: escape HTML, animasi angka, format angka,
   label lagu dan pemasangan gambar cover.
   ========================================================================== */

const NUM_FMT = new Intl.NumberFormat();

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function animateNumber(el, target, duration = 1000, fmt) {
  const token = el._numTok = (el._numTok || 0) + 1;
  const start = performance.now();
  const format = fmt || (v => Math.round(v).toLocaleString());
  function tick() {
    if (el._numTok !== token) return;
    const t = Math.min(1, (performance.now() - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = format(target * eased);
    if (t < 1) requestAnimationFrame(tick);
  }
  el.textContent = format(0);
  tick();
}

function songLabel() {
  if (!currentSong) return '';
  return currentSong.title + (currentSong.artist ? ' — ' + currentSong.artist : '');
}

function setCoverImage(el, song) {
  if (!el) return;
  el.innerHTML = '';
  if (song && song.cover) {
    const img = document.createElement('img');
    img.src = song.cover;
    img.alt = '';
    img.onerror = () => {
      el.innerHTML = '<div class="results-cover-fallback">' + Icon.svg('note') + '</div>';
    };
    el.appendChild(img);
  } else {
    el.innerHTML = '<div class="results-cover-fallback">' + Icon.svg('note') + '</div>';
  }
}
