/* ==========================================================================
   SAVE DATA
   --------------------------------------------------------------------------
   Ekspor / impor data simpanan pemain dari panel OPTION.
   ========================================================================== */

const SAVE_PREFIX = 'jeketi.';
const SAVE_SKIP = ['jeketi.options', 'jeketi.q', 'jeketi.points', 'jeketi.daily', 'jeketi.vs'];
const SAVE_SHOP = 'jeketi.shop';
function shopStrip(v) {
  try { const o = JSON.parse(v); delete o.cd; delete o.firstDone; return JSON.stringify(o); } catch (e) { return v; }
}
const SAVE_VER = 1;
const saveMsgEl = optionEl.querySelector('#opt-save-msg');
const saveFileEl = optionEl.querySelector('#opt-save-file');
function saveMsg(t) { saveMsgEl.textContent = t; }
function saveHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
function saveKeys() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf(SAVE_PREFIX) === 0 && SAVE_SKIP.indexOf(k) < 0) out.push(k);
    }
  } catch (e) {  }
  return out.sort();
}
function buildSave() {
  const data = {};
  saveKeys().forEach((k) => { const v = localStorage.getItem(k); if (v != null) data[k] = (k === SAVE_SHOP ? shopStrip(v) : v); });
  return JSON.stringify({ game: 'jeketi', v: SAVE_VER, at: new Date().toISOString(), check: saveHash(JSON.stringify(data)), data });
}
function parseSave(text) {
  let o;
  try { o = JSON.parse(String(text).trim()); } catch (e) { return { err: 'That is not a valid save.' }; }
  if (!o || o.game !== 'jeketi' || !o.data || typeof o.data !== 'object') return { err: 'That is not a save from this game.' };
  if (o.v > SAVE_VER) return { err: 'This save is from a newer version of the game.' };
  if (o.check !== saveHash(JSON.stringify(o.data))) return { err: 'The save is incomplete or damaged.' };
  const data = {};
  Object.keys(o.data).forEach((k) => {
    const v = o.data[k];
    if (k.indexOf(SAVE_PREFIX) !== 0 || SAVE_SKIP.indexOf(k) >= 0 || typeof v !== 'string') return;
    try { JSON.parse(v); } catch (e) { return; }
    data[k] = v;
  });
  if (!Object.keys(data).length) return { err: 'The save has no progress in it.' };
  return { data, at: o.at };
}
function applySave(p) {
  const devSold = parseInt(localStorage.getItem('jeketi.sold'), 10) || 0;
  const saveSold = parseInt(p.data['jeketi.sold'], 10) || 0;
  if (saveSold < devSold) { saveMsg('This save is older than your progress on this device, so it cannot be imported.'); return; }
  const when = p.at && !isNaN(new Date(p.at)) ? new Date(p.at).toLocaleString() : 'an unknown date';
  if (!confirm('Import the save from ' + when + '?\n\nThis REPLACES the cards and best scores on this device. Your Points, Daily rewards and Daily Pack timer are not changed. Export first if you want to keep them.')) { saveMsg('Import cancelled.'); return; }
  const before = {};
  saveKeys().forEach((k) => { before[k] = localStorage.getItem(k); });
  const dev = {};
  try { const o = JSON.parse(localStorage.getItem(SAVE_SHOP)); if (o) { if (o.cd) dev.cd = o.cd; if (o.firstDone) dev.firstDone = o.firstDone; } } catch (e) {  }
  try {
    saveKeys().forEach((k) => localStorage.removeItem(k));
    Object.keys(p.data).forEach((k) => localStorage.setItem(k, p.data[k]));
    if (dev.cd || dev.firstDone) {
      let o = {};
      try { o = JSON.parse(p.data[SAVE_SHOP]) || {}; } catch (e) { o = {}; }
      o.cd = dev.cd || {}; o.firstDone = dev.firstDone || {};
      localStorage.setItem(SAVE_SHOP, JSON.stringify(o));
    }
  } catch (e) {
    try {
      saveKeys().forEach((k) => localStorage.removeItem(k));
      Object.keys(before).forEach((k) => localStorage.setItem(k, before[k]));
    } catch (e2) {  }
    saveMsg('Import failed (storage full or blocked). Nothing was changed.');
    return;
  }
  saveMsg('Imported! Reloading...');
  setTimeout(() => location.reload(), 600);
}
function importText(text) {
  const p = parseSave(text);
  if (p.err) { saveMsg(p.err); return; }
  applySave(p);
}
optionEl.querySelector('#opt-save-export').addEventListener('click', () => {
  try {
    const d = new Date(), pad = (n) => String(n).padStart(2, '0');
    const name = 'jeketi-save-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json';
    const url = URL.createObjectURL(new Blob([buildSave()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    saveMsg('Saved ' + name + '. Open it on your other device with IMPORT PROGRESS.');
  } catch (e) { saveMsg('Download failed. Please try again.'); }
});
optionEl.querySelector('#opt-save-import').addEventListener('click', () => { saveFileEl.value = ''; saveFileEl.click(); });
saveFileEl.addEventListener('change', () => {
  const f = saveFileEl.files && saveFileEl.files[0];
  if (!f) return;
  if (f.size > 4 * 1024 * 1024) { saveMsg('That file is too big to be a save.'); return; }
  const r = new FileReader();
  r.onload = () => importText(r.result);
  r.onerror = () => saveMsg('Could not read that file.');
  r.readAsText(f);
});
