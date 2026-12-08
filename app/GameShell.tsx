/* eslint-disable @next/next/no-img-element */
// Static markup of the original page. Everything else (song cards, shop, daily,
// results, options, overlays...) is generated at runtime by the game scripts in
// app/game/legacy, exactly like the original.
import type { CSSProperties } from "react";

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

export default function GameShell() {
  return (
    <>
      <div id="rotate-hint">
        <div className="rot-icon">
          <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
          </svg>
        </div>
        <div>
          TAP FOR FULLSCREEN
          <br />
          AND LANDSCAPE
        </div>
        <small>
          (iPhone/iPad: Share -&gt; Add to Home Screen, unlock screen rotation trus miringin aja
          device nya)
        </small>
      </div>

      {/* mm-in = animasi intro layar judul (lihat app/styles/intro-transitions.css).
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

      <div id="menu-screen" style={{ display: "none" }}>
        <div className="menu-header">
          <button id="shop-btn" className="gif-btn" aria-label="Card Shop">
            <img src="images/shop.gif" className="btn-gif" alt="Shop" />
          </button>
          <div id="menu-left-btns">
            <button id="back-to-main-btn" className="gif-btn" aria-label="Back">
              <span className="back-pill">BACK</span>
            </button>
            <button id="option-btn" className="gif-btn" aria-label="Options">
              <span className="back-pill option-pill">OPTION</span>
            </button>
          </div>
          <button id="daily-btn" className="gif-btn" aria-label="Daily">
            <span className="btn-fallback">
              <svg
                viewBox="0 0 24 24"
                width="1em"
                height="1em"
                fill="currentColor"
                aria-hidden="true"
                focusable="false"
                style={{ verticalAlign: "-0.14em", marginRight: "0.3em" }}
              >
                <path d="M20 6h-2.18c.11-.31.18-.65.18-1a3 3 0 0 0-3-3c-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.67A3 3 0 0 0 9 2a3 3 0 0 0-3 3c0 .35.07.69.18 1H4a2 2 0 0 0-2 2v3h20V8a2 2 0 0 0-2-2zm-5-2a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM9 4a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM3 12v7a2 2 0 0 0 2 2h6v-9H3zm10 0v9h6a2 2 0 0 0 2-2v-7h-8z" />
              </svg>
              DAILY
            </span>
          </button>
          <img src="images/pick-song.gif" id="pick-song-gif" alt="Pick a Song" />
          <button id="my-cards-btn" className="gif-btn" aria-label="My Cards">
            <img src="images/my-cards.gif" className="btn-gif" alt="My Cards" />
          </button>
        </div>
        <div id="song-grid"></div>
      </div>

      <div id="cards-screen" style={{ display: "none" }}>
        <div className="cards-header">
          <button id="cards-back-btn" className="gif-btn" aria-label="Back">
            <span className="back-pill">BACK</span>
          </button>
          <img src="images/my-cards.gif" id="cards-title-gif" alt="My Cards" />
          <div id="cards-progress" className="cards-progress"></div>
        </div>
        <div id="cards-tabs"></div>
        <div id="cards-sheet">
          <div className="pin pin-tl"></div>
          <div className="pin pin-tr"></div>
          <div id="cards-members"></div>
          <div id="cards-row"></div>
        </div>
      </div>
      <div id="cards-toast"></div>

      {/* Disembunyikan sejak HTML awal. Sebelumnya #game (latar ungu) dan #score baru
          disembunyikan oleh game.js setelah semua script termuat, sehingga layar ungu
          "Score: 0" sempat muncul menutupi layar judul saat website baru dibuka.
          game.js tetap mengatur display-nya sendiri seperti biasa. */}
      <div id="game" style={{ display: "none" }}>
        <div id="playfield">
          <canvas id="field-bg"></canvas>
          <canvas id="field"></canvas>
        </div>
      </div>

      <div id="score" style={{ display: "none" }}>
        Score: 0
      </div>
      <div id="combo" className="off">
        <span className="combo-num"></span>
        <span className="combo-label">COMBO</span>
      </div>
      <div id="judgement"></div>

      <audio id="music" preload="auto"></audio>
    </>
  );
}