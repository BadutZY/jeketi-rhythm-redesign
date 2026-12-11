/* ==========================================================================
   SONG FX REGISTRY
   --------------------------------------------------------------------------
   Daftar efek khusus lagu serta fungsi pasang / lepas / update.
   ========================================================================== */

const SONG_FX = { moon: moonFx, sparkler: sparklerFx, lightning: lightningFx, meteors: meteorFx };

function applySongFx(song) {
  clearSongFx();
  if (song && song.coldMist) { try { magicFx.show(); } catch (e) { console.warn('cold mist failed', e); } }
  songFx = (song && song.fx && SONG_FX[song.fx]) || null;
  if (songFx) { try { songFx.start(); } catch (e) { console.warn('song effect failed to start', e); try { songFx.clear(); } catch (e2) {  } songFx = null; } }
}
function clearSongFx() {
  try { magicFx.hide(); } catch (e) {  }
  if (songFx) { try { songFx.clear(); } catch (e) {  } songFx = null; }
  clearSongTheme();
}

function songFxUpdate(dt) {
  try { songFx.update(dt); } catch (e) { console.warn('song effect failed', e); clearSongFx(); }
}
