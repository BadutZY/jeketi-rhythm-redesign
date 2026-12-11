// Panggung permainan: canvas lintasan, skor, combo, judgement dan elemen audio lagu.
export default function GameStage() {
  return (
    <>
      {/* Disembunyikan sejak HTML awal. Sebelumnya #game (latar ungu) dan #score baru
        disembunyikan oleh mesin game setelah semua script termuat, sehingga layar ungu
        "Score: 0" sempat muncul menutupi layar judul saat website baru dibuka.
        Mesin game tetap mengatur display-nya sendiri seperti biasa. */}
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
