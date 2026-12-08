import GameShell from "./GameShell";
import GameLoader from "./GameLoader";
import ComboMeter from "./ComboMeter";

export default function Page() {
  return (
    <>
      <GameShell />
      <ComboMeter />
      <GameLoader />
    </>
  );
}