// Ikon SVG bersama (pengganti semua emoji / simbol teks di game).
// Dimuat tepat setelah legacy/boot, jadi tersedia sebagai global `Icon` untuk semua script berikutnya.
//
// Pemakaian:
//   Icon.svg('star')            -> string <svg> (untuk innerHTML / template string)
//   Icon.svg('heart', 'extra')  -> dengan class tambahan
//   Icon.set(el, 'note')        -> isi elemen dengan ikon
//
// Ukuran = 1em dan warna = currentColor, jadi ikon otomatis mengikuti font-size dan color elemen induknya.
(function () {
  const ICONS = {
    star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
    heart: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
    heartOutline: { o: true, d: 'M12 20.2l-1.1-1C6.3 15.1 3.5 12.5 3.5 9.2 3.5 6.7 5.4 4.8 7.9 4.8c1.4 0 2.8.7 3.6 1.8l.5.7.5-.7c.8-1.1 2.2-1.8 3.6-1.8 2.5 0 4.4 1.9 4.4 4.4 0 3.3-2.8 5.9-7.4 10l-1.1 1z' },
    note: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z',
    play: 'M8 5v14l11-7z',
    prev: 'M16 5v14L5 12z',
    triUp: 'M12 5l9 15H3z',
    sparkle: 'M12 2C12.8 8 16 11.2 22 12 16 12.8 12.8 16 12 22 11.2 16 8 12.8 2 12 8 11.2 11.2 8 12 2z',
    crown: 'M5 16L3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5z',
    sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM5.6 19.8l-1.4-1.4 2.1-2.1 1.4 1.4zM18.4 4.2l1.4 1.4-2.1 2.1-1.4-1.4z',
    arrow: 'M4 11h12.17l-5.58-5.59L12 4l8 8-8 8-1.41-1.41L16.17 13H4z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    gift: 'M20 6h-2.18c.11-.31.18-.65.18-1a3 3 0 0 0-3-3c-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.67A3 3 0 0 0 9 2a3 3 0 0 0-3 3c0 .35.07.69.18 1H4a2 2 0 0 0-2 2v3h20V8a2 2 0 0 0-2-2zm-5-2a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM9 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM3 12v7a2 2 0 0 0 2 2h6v-9H3zm10 0v9h6a2 2 0 0 0 2-2v-7h-8z',
    cards: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 5.2l1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5L12 7.2z',
    trophy: 'M19 5h-2V3H7v2H5a2 2 0 0 0-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7a2 2 0 0 0-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z',
    lock: 'M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9V6z',
    refresh: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  };

  function svg(name, cls) {
    const it = ICONS[name];
    if (!it) return '';
    const o = typeof it === 'object';
    const d = o ? it.d : it;
    return '<svg class="ic' + (o ? ' ic-o' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  }

  function set(el, name, cls) { el.innerHTML = svg(name, cls); return el; }

  const st = document.createElement('style');
  st.id = 'ic-style';
  st.textContent =
    '.ic{display:inline-block;width:1em;height:1em;flex:none;fill:currentColor;vertical-align:-.14em;overflow:visible;pointer-events:none}' +
    '.ic-o{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}';
  document.head.appendChild(st);

  window.Icon = { svg: svg, set: set, names: Object.keys(ICONS) };
})();