(() => {
  'use strict';
  const init = () => {

  // ---- CREDITS button + page ----
  const chip = document.querySelector('#menu-screen .menu-header .points-chip');
  const crHeader = document.querySelector('#menu-screen .menu-header');
  const crBtn = document.createElement('button');
  crBtn.type = 'button'; crBtn.id = 'credits-btn'; crBtn.className = 'gif-btn'; crBtn.setAttribute('aria-label', 'Credits');
  crBtn.innerHTML = '<span class="back-pill credits-pill">CREDITS</span>';
  (crHeader || document.body).appendChild(crBtn);

  const crScreen = document.createElement('div');
  crScreen.id = 'credits-screen';
  crScreen.innerHTML = '<div class="cr-head"><button class="cr-back gif-btn" type="button" aria-label="Back"><span class="back-pill">BACK</span></button></div>' +
    '<div class="cr-body"><div class="cr-stage"><img class="cr-neru" src="images/neru.png" alt="Neru" onerror="this.style.display=\'none\'"><div class="cr-neru-top"><img class="cr-illusby-t" src="images/credits-illusby-text.png" alt="illustration by"><button type="button" class="cr-link cr-neru-btn gif-btn" data-url="https://x.com/vhyrie_" aria-label="@vhyrie_ on X"><span class="back-pill cr-neru-pill">@vhyrie_</span></button></div><div class="desk-paper cr-paper"><div class="pin pin-tl"></div><div class="pin pin-tr"></div>' +
    '<img class="cr-gif" src="images/credits.gif" alt="Credits" onerror="this.style.display=\'none\'">' +
    '<div class="cr-orig-wrap"><span class="cr-orig-t">original website</span><button type="button" class="cr-link cr-orig-btn gif-btn" data-url="https://jeketi-rhythm.web.id/" aria-label="Open the original JEKETI RHYTHM website"><span class="back-pill cr-orig-pill"><span class="cr-orig-url">jeketi-rhythm.web.id</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg></span></button>' +
    '</div>' +
    '<div class="cr-ent-wrap"><img class="cr-fontby" src="images/credits-fontby.png" alt="font by">' +
    '<button type="button" class="cr-ent gif-btn" aria-label="@ent_stuff on X"><span class="back-pill cr-ent-pill">@ent_stuff</span></button></div>' +
    '<img class="cr-nata" src="images/nata.png" alt="Nata" onerror="this.style.display=\'none\'">' +
    '<div class="cr-nata-wrap"><img class="cr-illusby" src="images/credits-illusby.png" alt="illustration by">' +
    '<button type="button" class="cr-link cr-nata-btn gif-btn" data-url="https://www.tiktok.com/@nataprisc" aria-label="@nataprisc on TikTok"><span class="back-pill cr-nata-pill">@nataprisc</span></button></div></div>' +
    '</div></div>';
  document.body.appendChild(crScreen);
  const crOpen = () => crScreen.classList.contains('show');
  let crEnterT = 0;
  const crShow = () => { crScreen.classList.remove('cr-enter'); void crScreen.offsetWidth; crScreen.classList.add('show', 'cr-enter'); clearTimeout(crEnterT); crEnterT = setTimeout(() => crScreen.classList.remove('cr-enter'), 1700); };
  crBtn.addEventListener('click', crShow);
  crScreen.addEventListener('click', (e) => { if (e.target.closest('.cr-back')) crScreen.classList.remove('show');
    else if (e.target.closest('.cr-ent')) window.open('https://x.com/ent_stuff', '_blank', 'noopener,noreferrer');
    else { const l = e.target.closest('.cr-link'); if (l) window.open(l.dataset.url, '_blank', 'noopener,noreferrer'); }
  });
  document.addEventListener('keydown', (e) => { if (e.code === 'Escape' && crOpen()) { e.preventDefault(); crScreen.classList.remove('show'); } });

  // Posisi chip TANPA efek transform/animasi (offset*), supaya animasi masuk header
  // (translate / scale) tidak membuat tombol CREDITS salah tempat dan menimpa chip poin.
  function chipRect() {
    const p = chip.offsetParent;
    if (!p || !chip.offsetHeight) return chip.getBoundingClientRect();
    const pr = p.getBoundingClientRect();
    const left = pr.left + p.clientLeft + chip.offsetLeft, top = pr.top + p.clientTop + chip.offsetTop;
    return { left, top, right: left + chip.offsetWidth, bottom: top + chip.offsetHeight, width: chip.offsetWidth, height: chip.offsetHeight };
  }
  function placeCredits() {
    if (!chip) return;
    const r = chipRect();
    if (!r.height) return;
    crBtn.style.right = (document.documentElement.clientWidth - r.left + 10) + 'px';
    crBtn.style.top = (r.top + (r.height - crBtn.offsetHeight) / 2) + 'px';
  }
  if (chip && window.ResizeObserver) new ResizeObserver(placeCredits).observe(chip);
  window.addEventListener('resize', placeCredits);
  window.addEventListener('orientationchange', () => setTimeout(placeCredits, 250));
  window.__onLoad(placeCredits);
  setTimeout(placeCredits, 300);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();