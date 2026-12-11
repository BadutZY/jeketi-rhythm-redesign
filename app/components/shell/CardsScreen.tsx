/* eslint-disable @next/next/no-img-element */
// Kerangka layar My Cards. Isi album dibuat saat runtime oleh app/game/features/cards.
export default function CardsScreen() {
  return (
    <>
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
    </>
  );
}
