/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";

// Layar judul: kertas di meja, logo dan tombol PLAY (gaya: app/styles/title/title-screen.css).

// Kilau bintang di sekitar kertas judul (nilai tetap, bukan random, supaya SSR = client).
// x/y = posisi, s = ukuran, t = durasi satu siklus, d = jeda, c = warna
const SPARKLES: { x: string; y: string; s: string; t: string; d: string; c: string }[] = [
  { x: "7%", y: "18%", s: "16px", t: "4.2s", d: "0s", c: "#fff6c4" },
  { x: "14%", y: "64%", s: "11px", t: "3.6s", d: "0.8s", c: "#ffd1e6" },
  { x: "22%", y: "84%", s: "15px", t: "4.8s", d: "1.9s", c: "#fff6c4" },
  { x: "30%", y: "10%", s: "12px", t: "3.9s", d: "2.6s", c: "#ffffff" },
  { x: "41%", y: "90%", s: "10px", t: "3.4s", d: "0.4s", c: "#ffd1e6" },
  { x: "50%", y: "6%", s: "14px", t: "4.5s", d: "1.3s", c: "#fff6c4" },
  { x: "60%", y: "88%", s: "13px", t: "4s", d: "2.2s", c: "#ffffff" },
  { x: "70%", y: "12%", s: "11px", t: "3.7s", d: "0.2s", c: "#ffd1e6" },
  { x: "78%", y: "80%", s: "17px", t: "5s", d: "1.6s", c: "#fff6c4" },
  { x: "86%", y: "30%", s: "12px", t: "3.8s", d: "2.9s", c: "#ffffff" },
  { x: "92%", y: "62%", s: "15px", t: "4.3s", d: "0.9s", c: "#ffd1e6" },
  { x: "94%", y: "14%", s: "10px", t: "3.5s", d: "2s", c: "#fff6c4" },
  { x: "4%", y: "42%", s: "10px", t: "4.1s", d: "3.1s", c: "#ffffff" },
  { x: "35%", y: "76%", s: "9px", t: "3.3s", d: "1.1s", c: "#fff6c4" },
  { x: "66%", y: "70%", s: "9px", t: "3.9s", d: "3.4s", c: "#ffd1e6" },
  { x: "20%", y: "30%", s: "9px", t: "4.4s", d: "2.4s", c: "#ffffff" },
];

export default function TitleScreen() {
  return (
    <>
      {/* mm-in = animasi intro layar judul (lihat app/styles/transitions/screen-transitions.css).
        mm-first = intro pertama (sedikit lebih lambat); dilepas script saat tombol play ditekan. */}
      <div id="main-menu-screen" className="mm-in mm-first">
        <div className="mm-sparkles" aria-hidden="true">
          {SPARKLES.map((sp, i) => (
            <i
              key={i}
              style={
                {
                  "--x": sp.x,
                  "--y": sp.y,
                  "--s": sp.s,
                  "--t": sp.t,
                  "--d": sp.d,
                  "--c": sp.c,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <div className="desk-paper">
          <div className="pin pin-tl"></div>
          <div className="pin pin-tr"></div>
          <div className="mm-shine" aria-hidden="true"></div>

          <div className="title-content">
            <img
              src="images/title.gif"
              id="title-gif"
              alt="JEKETI RHYTHM"
              width={715}
              height={144}
              decoding="async"
              fetchPriority="high"
            />
            <button id="play-btn" className="gif-btn">
              <img
                src="images/play.gif"
                className="btn-gif"
                alt="Play"
                width={423}
                height={115}
                decoding="async"
                fetchPriority="high"
              />
            </button>
          </div>

          <p className="credit">Recreated by @BadutZY</p>
        </div>
      </div>
    </>
  );
}
