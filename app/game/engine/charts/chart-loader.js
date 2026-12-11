/* ==========================================================================
   CHART LOADER
   --------------------------------------------------------------------------
   Memuat file chart (public/charts) dengan cache.
   ========================================================================== */

const chartCache = new Map();
function loadChartFile(url) {
  if (chartCache.has(url)) return chartCache.get(url);
  const p = new Promise((resolve, reject) => {
    const prevData = window.CHART_DATA;
    window.CHART_DATA = undefined;

    const s = document.createElement('script');
    s.src = url + (window.GAME_VERSION ? (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + encodeURIComponent(window.GAME_VERSION) : '');
    s.onload = () => {
      const data = window.CHART_DATA;
      window.CHART_DATA = prevData;
      s.remove();
      if (!Array.isArray(data)) {
        reject(new Error('Chart did not set window.CHART_DATA. Open ' + url + ' and confirm line 1 is exactly:  window.CHART_DATA = ['));
        return;
      }
      resolve(data);
    };
    s.onerror = () => {
      window.CHART_DATA = prevData;
      s.remove();
      reject(new Error('Could not load ' + url + ' — check the file exists at that path'));
    };
    document.head.appendChild(s);
  });
  chartCache.set(url, p);
  p.catch(() => chartCache.delete(url));
  return p;
}

async function loadChartFor(song) {
  if (Array.isArray(song.chart)) return song.chart;
  return loadChartFile(song.chart);
}
