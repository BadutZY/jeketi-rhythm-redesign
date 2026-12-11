/* ==========================================================================
   COLD MIST FX
   --------------------------------------------------------------------------
   Kabut dingin untuk lagu dengan coldMist: true.
   ========================================================================== */

const magicFx = (() => {
  let root = null, cold = null, lv = -1, liteShown = null;
  function build() {
    // Gaya .mg ada di app/styles/gameplay/song-fx.css
    root = document.createElement('div');
    root.className = 'mg';
    root.innerHTML = '<div class="mg-cold"><div class="mg-fog"></div><div class="mg-fog b"></div></div>';
    cold = root.firstChild;
    game.insertBefore(root, game.firstChild);
  }
  function reset() { lv = 0; if (cold) cold.className = 'mg-cold'; }
  return {
    show() { if (!root) build(); reset(); liteShown = null; root.style.display = 'block'; },
    hide() { if (!root) return; reset(); root.style.display = 'none'; },
    setCombo(c) {
      if (!root || root.style.display === 'none') return;
      const lite = fxLite();
      if (lite !== liteShown) { liteShown = lite; root.classList.toggle('mgl', lite); }
      const l = c >= TIER_STEPS[2] ? 2 : c >= TIER_STEPS[1] ? 1 : 0;
      if (l === lv) return;
      lv = l;
      cold.className = 'mg-cold' + (l === 2 ? ' c2' : l === 1 ? ' c1' : '');
    },
  };
})();
