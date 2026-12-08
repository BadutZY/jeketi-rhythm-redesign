/* eslint-disable @next/next/no-img-element */
// Static markup of the original page. Everything else (song cards, shop, daily,
// results, options, overlays...) is generated at runtime by the game scripts in
// app/game/legacy, exactly like the original.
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

      <div id="main-menu-screen">
        <div className="desk-paper">
          <div className="pin pin-tl"></div>
          <div className="pin pin-tr"></div>

          <div className="title-content">
            <img src="images/title.gif" id="title-gif" alt="JEKETI RHYTHM" />
            <button id="play-btn" className="gif-btn">
              <img src="images/play.gif" className="btn-gif" alt="Play" />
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

      <div id="game">
        <div id="playfield">
          <canvas id="field-bg"></canvas>
          <canvas id="field"></canvas>
        </div>
      </div>

      <div id="score">Score: 0</div>
      <div id="combo" className="off">
        <span className="combo-num"></span>
        <span className="combo-label">COMBO</span>
      </div>
      <div id="judgement"></div>

      <audio id="music" preload="auto"></audio>
    </>
  );
}