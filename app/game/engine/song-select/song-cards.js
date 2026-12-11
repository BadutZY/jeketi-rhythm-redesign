/* ==========================================================================
   SONG CARDS
   --------------------------------------------------------------------------
   Pembuatan kartu lagu di layar Pick a Song, stempel rekor dan pemilihan kartu.
   ========================================================================== */

function titleSizeClass(t) {
  t = String(t);
  const n = t.length;
  let k = n > 38 ? 3 : n > 32 ? 2 : n > 24 ? 1 : 0;
  if (n >= 28 && k < 3) {
    // long titles: pick the smallest shrink step whose word wrap fits the title box
    // (2 lines normally, 3 lines at the smallest step); catches long words like "Menggandeng"
    const words = t.split(/\s+/), scale = [1, 0.86, 0.74, 0.64];
    for (let j = k; j < 4; j++) {
      const cap = 11.5 / scale[j], maxLines = j === 3 ? 3 : 2;
      let lines = 1, cur = 0, ok = true;
      for (const w of words) {
        if (w.length > cap) { ok = false; break; }
        if (cur === 0) cur = w.length;
        else if (cur + 1 + w.length <= cap) cur += 1 + w.length;
        else { lines++; cur = w.length; }
      }
      if (ok && lines <= maxLines) { k = j; break; }
      k = j;
    }
  }
  return k ? ' tl-' + k : '';
}

function buildMenu() {
  setTimeout(() => Store.warmCovers(), 600);
  songGrid.innerHTML = '';
  const songs = Array.isArray(window.SONGS) ? window.SONGS : [];
  selectedSong = null;

  if (songs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'menu-empty';
    empty.textContent = 'No songs available';
    songGrid.appendChild(empty);
    return;
  }

  songs.forEach((song, i) => {
    const card = document.createElement('div');
    card.className = 'song-card';
    card.dataset.songId = song.id;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.style.setProperty('--card-delay', `${-(i * 0.4)}s`);

    const coverUrl = song.cover || '';
    const coverHtml = coverUrl
      ? `<div class="song-cover"><div class="song-cover-fallback">${Icon.svg('note')}</div><img src="${escapeHtml(coverUrl)}" alt="" decoding="async" onerror="this.remove()"></div>`
      : `<div class="song-cover"><div class="song-cover-fallback">${Icon.svg('note')}</div></div>`;

    const dailyBadge = (window.Daily && Daily.isFeatured(song.id)) ? '<div class="daily-badge">' + Icon.svg('star') + ' DAILY +50%</div>' : '';
    card.innerHTML = `
      ${dailyBadge}${coverHtml}
      <div class="song-info">
        <div class="song-card-title${titleSizeClass(song.title || song.id)}">${escapeHtml(song.title || song.id)}</div>
        <div class="song-card-artist">${escapeHtml(song.artist || '')}</div>
      </div>
      <button class="card-play-btn" type="button" aria-label="Play ${escapeHtml(song.title || song.id)}"><svg class="card-play-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.2v13.6a1 1 0 0 0 1.52.85l11-6.8a1 1 0 0 0 0-1.7l-11-6.8A1 1 0 0 0 8.5 5.2z" fill="currentColor"/></svg></button>
    `;

    card._song = song;
    card._idx = i;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.card-play-btn')) return;
      if (card !== selectedCardEl) selectCard(card, song);
      else playUiClick();
      centerCard(card, true);
    });

    card.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        if (e.target.closest('.card-play-btn')) return;
        e.preventDefault();
        if (card === selectedCardEl) { beginSong(song); return; }
        selectCard(card, song);
        centerCard(card, true);
      }
    });

    const playBtnInside = card.querySelector('.card-play-btn');
    playBtnInside.addEventListener('click', (e) => {
      e.stopPropagation();
      beginSong(song);
    });

    songGrid.appendChild(card);
  });

  updateCardBests();
}

function updateCardBests() {
  if (window.Shop && Shop.renderBest) Shop.renderBest();
  updateCardStamps();
}

function updateCardStamps() {
  songGrid.querySelectorAll('.song-card').forEach(card => {
    const song = card._song;
    const cover = card.querySelector('.song-cover');
    if (!song || !cover) return;
    let tg = cover.querySelector('.song-treasure');
    const found = !!(window.Treasure && Treasure.isFound(song.id));
    if (found && !tg) {
      tg = document.createElement('div');
      tg.className = 'song-treasure';
      tg.textContent = '\u2605 ' + Treasure.text(song.id).found;
      cover.appendChild(tg);
    } else if (!found && tg) tg.remove();
    const best = loadBest(song.id);
    const g = best && best.score > 0 ? (GRADE_RANK[best.grade] ? best.grade : 'C') : null;
    let st = cover.querySelector('.song-stamp');
    if (!g) { if (st) st.remove(); return; }
    if (!st) {
      st = document.createElement('div');
      cover.appendChild(st);
    }
    st.className = 'song-stamp g-' + g;
    st.textContent = g;
  });
}

