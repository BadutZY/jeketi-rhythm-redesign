import ComboMeter from "./components/ComboMeter";
import GameLoader from "./components/GameLoader";
import GameShell from "./components/GameShell";

export default function Page() {
  return (
    <>
      <GameShell />
      <ComboMeter />
      <GameLoader />
    </>
  );
}
