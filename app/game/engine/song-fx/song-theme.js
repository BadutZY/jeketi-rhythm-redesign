/* ==========================================================================
   SONG THEME
   --------------------------------------------------------------------------
   Tema warna per lagu: atmosfer latar, warna note, kelopak dan kilatan.
   ========================================================================== */

const atmo = (() => {
  const el = document.createElement('div');
  el.id = 'theme-atmo';
  el.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;display:none;opacity:0;transition:opacity .6s ease;' +
    'background:radial-gradient(ellipse at 50% 38%,rgba(190,12,48,0.34) 0%,rgba(120,6,32,0.46) 45%,rgba(40,0,10,0.72) 100%);';
  game.insertBefore(el, game.firstChild);
  return el;
})();
let themeTierShown = -1;
function setThemeTier(t) {
  if (!TH || t === themeTierShown) return;
  themeTierShown = t;
  atmo.style.opacity = TH.atmoOpacity[t];
}
function applySongTheme(song) {
  const name = song && song.theme;
  const next = (name && THEMES[name]) || null;
  if (next === TH) { if (TH) { themeTierShown = -1; setThemeTier(0); } return; }
  TH = next;
  COLS_NOW = TH ? NOTE_COLS.map((c, i) => TH.notes[i] || c) : NOTE_COLS;
  for (let i = 0; i < 4; i++) { beamColor[i] = laneHitColor[i] = ACCENT(); }
  petals.setColors(TH ? TH.petals : null, TH ? TH.petalShape : null, TH ? TH.mixPetals : false);
  tierGlow.style.display = TH ? 'none' : '';
  beatPulse.style.background = TH ? TH.pulse : '';
  screenFlash.style.background = TH ? TH.flash : '';
  if (TH) atmo.style.background = TH.atmo;
  atmo.style.display = TH ? 'block' : 'none';
  themeTierShown = -1;
  if (TH) { atmo.style.transition = 'none'; atmo.style.opacity = 0; void atmo.offsetWidth; atmo.style.transition = ''; setThemeTier(0); }
  else atmo.style.opacity = 0;
  if (FIELD.W) { buildSprites(); drawStatic(); }
}
function clearSongTheme() { document.body.classList.remove('tier-jump'); if (TH) applySongTheme(null); }
