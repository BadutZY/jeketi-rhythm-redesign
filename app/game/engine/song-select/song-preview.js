/* ==========================================================================
   SONG PREVIEW
   --------------------------------------------------------------------------
   Cuplikan lagu yang diputar saat kartu lagu dipilih.
   ========================================================================== */

let previewAudio = null, previewTimer = null, previewToken = 0;

function stopPreview() {
  previewToken++;
  clearInterval(previewTimer);
  previewTimer = null;
  if (previewAudio) { try { previewAudio.pause(); } catch (e) {  } }
}

function releasePreview() {
  clearTimeout(previewDelay);
  stopPreview();
  if (!previewAudio) return;
  try { previewAudio.removeAttribute('src'); previewAudio.load(); } catch (e) {  }
}

let holdPreview = false;
function setPreviewHold(v) {
  holdPreview = !!v;
  if (!v && mode === 'idle' && selectedSong && menuScreen.style.display !== 'none' && !document.getElementById('pack-overlay')) startPreview(selectedSong);
}

const previewUrlOf = (song) => song.previewAudio || song.audio;
const absUrl = (u) => new URL(u, document.baseURI).href;

function ensurePreviewAudio() {
  if (!previewAudio) { previewAudio = new Audio(); previewAudio.preload = 'auto'; }
  return previewAudio;
}

const warmedPreviews = new Set();
function warmPreview(song) {
  if (!song || !song.audio || song.preview === false) return;
  if (playBusy()) return;
  const url = previewUrlOf(song);
  if (warmedPreviews.has(url)) return;
  warmedPreviews.add(url);
  try {
    const a = ensurePreviewAudio();
    if (!a.src) a.src = url;
    if (song.previewAudio) fetch(absUrl(url)).then(r => r.arrayBuffer()).catch(() => {});
  } catch (e) {  }
}

let previewUnlocked = false;
function unlockPreview() {
  if (previewUnlocked) return;
  const song = window.SONGS && window.SONGS[0];
  if (!song || !song.audio) return;
  previewUnlocked = true;
  try {
    const a = ensurePreviewAudio();
    const tok = previewToken;
    const url = previewUrlOf(song);
    if (a.src !== absUrl(url)) a.src = url;
    a.muted = true;
    const done = () => { a.muted = false; if (tok === previewToken) { try { a.pause(); } catch (e) {  } } };
    const p = a.play();
    if (p && p.then) p.then(done, () => { a.muted = false; previewUnlocked = false; });
    else done();
  } catch (e) {  }
}

function startPreview(song) {
  stopPreview();
  if (holdPreview) return;
  if (playBusy()) return;
  if (!song || !song.audio || song.preview === false) return;
  const a = ensurePreviewAudio();
  const token = previewToken;
  const isClip = !!song.previewAudio;
  const url = previewUrlOf(song);
  const start = typeof song.previewStart === 'number' ? song.previewStart : (isClip ? 0 : 15);
  const SONG_VOL = song.volume > 0 ? Number(song.volume) : 1;
  const targetVol = () => Math.min(1, 0.8 * SONG_VOL) * OPT.music, FADE_MS = 700;
  let LEN_MS = 14000;

  a.muted = false;
  a.volume = 0;
  if (a.src !== absUrl(url)) a.src = url;

  const seekAndFade = () => {
    if (token !== previewToken) return;
    const d = a.duration;
    try {
      if (isClip) a.currentTime = start;
      else a.currentTime = (isFinite(d) && start > d - 20) ? Math.max(0, d * 0.3) : start;
    } catch (e) {  }
    if (isClip && isFinite(d)) LEN_MS = Math.min(LEN_MS, Math.max(2000, (d - start) * 1000 - 200));
    const t0 = performance.now();
    clearInterval(previewTimer);
    previewTimer = setInterval(() => {
      if (token !== previewToken) return;
      const el = performance.now() - t0;
      let v = Math.min(1, el / FADE_MS) * targetVol();
      if (el > LEN_MS - FADE_MS) v = Math.max(0, (LEN_MS - el) / FADE_MS) * targetVol();
      a.volume = Math.max(0, Math.min(1, v));
      if (el >= LEN_MS) stopPreview();
    }, 60);
  };

  if (a.readyState >= 1) seekAndFade();
  else a.addEventListener('loadedmetadata', seekAndFade, { once: true });

  const p = a.play();
  if (p && p.catch) p.catch(() => {
    const retry = () => { if (token === previewToken) { const q = a.play(); if (q && q.catch) q.catch(() => {}); } };
    window.addEventListener('pointerdown', retry, { once: true, capture: true });
  });
}

window.__onLoad(() => setTimeout(() => warmPreview(window.SONGS && window.SONGS[0]), 800));
