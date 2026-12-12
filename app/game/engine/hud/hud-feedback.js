/* ==========================================================================
   HUD FEEDBACK
   --------------------------------------------------------------------------
   Animasi HUD saat bermain: skor, combo, tier, nyawa, judgement dan timing.
   ========================================================================== */

function popScore() {
  const t = performance.now();
  if (t - lastPopScore < 90) return;
  lastPopScore = t;
  scoreEl.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: 0.4 }, { transform: 'scale(1)' }],
    { duration: 200, easing: 'ease-out' }
  );
}

function popCombo() {
  if (comboEl.classList.contains('milestone')) return;
  if (comboEl.classList.contains('broke')) return;
  const t = performance.now();
  if (t - lastPopCombo < 90) return;
  lastPopCombo = t;
  comboEl.animate(
    [
      { transform: 'translateX(-50%) scale(1)' },
      { transform: 'translateX(-50%) scale(1.1)', offset: 0.4 },
      { transform: 'translateX(-50%) scale(1)' }
    ],
    { duration: 130, easing: 'ease-out' }
  );
}

function pulseScore() {
  const t = performance.now();
  if (t - lastScorePulse < 150) return;
  lastScorePulse = t;
  scoreEl.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.5 }, { transform: 'scale(1)' }],
    { duration: 150, easing: 'ease-out' }
  );
}

function getTier(c) {
  if (c >= TIER_STEPS[3]) return 4;
  if (c >= TIER_STEPS[2]) return 3;
  if (c >= TIER_STEPS[1]) return 2;
  if (c >= TIER_STEPS[0]) return 1;
  return 0;
}

let shownCombo = -1;
function setComboHidden() {
  comboEl.className = 'off';
  shownCombo = -1;
}

function updateComboVisuals() {
  const tier = getTier(combo);
  if (combo >= COMBO_SHOW_FROM) {
    if (shownCombo !== combo) {
      comboNumEl.textContent = combo;
      shownCombo = combo;
    }
    const cls = tier > 0 ? `tier-${tier}` : '';
    if (comboEl.className !== cls && !(comboEl.classList.contains('milestone') && cls === comboEl.className.replace(' milestone', ''))) {
      const keep = comboEl.classList.contains('milestone') ? ' milestone' : '';
      comboEl.className = cls + keep;
    }
  } else if (!comboEl.classList.contains('broke')) {
    setComboHidden();
  } else if (combo === 0) {
  }
  // efek latar mengikuti combo tertinggi (mode 2 pemain: dari kedua pemain)
  const ac = vsAmbientCombo(), at = getTier(ac), ts = '' + at;
  if (document.body.getAttribute('data-tier') !== ts) document.body.setAttribute('data-tier', ts);
  petals.setTier(at);
  document.body.classList.toggle('tier-jump', !!(currentSong && currentSong.noteJump && ac >= currentSong.noteJump));
  setThemeTier(at);
  magicFx.setCombo(ac);
  if (VS.on) { scoreEl.dataset.tier = tier; vsPaintMeter(comboEl, combo >= COMBO_SHOW_FROM ? combo : 0); }
}

// Saat MISS kotak combo cukup dikosongkan (state 'off' = kotak putus-putus kosong).
// Dulu di sini dipasang class 'broke' yang animasinya memudar sampai opacity 0 dan
// tertahan (forwards), sehingga kotak combo hilang total setelah miss.
function showBrokenCombo(prev) {
  setComboHidden();
}

function updateScoreboard() {
  updateComboVisuals();
}

function updateLife() {
  const left = Math.max(0, 1 - missCount / missLimit);
  lifeFill.style.transform = `scaleX(${left})`;
  lifeEl.classList.toggle('low', left <= 0.35);
}

function healFromPerfect() {
  if (missCount <= 0) { healCount = 0; return; }
  if (++healCount < PERFECTS_PER_HEAL) return;
  healCount = 0;
  missCount--;
  updateLife();
  if (lifeEl.animate) lifeEl.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], { duration: 320, easing: 'ease-out' });
}

