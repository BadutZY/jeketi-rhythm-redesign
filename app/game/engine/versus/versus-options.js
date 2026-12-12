/* ==========================================================================
   VERSUS OPTIONS (MODE 2 PEMAIN)
   --------------------------------------------------------------------------
   Sub-tab PLAYER 1 dan PLAYER 2 di Option > CONTROLS. PLAYER 1 = pemain solo: blok
   Keyboard Keys dan Controller Buttons miliknya adalah blok bawaan Option, file ini
   hanya menambah blok Device. Blok PLAYER 2 dibuat di sini. Kedua pemain tidak boleh
   memakai tombol keyboard yang sama, dan banyak controller bisa dikenali sekaligus.
   ========================================================================== */
const VersusOptions = (() => {
  const pane = document.getElementById('opt-subpane-p1') && document.getElementById('opt-pane-keys');
  const none = { rebinding: () => false, finishPad() {}, cancel() {} };
  if (!pane) return none;

  const NAMES = ['PLAYER 1', 'PLAYER 2'];
  const PAD_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21.58 16.09l-1.09-7.66A3.996 3.996 0 0 0 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/></svg>';
  const DEF_MSG = {
    key: 'Click a lane, then press the key you want. The two players cannot share a key.',
    pad: 'Click a lane, then press a button on this player\'s controller.',
    dev: 'Which controller this player uses. Auto picks the free controllers in order.',
  };
  let wait = null;                 // { kind: 'key' | 'pad', p, lane }
  let sig = '';
  const ui = [{}, {}];

  const keys4 = (cls) => [0, 1, 2, 3].map((l) => `<button type="button" class="opt-key ${cls}" data-lane="${l}"></button>`).join('');
  [0, 1].forEach((p) => {
    const host = document.getElementById('opt-subpane-p' + (p + 1));
    const c = VS_COLORS[p];
    const keyBlocks = p === 0 ? '' : `
      <div class="opt-set opt-keyset" style="--k:0;--ic:${c}">
        <span class="opt-ico">${OI(OPT_ICONS.kb)}</span>
        <div class="opt-txt"><span class="opt-label">${NAMES[p]} Keyboard Keys</span><span class="opt-desc vso-kmsg"></span></div>
        <button type="button" class="opt-toggle opt-keys-reset vso-kreset">RESET</button>
        <div class="opt-keys">${keys4('vso-key')}</div>
      </div>
      <div class="opt-set opt-keyset" style="--k:1;--ic:#9ad4ff">
        <span class="opt-ico">${PAD_ICON}</span>
        <div class="opt-txt"><span class="opt-label">${NAMES[p]} Controller Buttons</span><span class="opt-desc vso-pmsg"></span></div>
        <button type="button" class="opt-toggle opt-keys-reset vso-preset">RESET</button>
        <div class="opt-keys">${keys4('gp-bind vso-pad')}</div>
      </div>`;
    host.insertAdjacentHTML('beforeend', keyBlocks + `
      <div class="opt-set opt-keyset" style="--k:2;--ic:#b9a2ff">
        <span class="opt-ico">${PAD_ICON}</span>
        <div class="opt-txt"><span class="opt-label">${NAMES[p]} Controller Device</span><span class="opt-desc vso-dmsg"></span></div>
        <select class="vso-dev" aria-label="${NAMES[p]} controller device"></select>
      </div>`);
    const u = ui[p];
    u.host = host;
    u.kmsg = host.querySelector('.vso-kmsg'); u.pmsg = host.querySelector('.vso-pmsg'); u.dmsg = host.querySelector('.vso-dmsg');
    u.keys = Array.from(host.querySelectorAll('.vso-key'));
    u.pads = Array.from(host.querySelectorAll('.vso-pad'));
    u.kreset = host.querySelector('.vso-kreset'); u.preset = host.querySelector('.vso-preset');
    u.dev = host.querySelector('.vso-dev');
    u.dmsg.textContent = DEF_MSG.dev;
    if (p === 1) { u.kmsg.textContent = DEF_MSG.key; u.pmsg.textContent = DEF_MSG.pad; }
    u.keys.forEach((b, l) => b.addEventListener('click', () => toggle('key', p, l)));
    u.pads.forEach((b, l) => b.addEventListener('click', () => toggle('pad', p, l)));
    if (u.kreset) u.kreset.addEventListener('click', () => { cancel(); vsResetKeys(p); vsRebuildKeymap(); paint(true); });
    if (u.preset) u.preset.addEventListener('click', () => { cancel(); vsResetPad(p); paint(true); });
    u.dev.addEventListener('change', () => {
      const v = u.dev.value;
      vsSetDev(p, v === 'auto' || v === 'none' ? v : Number(v));
      paint(true);
    });
  });

  function msgEl(p, kind) { return kind === 'key' ? ui[p].kmsg : ui[p].pmsg; }
  function say(p, kind, text, bad) {
    const el = msgEl(p, kind);
    el.textContent = text || DEF_MSG[kind];
    el.classList.toggle('vso-bad', !!bad);
    if (bad && el.animate && !reduceMotion) el.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '0' }], { duration: 280 });
  }
  function toggle(kind, p, lane) {
    if (wait && wait.kind === kind && wait.p === p && wait.lane === lane) { cancel(); return; }
    cancel();
    if (kind === 'pad' && !vsPadList().length) { say(p, 'pad', 'No controller found. Connect one and press any button.', true); return; }
    wait = { kind, p, lane };
    say(p, kind, kind === 'key' ? 'Press a key for this lane (Esc to cancel).' : 'Press a controller button for this lane (Menu to cancel).');
    paint(true);
  }
  function cancel() {
    if (!wait) return;
    const w = wait; wait = null;
    say(w.p, w.kind, '');
    paint(true);
  }

  // tombol keyboard saat menunggu
  document.addEventListener('keydown', (e) => {
    if (!wait || wait.kind !== 'key') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'Escape') { cancel(); return; }
    const w = wait, r = vsSetKey(w.p, w.lane, e.code);
    if (!r.ok) {
      say(w.p, 'key', r.why === 'taken' ? 'Already used by ' + NAMES[r.by] + '. Pick another key.' : 'That key cannot be used.', true);
      return;
    }
    wait = null; say(w.p, 'key', ''); paint(true);
  }, true);

  // tombol controller saat menunggu (dipanggil dari pad-actions)
  function finishPad(btn, gi) {
    if (!wait || wait.kind !== 'pad') return;
    const w = wait, mine = vsAssignedPads()[w.p];
    if (mine >= 0 && gi !== mine) return;      // hanya controller milik pemain itu yang boleh mengikat
    if (btn === 9) { cancel(); return; }
    vsBindPad(w.p, w.lane, btn);
    wait = null; say(w.p, 'pad', ''); paint(true);
  }

  const esc = (t) => String(t).replace(/[<&>"]/g, '');
  function padName(g) { return g ? esc((window.PadKit && PadKit.niceName) ? PadKit.niceName(g) : (g.id || 'Controller')) : ''; }
  function paint(force) {
    vsFixP2Keys();   // tombol Player 2 lama yang bentrok dengan Player 1 langsung diganti
    const pads = vsPadList(), assigned = vsAssignedPads(), kit = window.PadKit;
    const s = JSON.stringify([VS.cfg, pads.map((g) => g.index + g.id), assigned, wait, !!kit]);
    if (!force && s === sig) return;
    sig = s;
    for (let p = 0; p < 2; p++) {
      const u = ui[p];
      u.keys.forEach((b, l) => {
        const on = wait && wait.kind === 'key' && wait.p === p && wait.lane === l;
        b.classList.toggle('waiting', !!on);
        b.innerHTML = on ? '...' : (kit ? kit.kbGlyphHTML(VS.cfg.keys[p][l], 'gp-g-key') : esc(keyLabel(VS.cfg.keys[p][l])));
        b.setAttribute('aria-label', NAMES[p] + ' lane ' + (l + 1) + ': ' + keyLabel(VS.cfg.keys[p][l]));
      });
      u.pads.forEach((b, l) => {
        const on = wait && wait.kind === 'pad' && wait.p === p && wait.lane === l;
        b.classList.toggle('waiting', !!on);
        b.innerHTML = on ? '...' : '<span class="gp-bindrow">' + VS.cfg.pad[p][l].slice(0, 2).map((n) => (kit ? kit.padGlyphHTML(n, 'gp-g-key') : n)).join('') + '</span>';
      });
      if (u.kreset) u.kreset.style.visibility = VS.cfg.keys[p].every((c, i) => c === VS_KEYS_DEFAULT[p][i]) ? 'hidden' : '';
      if (u.preset) u.preset.style.visibility = VS.cfg.pad[p].every((l, i) => l.length === VS_PAD_DEFAULT[i].length && l.every((b, k) => b === VS_PAD_DEFAULT[i][k])) ? 'hidden' : '';
      const cur = VS.cfg.dev[p], me = assigned[p];
      let h = '<option value="auto">Auto</option><option value="none">Keyboard only</option>';
      pads.forEach((g) => { h += '<option value="' + g.index + '">Controller ' + (g.index + 1) + ': ' + padName(g) + '</option>'; });
      if (u.dev.dataset.h !== h) { u.dev.innerHTML = h; u.dev.dataset.h = h; }
      u.dev.value = typeof cur === 'number' && pads.some((g) => g.index === cur) ? String(cur) : (cur === 'none' ? 'none' : 'auto');
      const using = me >= 0 ? padName(pads.find((g) => g.index === me)) : '';
      u.dmsg.textContent = !pads.length ? 'No controller found. Connect one and press any button.'
        : (using ? 'Using: ' + using + '.' : 'Keyboard only right now.');
    }
  }
  setInterval(() => { if (optionEl.classList.contains('show')) paint(false); }, 500);
  window.addEventListener('gamepadconnected', () => paint(true));
  window.addEventListener('gamepaddisconnected', () => paint(true));
  paint(true);

  /* ---------------------------- sub-tab PLAYER 1 / PLAYER 2 ---------------------------- */
  const tabs = Array.from(pane.querySelectorAll('.opt-subtab'));
  const panes = Array.from(pane.querySelectorAll('.opt-subpane'));
  function selectSub(id, focus) {
    if (typeof cancelRebind === 'function') cancelRebind(); else cancel();
    if (window.PadKit && PadKit.padRebind >= 0) { PadKit.padRebind = -1; try { PadKit.paintOptionBlock(); } catch (e) {  } }
    tabs.forEach((t) => {
      const on = t.dataset.sub === id;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus({ preventScroll: true });
    });
    panes.forEach((el) => { el.hidden = el.dataset.sub !== id; });
    paint(true);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectSub(t.dataset.sub, false));
    t.addEventListener('keydown', (e) => {
      if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
      e.preventDefault(); e.stopPropagation();
      selectSub(tabs[(i + (e.code === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].dataset.sub, true);
    });
  });

  return { rebinding: () => !!wait && wait.kind === 'pad', finishPad, cancel };
})();
window.VersusOptions = VersusOptions;