/* ==========================================================================
   MUSIC PLAYER
   --------------------------------------------------------------------------
   Elemen <audio> lagu: fallback m4a, unlock autoplay, pemuatan file audio lagu,
   volume per lagu dan pemanasan decoder.
   ========================================================================== */

(function useM4aWhereOggUnsupported() {
  try {
    const a = document.createElement('audio');
    const canOgg = !!(a.canPlayType && a.canPlayType('audio/ogg; codecs="vorbis"'));
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if ((canOgg && !ios) || !Array.isArray(window.SONGS)) return;
    const swap = (u) => (typeof u === 'string' ? u.replace(/\.ogg(\?.*)?$/i, '.m4a$1') : u);
    const M4A_ONLY = null;
    window.SONGS.forEach((s) => {
      if (!s || (M4A_ONLY && M4A_ONLY.indexOf(s.id) < 0)) return;
      if (s.audio) s.audio = swap(s.audio);
      if (s.previewAudio) s.previewAudio = swap(s.previewAudio);
    });
  } catch (e) {  }
})();

const music = document.getElementById('music');
music.preload = 'auto';
music.addEventListener('error', () => {
  if (music.getAttribute('src')) console.warn('music element error, code:', music.error && music.error.code, music.error && music.error.message);
});

const SILENT_WAV = (() => {
  const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i); };
  text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  text(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
})();
let musicUnlocked = false;
function unlockMusic() {
  if (musicUnlocked || music.getAttribute('src')) return;
  const clear = () => {
    if (music.getAttribute('src') !== SILENT_WAV) return;
    music.pause(); music.removeAttribute('src'); music.load();
  };
  music.src = SILENT_WAV;
  const p = music.play();
  if (p && p.then) p.then(() => { musicUnlocked = true; clear(); }, clear);
}
['touchend', 'click', 'keydown'].forEach((type) => document.addEventListener(type, unlockMusic, true));
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

const audioLoadMax = () => (IS_IOS ? 60000 : 8000);
let songBlobUrl = null, songBlobFor = '';
function freeSongBlob() {
  if (songBlobUrl) { try { URL.revokeObjectURL(songBlobUrl); } catch (e) {  } }
  songBlobUrl = null; songBlobFor = '';
}

function audioMimeOf(url) {
  const ext = String(url || '').split(/[?#]/)[0].split('.').pop().toLowerCase();
  return ({ mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
            ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac' })[ext] || '';
}

async function loadSongAudio(song) {
  if (!song || !song.audio || !window.fetch || !window.URL || !URL.createObjectURL) return null;
  if (songBlobUrl && songBlobFor === song.audio) return songBlobUrl;
  freeSongBlob();
  const ctrl = window.AbortController ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, audioLoadMax());
  const slowTimer = setTimeout(() => { if (currentSong === song && mode !== 'playing') setStatus('Still loading ' + song.title + '… slow connection'); }, 8000);
  try {
    const r = await fetch(absUrl(song.audio), ctrl ? { signal: ctrl.signal } : undefined);
    if (!r.ok) return null;
    let blob = await r.blob();
    if (!blob || !blob.size) return null;
    const mime = audioMimeOf(song.audio);
    if (mime && blob.type !== mime) blob = new Blob([blob], { type: mime });
    songBlobUrl = URL.createObjectURL(blob); songBlobFor = song.audio;
    return songBlobUrl;
  } catch (e) { return null; }
  finally { clearTimeout(timer); clearTimeout(slowTimer); }
}

let musicGain = null;
function canBoostMusic() {
  try {
    if (location.protocol === 'file:' || IS_IOS) return false;
    return music.crossOrigin != null || new URL(music.currentSrc || music.src, location.href).origin === location.origin;
  } catch (e) { return false; }
}
function applySongVolume(song) {
  const vol = song && Number(song.volume) > 0 ? Number(song.volume) : 1;
  ensureAudio();
  if (vol > 1 && !musicGain && canBoostMusic()) {
    try {
      const src = audioCtx.createMediaElementSource(music);
      musicGain = audioCtx.createGain();
      const lim = audioCtx.createDynamicsCompressor();
      lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20;
      lim.attack.value = 0.003; lim.release.value = 0.1;
      src.connect(musicGain).connect(lim).connect(audioCtx.rawDestination || audioCtx.destination);
    } catch (e) { musicGain = null; }
  }
  if (musicGain) { musicGain.gain.value = vol * OPT.music; music.volume = 1; }
  else music.volume = Math.min(1, vol * OPT.music);
}

function audioToast(msg) {
  try {
    let el = document.getElementById('audio-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'audio-toast';
      el.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483500;max-width:90%;padding:8px 14px;border-radius:12px;background:rgba(160,30,30,.92);color:#fff;font:600 14px system-ui,sans-serif;text-align:center;pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = 'none'; }, 6000);
  } catch (e) {  }
}

let warmSeq = 0;
function warmDecoder(token) {
  const mySeq = ++warmSeq;
  try {
    const wasMuted = music.muted;
    const restore = () => { if (mySeq === warmSeq) music.muted = wasMuted; };
    const fin = () => {
      if (mySeq !== warmSeq) return;
      try { music.pause(); music.currentTime = 0; } catch (e) {  }
      restore();
      frameEma = 16.7;
    };
    music.muted = true;
    const p = music.play();
    if (p && p.then) p.then(() => setTimeout(fin, 250), restore);
    else setTimeout(fin, 250);
  } catch (e) {  }
}
