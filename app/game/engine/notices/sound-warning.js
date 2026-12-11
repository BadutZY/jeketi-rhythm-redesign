/* ==========================================================================
   SOUND WARNING
   --------------------------------------------------------------------------
   Peringatan suara untuk browser / perangkat tertentu.
   ========================================================================== */

(function soundWarning() {
  const ua = navigator.userAgent || '';
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|WhatsApp|MicroMessenger|Snapchat|Twitter|GSA\//i.test(ua)
    || (IS_IOS && !navigator.standalone && !/Safari\//.test(ua));
  const noSW = !('serviceWorker' in navigator) || !window.caches;
  if (!IS_IOS || location.protocol === 'file:' || /[?&]nosw/.test(location.search) || !(inApp || noSW)) return;
  let shown = false;
  const show = () => {
    if (shown || !document.body) return;
    shown = true;
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;background:rgba(10,20,14,.92);color:#f3ecd8;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box';
    el.innerHTML = '<div style="max-width:560px"><div style="font-size:26px;font-weight:800;margin-bottom:10px">Sound may not work here</div>' +
      '<div style="font-size:18px;line-height:1.4;opacity:.9">This browser can\'t save the songs on your device.<br>For the best experience, open this game in <b>Safari</b> (tap the Share or \u2022\u2022\u2022 button, then "Open in Safari").</div>' +
      '<div style="margin-top:20px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">' +
      '<button id="sw-copy" style="font:inherit;font-weight:700;font-size:18px;padding:.6em 1.2em;border-radius:99px;border:0;background:#f3ecd8;color:#1d3a2a">Copy link</button>' +
      '<button id="sw-ok" style="font:inherit;font-weight:700;font-size:18px;padding:.6em 1.2em;border-radius:99px;border:2px solid #f3ecd8;background:transparent;color:#f3ecd8">Play anyway</button></div></div>';
    document.body.appendChild(el);
    el.querySelector('#sw-ok').onclick = () => el.remove();
    el.querySelector('#sw-copy').onclick = (e) => {
      let url = location.href;
      try { if (window.parent !== window) url = window.parent.location.origin + window.parent.location.pathname.replace(/[^/]*$/, ''); } catch (err) {  }
      const b = e.currentTarget;
      const ok = () => { b.textContent = 'Copied! Paste it in Safari'; };
      try { navigator.clipboard.writeText(url).then(ok, () => { b.textContent = url; }); } catch (err) { b.textContent = url; }
    };
  };
  if (document.body) show(); else addEventListener('DOMContentLoaded', show);
})();
