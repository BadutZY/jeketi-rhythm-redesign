// Markup statis halaman. Semua bagian lain (kartu lagu, shop, daily, hasil, option, overlay...)
// dibuat saat runtime oleh script game di app/game (lihat app/game/manifest.ts).
// Urutan komponen di bawah = urutan elemen di DOM; jangan diubah karena gaya dan script
// bergantung padanya.
import CardsScreen from "./shell/CardsScreen";
import GameStage from "./shell/GameStage";
import RotateHint from "./shell/RotateHint";
import SongSelectScreen from "./shell/SongSelectScreen";
import TitleScreen from "./shell/TitleScreen";

export default function GameShell() {
  return (
    <>
      <RotateHint />
      <TitleScreen />
      <SongSelectScreen />
      <CardsScreen />
      <GameStage />
    </>
  );
}
