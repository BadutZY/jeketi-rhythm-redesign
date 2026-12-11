/* ==========================================================================
   PAD OVERLAY
   --------------------------------------------------------------------------
   Elemen DOM controller: toast koneksi, cincin fokus dan bar petunjuk tombol.
   ========================================================================== */
(() => {
  'use strict';
  const kit = window.PadKit || (window.PadKit = {});
  if (!kit.ready) return;
  const { BTN_MENU } = kit;
  Object.assign(kit, { toast, ensureProbes });

  /* ---------------------------------------------------------------------- *
   * 5. Toast + cincin fokus + bar petunjuk (DOM)
   * ---------------------------------------------------------------------- */
  var toastEl = document.createElement('div');
  toastEl.id = 'gp-toast';
  toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  var toastT = 0;
  function toast(html) {
    toastEl.innerHTML = html;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  var ringEl = document.createElement('div');
  ringEl.id = 'gp-ring';
  ringEl.setAttribute('aria-hidden', 'true');
  ringEl.innerHTML = '<i></i><i></i><i></i><i></i>';
  document.body.appendChild(ringEl);

  var hintsEl = document.createElement('div');
  hintsEl.id = 'gp-hints';
  hintsEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(hintsEl);

  var pauseHintEl = document.createElement('div');
  pauseHintEl.id = 'gp-pausehint';
  pauseHintEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(pauseHintEl);

  // lencana tombol yang menempel di sudut kiri atas tombol header layar pilih lagu
  // [id atau selector (diawali '.'), indeks tombol, layer]. Layer bawaan 'songs'; 'pack' = tombol Skip buka kartu
  // (Y menempel di sudut tombol Skip, sama seperti tombol-tombol menu utama).
  var BADGES = [['shop-btn', 2], ['my-cards-btn', 3], ['option-btn', BTN_MENU], ['daily-btn', 4], ['sort-btn', 8], ['lineup-edit-btn', 5], ['back-to-main-btn', 1], ['.pk-skip', 3, 'pack']];
  var badgesEl = document.createElement('div');
  badgesEl.id = 'gp-badges';
  badgesEl.setAttribute('aria-hidden', 'true');
  var badgeCells = BADGES.map(function () {
    var c = document.createElement('div');
    c.className = 'gp-badge';
    badgesEl.appendChild(c);
    return c;
  });
  document.body.appendChild(badgesEl);
  kit.badgeSig = '';

  // lencana controller di menu Option: LB / RB di sudut atas sidebar (ganti tab), B di sebelah tombol X (tutup)
  var OPT_BADGES = [4, 5, 1];
  var optBadgesEl = document.createElement('div');
  optBadgesEl.id = 'gp-optbadges';
  optBadgesEl.setAttribute('aria-hidden', 'true');
  var optBadgeCells = OPT_BADGES.map(function () {
    var c = document.createElement('div');
    c.className = 'gp-badge';
    optBadgesEl.appendChild(c);
    return c;
  });
  document.body.appendChild(optBadgesEl);
  kit.optBadgeSig = '';
  kit.optTipEl = null;
  kit.optTipOrig = '';
  kit.optTipSig = '';

  // lencana controller di layar EDIT LINEUP: LT / RT di sudut kiri / kanan atas slot kartu yang sedang difokus
  var LE_BADGES = [6, 7];
  var leBadgesEl = document.createElement('div');
  leBadgesEl.id = 'gp-lebadges';
  leBadgesEl.setAttribute('aria-hidden', 'true');
  var leBadgeCells = LE_BADGES.map(function () {
    var c = document.createElement('div');
    c.className = 'gp-badge';
    leBadgesEl.appendChild(c);
    return c;
  });
  document.body.appendChild(leBadgesEl);
  kit.leBadgeSig = '';

  // lencana controller di konfirmasi YES / NO (PICK CENTER): A di tombol YES, B di tombol NO (pengganti bar petunjuk yang menutupi tombol)
  var CF_BADGES = [0, 1];
  var cfBadgesEl = document.createElement('div');
  cfBadgesEl.id = 'gp-cfbadges';
  cfBadgesEl.setAttribute('aria-hidden', 'true');
  var cfBadgeCells = CF_BADGES.map(function () {
    var c = document.createElement('div');
    c.className = 'gp-badge';
    cfBadgesEl.appendChild(c);
    return c;
  });
  document.body.appendChild(cfBadgesEl);
  kit.cfBadgeSig = '';

  var laneHintsEl = document.createElement('div');
  laneHintsEl.id = 'gp-lanes';
  laneHintsEl.setAttribute('aria-hidden', 'true');
  var laneHintCells = [];
  for (var li = 0; li < 4; li++) {
    var c = document.createElement('div');
    c.className = 'gp-lane';
    c.style.setProperty('--lc', ['#ff6ba6', '#4da8ff', '#ffcc33', '#c040a8'][li]);
    laneHintsEl.appendChild(c);
    laneHintCells.push(c);
  }
  document.body.appendChild(laneHintsEl);

  kit.probes = [];
  function ensureProbes() {
    var pf = document.getElementById('playfield');
    if (!pf) return false;
    if (kit.probes.length === 4 && kit.probes[0].parentNode === pf) return true;
    kit.probes.forEach(function (p) { if (p.parentNode) p.parentNode.removeChild(p); });
    kit.probes = [];
    for (var i = 0; i < 4; i++) {
      var p = document.createElement('i');
      p.className = 'gp-probe';
      p.style.cssText = 'position:absolute;width:2px;height:2px;left:0;top:0;pointer-events:none;visibility:hidden;';
      pf.appendChild(p);
      kit.probes.push(p);
    }
    return true;
  }

  Object.assign(kit, {
    ringEl, hintsEl, pauseHintEl, BADGES, badgesEl, badgeCells, OPT_BADGES, optBadgesEl,
    optBadgeCells, LE_BADGES, leBadgesEl, leBadgeCells, CF_BADGES, cfBadgesEl, cfBadgeCells, laneHintsEl, laneHintCells
  });
})();