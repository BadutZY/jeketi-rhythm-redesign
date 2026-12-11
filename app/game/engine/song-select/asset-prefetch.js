/* ==========================================================================
   ASSET PREFETCH
   --------------------------------------------------------------------------
   Prefetch chart, audio dan cover lagu agar mulai bermain lebih cepat.
   ========================================================================== */

const Store = (() => {
  let chartQueue = Promise.resolve();
  const warmedAudio = new Set();
  function prefetchChart(song) {
    if (!song || Array.isArray(song.chart) || !song.chart || chartCache.has(song.chart)) return;
    chartQueue = chartQueue.then(() => loadChartFile(song.chart).catch(() => {}));
  }
  function keepAudio(song) {
    if (!song || !song.audio || warmedAudio.has(song.audio)) return;
    if (playBusy()) return;
    warmedAudio.add(song.audio);
    try {
      const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (sw) sw.postMessage({ type: 'keep-audio', url: new URL(song.audio, document.baseURI).href });
    } catch (e) {  }
  }
  const coverKeep = [];
  function releaseCovers() { coverKeep.length = 0; }
  function warmCovers() {
    if (IS_IOS || coverKeep.length) return;
    const songs = Array.isArray(window.SONGS) ? window.SONGS : [];
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 400));
    let i = 0;
    (function next() {
      if (i >= songs.length) return;
      const s = songs[i++];
      if (s && s.cover) {
        const im = new Image();
        im.decoding = 'async';
        im.src = s.cover;
        if (im.decode) im.decode().catch(() => {});
        coverKeep.push(im);
      }
      idle(next);
    })();
  }
  return { prefetchChart, keepAudio, warmCovers, releaseCovers };
})();
