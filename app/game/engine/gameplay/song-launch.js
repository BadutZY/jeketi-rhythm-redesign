/* ==========================================================================
   SONG LAUNCH
   --------------------------------------------------------------------------
   Alur memulai lagu: modal Play, lineup kartu, lalu memuat audio dan chart.
   ========================================================================== */

function beginSong(song) { askPlay(song); }
function proceedSong(song) {
  const go = () => {
    if (matchMedia('(pointer: coarse)').matches) { tryFullscreen(); tryLandscapeLock(); }
    startSong(song);
  };
  const lineup = () => {
    if (window.Shop && Shop.openLineup(song, go)) return;
    go();
  };
  // PC / laptop: tanya 1 atau 2 pemain setelah YES dan sebelum pilih center
  if (vsAvailable()) { vsAskPlayers(song, (n) => { if (n === 2) vsStartPick(song, go); else lineup(); }); return; }
  lineup();
}

async function startSong(song) {
  songStarting = true; songStartingAt = performance.now();
  window.dispatchEvent(new Event('jeketi:busy'));
  releasePreview();
  try { Store.releaseCovers(); } catch (e) {  }
  currentSong = song;
  lastPlayedId = song.id;
  showGameScreen();
  setStatus(`Loading ${song.title}…`);
  introLoadingEl.style.display = 'block';

  try {
    const [chart, audioUrl] = await Promise.all([loadChartFor(song), loadSongAudio(song)]);
    currentChart = chart;
    music.src = audioUrl || song.audio;
    startPlayback();
    songStarting = false;
  } catch (err) {
    songStarting = false;
    setStatus('ERROR: ' + err.message);
    alert('Could not load song:\n\n' + err.message);
    currentSong = null;
    currentChart = [];
    showSongSelect();
  }
}
