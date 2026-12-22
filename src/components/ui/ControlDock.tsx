import type { SimSpeed } from "../../simulation/types";
import { type CameraPreset, useGameStore } from "../../state/gameStore";

const SPEEDS: readonly SimSpeed[] = [0.5, 1, 2, 4];
const CAMERAS: readonly { id: CameraPreset; label: string }[] = [
  { id: "tactical", label: "Tactical" },
  { id: "cinematic", label: "Cinematic" },
  { id: "overhead", label: "Overhead" },
];

interface ControlDockProps {
  onTogglePause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: SimSpeed) => void;
}

export function ControlDock({
  onTogglePause,
  onReset,
  onSpeedChange,
}: ControlDockProps) {
  const snapshot = useGameStore((s) => s.snapshot);
  const speed = useGameStore((s) => s.speed);
  const cameraPreset = useGameStore((s) => s.cameraPreset);
  const colorblind = useGameStore((s) => s.colorblind);
  const setCameraPreset = useGameStore((s) => s.setCameraPreset);
  const toggleColorblind = useGameStore((s) => s.toggleColorblind);
  const setShowStats = useGameStore((s) => s.setShowStats);

  const isPaused = snapshot?.phase === "paused";

  return (
    <footer className="control-dock glass-panel" aria-label="Match Controls">
      <div className="dock-group">
        <button
          type="button"
          className="dock-btn primary"
          onClick={onTogglePause}
        >
          {isPaused ? "▶ Resume" : "❚❚ Pause"}
        </button>
        <button
          type="button"
          className="dock-btn"
          onClick={onReset}
          title="New Seed (R)"
        >
          ↻ New Match
        </button>
      </div>

      <div className="dock-divider" />

      <div className="dock-group" role="group" aria-label="Simulation Speed">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            className={`dock-btn compact ${speed === s ? "active" : ""}`}
            onClick={() => onSpeedChange(s)}
            aria-pressed={speed === s}
          >
            {s}×
          </button>
        ))}
      </div>

      <div className="dock-divider" />

      <div className="dock-group" role="group" aria-label="Camera Presets">
        {CAMERAS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`dock-btn compact ${cameraPreset === c.id ? "active" : ""}`}
            onClick={() => setCameraPreset(c.id)}
            aria-pressed={cameraPreset === c.id}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="dock-divider" />

      <div className="dock-group">
        <button
          type="button"
          className={`dock-btn compact ${colorblind ? "active" : ""}`}
          onClick={toggleColorblind}
          aria-pressed={colorblind}
          title="Toggle colorblind-safe Okabe-Ito palette"
        >
          Palette
        </button>
        <button
          type="button"
          className="dock-btn compact"
          onClick={() => setShowStats(true)}
        >
          Stats
        </button>
      </div>
    </footer>
  );
}
