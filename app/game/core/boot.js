// Runs before the game scripts.
// 1) Same viewport logic as the original page (landscape phones get a fixed 1920px-wide viewport).
// 2) __onLoad: like addEventListener('load') but also fires when the page is already loaded
//    (the game scripts are injected by React after hydration, i.e. possibly after window "load").
window.GAME_VERSION = 75;
(function () {
  var VIEW_W = 1920;
  function apply() {
    var vp = document.querySelector('meta[name="viewport"]');
    if (!vp) return;
    var coarse = matchMedia('(pointer: coarse)').matches;
    var land = window.innerWidth > window.innerHeight;
    vp.setAttribute('content', (coarse && land)
      ? 'width=' + VIEW_W + ', maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      : 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
  }
  window.__applyViewport = apply;
  apply();
  addEventListener('orientationchange', function () { setTimeout(apply, 100); });
  window.__onLoad = function (fn) {
    if (document.readyState === 'complete') setTimeout(fn, 0);
    else window.addEventListener('load', fn);
  };
})();