function showJudgement(text, color) {
  judgementEl.textContent = text;
  judgementEl.style.color = color;
  const miss = text === 'MISS' || text === 'BAD';
  const isP = text === 'PERFECT', isG = text === 'GREAT';
  judgementEl.style.textShadow = qRung >= 2 ? '' : isP ? '0 0 14px ' + color + ', 0 2px 0 rgba(0,0,0,0.35)' : isG ? '0 0 8px ' + color : '';
  if (judgeAnim) judgeAnim.cancel();
  const s0 = isP ? 2.1 : isG ? 1.35 : 1.12, T = 'translateX(-50%) scale(';
  perfectTilt = -perfectTilt;
  const pt = (s, r) => 'translateX(-50%) scale(' + s + ') rotate(' + r + 'deg)';
  judgeAnim = judgementEl.animate(isP ? [
    { transform: pt(s0, perfectTilt * 3), opacity: 0 },
    { transform: pt(0.94, 0), opacity: 1, offset: 0.12 },
    { transform: pt(1.3, -perfectTilt), opacity: 1, offset: 0.24 },
    { transform: pt(1.0, 0), opacity: 1, offset: 0.38 },
    { transform: pt(1.06, 0), opacity: 1, offset: 0.5 },
    { transform: pt(1.0, 0), opacity: 1, offset: 0.68 },
    { transform: pt(1.0, 0), opacity: 0 },
  ] : [
    { transform: T + s0 + ')', opacity: 0 },
    { transform: T + '1)', opacity: 1, offset: 0.15 },
    { transform: T + '1)', opacity: 1, offset: 0.6 },
    { transform: T + '1)', opacity: 0 },
  ], { duration: miss ? 480 : isP ? 560 : 400, easing: 'ease-out' });
}

function showTiming(name, signedDiff) {
  if (name === 'PERFECT') { timingEl.style.opacity = 0; return; }
  const early = signedDiff < 0;
  timingEl.textContent = early ? 'EARLY' : 'LATE';
  timingEl.style.color = early ? '#7fc4ff' : '#ffab66';
  if (timingAnim) timingAnim.cancel();
  timingAnim = timingEl.animate([
    { transform: 'translateX(-50%)', opacity: 0 },
    { transform: 'translateX(-50%)', opacity: 0.85, offset: 0.15 },
    { transform: 'translateX(-50%)', opacity: 0.85, offset: 0.6 },
    { transform: 'translateX(-50%)', opacity: 0 },
  ], { duration: 400, easing: 'ease-out' });
}

const TIER_NAMES = { 1: 'COOL!', 2: 'SUPER!', 3: 'MANTAP!', 4: 'ANJIR!' };
function showTierBanner(tier, c, isTierUp) {
  tbTitle.textContent = isTierUp ? TIER_NAMES[tier] : `${c} COMBO!`;
  tbSub.textContent = isTierUp ? `${c} COMBO` : '';
  tierBanner.className = 't' + Math.max(1, tier);
  if (bannerAnim) bannerAnim.cancel();
  bannerAnim = tierBanner.animate([
    { transform: 'translateX(-50%)', opacity: 0 },
    { transform: 'translateX(-50%)', opacity: 0.95, offset: 0.12 },
    { transform: 'translateX(-50%)', opacity: 0.95, offset: 0.7 },
    { transform: 'translateX(-50%)', opacity: 0 },
  ], { duration: 900, easing: 'ease-out' });
}

function handleComboIncrement(c) {
  const stepIdx = TIER_STEPS.indexOf(c);
  const isTierUp = stepIdx >= 0;
  const isMilestone = isTierUp || (c >= 300 && c % 100 === 0);
  if (!isMilestone) return;

  playComboSound(c);
  comboEl.classList.remove('milestone');
  void comboEl.offsetWidth;
  comboEl.classList.add('milestone');
  setTimeout(() => comboEl.classList.remove('milestone'), 400);

  showTierBanner(isTierUp ? stepIdx + 1 : getTier(c), c, isTierUp);
  petals.burst(isTierUp ? 26 : 14);
  kick = Math.min(1, kick + 0.5);
  if (c >= 100) triggerScreenFlash();
  shakeScreen(1.6 + getTier(c) * 0.4);
}