/* --------------------------------------------------------------------------
   Animasi TUTUP tombol play saat kartu tidak lagi terpilih.
   Sebelumnya class .selected langsung dicabut sehingga tombol (dan cincin glow)
   hilang seketika. Sekarang kondisi visual saat itu (posisi bob, skala, opacity)
   dibaca dulu, lalu tombol mengecil + berputar sedikit + memudar dengan mulus
   dari kondisi tersebut, sehingga tidak ada patahan.
   -------------------------------------------------------------------------- */
const DESELECT_MS = 340;

function cancelDeselect(card) {
  if (!card) return;
  if (card._closeAnim) { try { card._closeAnim.cancel(); } catch (e) {  } card._closeAnim = null; }
  clearTimeout(card._closeTimer);
  card._closeTimer = 0;
  card.classList.remove('deselecting');
}

function deselectCard(card) {
  if (!card || !card.classList.contains('selected')) return;
  const btn = card.querySelector('.card-play-btn');
  let snap = null;

  if (btn && !reduceMotion && typeof btn.animate === 'function' && menuScreen.style.display !== 'none') {
    const cs = getComputedStyle(btn);
    const op = parseFloat(cs.opacity);
    if (op > 0.05) {
      snap = {
        transform: cs.transform && cs.transform !== 'none' ? cs.transform : 'translateY(0px) scale(1)',
        opacity: cs.opacity,
        ring: getComputedStyle(btn, '::after').opacity || '0',
        glow: getComputedStyle(card, '::after').opacity || '0'
      };
    }
  }

  cancelDeselect(card);
  card.classList.remove('selected');
  if (!snap) return;

  card.style.setProperty('--o', snap.glow);
  btn.style.setProperty('--o', snap.ring);
  card.classList.add('deselecting');

  const anim = btn.animate([
    { transform: snap.transform, opacity: snap.opacity, offset: 0 },
    { transform: 'translateY(6px) scale(0.78) rotate(8deg)', opacity: Math.min(1, +snap.opacity) * 0.7, offset: 0.4 },
    { transform: 'translateY(14px) scale(0.3) rotate(22deg)', opacity: 0, offset: 1 }
  ], { duration: DESELECT_MS, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'forwards' });
  card._closeAnim = anim;

  const done = () => {
    if (card._closeAnim !== anim) return;
    card._closeAnim = null;
    try { anim.cancel(); } catch (e) {  }
    card.classList.remove('deselecting');
    card.style.removeProperty('--o');
    btn.style.removeProperty('--o');
  };
  anim.onfinish = done;
  anim.oncancel = () => { if (card._closeAnim === anim) card._closeAnim = null; };
  card._closeTimer = setTimeout(done, DESELECT_MS + 120);
}

function selectCard(card, song, fast) {
  if (selectedCardEl && selectedCardEl !== card) deselectCard(selectedCardEl);
  cancelDeselect(card);
  card.classList.add('selected');
  selectedSong = song;
  selectedCardEl = card;
  cancelAnimationFrame(selectRaf);
  selectRaf = requestAnimationFrame(() => {
    const t = performance.now();
    if (t - selectSoundAt > 70) { selectSoundAt = t; try { playSongSelectSound(); } catch (e) {  } }
  });
  if (window.Shop && Shop.setSong) Shop.setSong(song);
  stopPreview();
  clearTimeout(previewDelay);
  previewDelay = setTimeout(() => {
    if (selectedSong !== song) return;
    startPreview(song);
    (window.requestIdleCallback || setTimeout)(() => {
      if (selectedSong !== song) return;
      const cards = carouselCards(), i = cards.indexOf(selectedCardEl);
      [i + 1, i - 1, i + 2, i - 2].forEach(j => { const c = cards[j]; if (i >= 0 && c && c._song && c._song.previewAudio) warmPreview(c._song); });
    });
  }, fast ? 30 : 260);
  clearTimeout(storeDelay);
  storeDelay = setTimeout(() => { if (selectedSong === song) { Store.prefetchChart(song); Store.keepAudio(song); } }, 1800);
}
let selectRaf = 0, selectSoundAt = 0;
let previewDelay = 0, storeDelay = 0;

let selectedCardEl = null;
let lastPlayedId = null;

window.addEventListener('daily:goto', (e) => {
  const card = Array.prototype.find.call(songGrid.querySelectorAll('.song-card'), c => c.dataset.songId === e.detail.id);
  if (card) { selectCard(card, card._song); centerCard(card, true); }
});