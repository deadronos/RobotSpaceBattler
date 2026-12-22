import { useCallback, useEffect, useRef, useState } from "react";
import { BattleCanvas } from "./components/scene/BattleCanvas";
import { ControlDock } from "./components/ui/ControlDock";
import { TopHud } from "./components/ui/TopHud";
import { VictoryModal } from "./components/ui/VictoryModal";
import { BattleEngine } from "./ecs/battleEngine";
import { ARENAS } from "./simulation/arenas";
import type { ArenaId, SimSpeed } from "./simulation/types";
import { useGameStore } from "./state/gameStore";

export function App() {
  const engineRef = useRef<BattleEngine | null>(null);
  if (engineRef.current === null) {
    engineRef.current = new BattleEngine("reactor-core", 1337);
  }
  const engine = engineRef.current;

  const [worldKey, setWorldKey] = useState("reactor-core-1337");
  const setArenaId = useGameStore((s) => s.setArenaId);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const setAutoRestart = useGameStore((s) => s.setAutoRestart);
  const setSnapshot = useGameStore((s) => s.setSnapshot);
  const setShowStats = useGameStore((s) => s.setShowStats);

  useEffect(() => {
    setSnapshot(engine.getSnapshot());
  }, [engine, setSnapshot]);

  const handleSelectArena = useCallback(
    (id: ArenaId) => {
      const nextSeed = engine.world.seed + 1;
      engine.reset(id, nextSeed);
      setArenaId(id);
      setShowStats(false);
      setWorldKey(`${id}-${nextSeed}`);
      setSnapshot(engine.getSnapshot());
    },
    [engine, setArenaId, setShowStats, setSnapshot],
  );

  const handleReset = useCallback(() => {
    const id = engine.world.arena.id;
    const nextSeed = engine.world.seed + 1;
    engine.reset(id, nextSeed);
    setShowStats(false);
    setWorldKey(`${id}-${nextSeed}`);
    setSnapshot(engine.getSnapshot());
  }, [engine, setShowStats, setSnapshot]);

  const handleTogglePause = useCallback(() => {
    engine.togglePause();
    setSnapshot(engine.getSnapshot());
  }, [engine, setSnapshot]);

  const handleSpeedChange = useCallback(
    (speed: SimSpeed) => {
      engine.setSpeed(speed);
      setSpeed(speed);
    },
    [engine, setSpeed],
  );

  const handleAutoRestart = useCallback(
    (enabled: boolean) => {
      engine.setAutoRestart(enabled);
      setAutoRestart(enabled);
      setSnapshot(engine.getSnapshot());
    },
    [engine, setAutoRestart, setSnapshot],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowStats(false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLButtonElement
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        handleTogglePause();
      } else if (e.key === "r" || e.key === "R") {
        handleReset();
      } else if (e.key >= "1" && e.key <= "4") {
        const arena = ARENAS[Number(e.key) - 1];
        if (arena) handleSelectArena(arena.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleReset, handleSelectArena, handleTogglePause, setShowStats]);

  return (
    <main className="app-root">
      <BattleCanvas engine={engine} worldKey={worldKey} />
      <TopHud onSelectArena={handleSelectArena} />
      <ControlDock
        onTogglePause={handleTogglePause}
        onReset={handleReset}
        onSpeedChange={handleSpeedChange}
      />
      <VictoryModal
        onRematch={handleReset}
        onSelectArena={handleSelectArena}
        onToggleAutoRestart={handleAutoRestart}
      />
    </main>
  );
}

export default App;
