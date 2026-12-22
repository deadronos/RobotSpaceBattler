import { create } from "zustand";
import type { ArenaId, MatchSnapshot, SimSpeed } from "../simulation/types";

export type CameraPreset = "tactical" | "cinematic" | "overhead";

export interface SeriesScore {
  readonly red: number;
  readonly blue: number;
  readonly draws: number;
}

interface GameUiState {
  arenaId: ArenaId;
  speed: SimSpeed;
  autoRestart: boolean;
  colorblind: boolean;
  cameraPreset: CameraPreset;
  showStats: boolean;
  series: SeriesScore;
  snapshot: MatchSnapshot | null;
  setArenaId: (arenaId: ArenaId) => void;
  setSpeed: (speed: SimSpeed) => void;
  setAutoRestart: (enabled: boolean) => void;
  toggleColorblind: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setShowStats: (show: boolean) => void;
  setSnapshot: (snapshot: MatchSnapshot) => void;
  recordWinner: (winner: "red" | "blue" | "draw") => void;
}

export const useGameStore = create<GameUiState>((set) => ({
  arenaId: "reactor-core",
  speed: 1,
  autoRestart: true,
  colorblind: false,
  cameraPreset: "tactical",
  showStats: false,
  series: { red: 0, blue: 0, draws: 0 },
  snapshot: null,
  setArenaId: (arenaId) => set({ arenaId }),
  setSpeed: (speed) => set({ speed }),
  setAutoRestart: (autoRestart) => set({ autoRestart }),
  toggleColorblind: () => set((s) => ({ colorblind: !s.colorblind })),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  setShowStats: (showStats) => set({ showStats }),
  setSnapshot: (snapshot) => set({ snapshot }),
  recordWinner: (winner) =>
    set((s) => ({
      series: {
        red: s.series.red + (winner === "red" ? 1 : 0),
        blue: s.series.blue + (winner === "blue" ? 1 : 0),
        draws: s.series.draws + (winner === "draw" ? 1 : 0),
      },
    })),
}));
