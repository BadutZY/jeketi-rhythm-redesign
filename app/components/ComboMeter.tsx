"use client";

import { useEffect } from "react";

// Hanya MEMBACA angka combo yang sudah ditampilkan game, lalu mengisi variabel CSS
// untuk meteran tier di kartu combo. Tidak ada logika game yang diubah.
// Batas tier sama dengan TIER_STEPS di app/game/engine/gameplay/config.js: 48 / 100 / 200 / 480.
const STEPS = [48, 100, 200, 480];

export default function ComboMeter() {
  useEffect(() => {
    const el = document.getElementById("combo");
    if (!el) return;
    let last = "";

    const apply = () => {
      const cls = el.classList;
      let n = 0;
      if (!cls.contains("off") && !cls.contains("broke")) {
        const t = el.querySelector(".combo-num")?.textContent || "";
        n = parseInt(t.replace(/\D/g, ""), 10) || 0;
      }
      const key = String(n);
      if (key === last) return;
      last = key;

      let prev = 0;
      let nextIdx = -1;
      STEPS.forEach((s, i) => {
        const p = Math.max(0, Math.min(1, (n - prev) / (s - prev)));
        el.style.setProperty(`--m${i + 1}`, `${(p * 100).toFixed(1)}%`);
        if (nextIdx < 0 && n < s) nextIdx = i;
        prev = s;
      });
      if (nextIdx < 0) {
        el.dataset.next = "MAX TIER";
        el.dataset.nt = "max";
      } else {
        el.dataset.next = `NEXT ${STEPS[nextIdx]}`;
        el.dataset.nt = String(nextIdx + 1);
      }
    };

    apply();
    const mo = new MutationObserver(apply);
    mo.observe(el, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => mo.disconnect();
  }, []);

  return null;
}
