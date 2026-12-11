/* ==========================================================================
   SORT BUTTON
   --------------------------------------------------------------------------
   Tombol SORT BY TITLE di header Pick a Song.
   ========================================================================== */

let sortByTitle = false;
(function addSortButton() {
  const optBtn = document.getElementById('option-btn');
  if (!optBtn) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'sort-btn';
  btn.className = 'gif-btn';
  btn.innerHTML = '<span class="back-pill sort-pill"><span>SORT BY</span><span class="sort-word">TITLE</span></span>';
  optBtn.insertAdjacentElement('afterend', btn);
  const label = btn.querySelector('.sort-word');
  const titleOf = (c) => String((c._song && (c._song.title || c._song.id)) || '');

  btn.addEventListener('click', () => {
    sortByTitle = !sortByTitle;
    label.textContent = sortByTitle ? 'DEFAULT' : 'TITLE';
    const cards = carouselCards();
    cards.sort(sortByTitle
      ? (a, b) => titleOf(a).localeCompare(titleOf(b), undefined, { sensitivity: 'base', numeric: true }) || a._idx - b._idx
      : (a, b) => a._idx - b._idx);
    const frag = document.createDocumentFragment();
    cards.forEach(c => frag.appendChild(c));
    songGrid.appendChild(frag);
    invalidateFocusGeo();
    lastTickCard = null;
    const keep = selectedCardEl || cards[0];
    if (keep) centerCard(keep, false);
    updateCarouselFocus();
  });
})();
