import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ControlDock } from "../../src/components/ui/ControlDock";
import { TopHud } from "../../src/components/ui/TopHud";
import { VictoryModal } from "../../src/components/ui/VictoryModal";
import { BattleEngine, FIXED_DT_MS } from "../../src/ecs/battleEngine";
import { useGameStore } from "../../src/state/gameStore";
import { getTeamColor, getTeamPalette } from "../../src/visuals/palette";

describe("v2 UI, store, and palette", () => {
  beforeEach(() => {
    const engine = new BattleEngine("reactor-core", 1337);
    engine.stepFixed(FIXED_DT_MS);
    useGameStore.setState({
      arenaId: "reactor-core",
      speed: 1,
      autoRestart: true,
      colorblind: false,
      cameraPreset: "tactical",
      showStats: false,
      series: { red: 1, blue: 2, draws: 0 },
      snapshot: engine.getSnapshot(),
    });
  });

  it("switches between standard and colorblind-safe palettes", () => {
    expect(getTeamPalette(false).red.label).toBe("CRIMSON");
    expect(getTeamPalette(true).red.label).toBe("AMBER");
    expect(getTeamColor("blue", true).label).toBe("AZURE");
  });

  it("updates Zustand game store actions", () => {
    const store = useGameStore.getState();
    store.setArenaId("foundry");
    store.setSpeed(2);
    store.setAutoRestart(false);
    store.toggleColorblind();
    store.setCameraPreset("cinematic");
    store.setShowStats(true);
    store.recordWinner("red");
    store.recordWinner("blue");
    store.recordWinner("draw");

    const next = useGameStore.getState();
    expect(next.arenaId).toBe("foundry");
    expect(next.speed).toBe(2);
    expect(next.autoRestart).toBe(false);
    expect(next.colorblind).toBe(true);
    expect(next.cameraPreset).toBe("cinematic");
    expect(next.showStats).toBe(true);
    expect(next.series).toEqual({ red: 2, blue: 3, draws: 1 });
  });

  it("renders TopHud and switches arenas on click", () => {
    const onSelectArena = vi.fn<(id: string) => void>();
    render(<TopHud onSelectArena={onSelectArena} />);

    expect(screen.getByText(/CRIMSON/)).toBeInTheDocument();
    expect(screen.getByText(/COBALT/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Slag Foundry" }));
    expect(onSelectArena).toHaveBeenCalledWith("foundry");
  });

  it("renders ControlDock and handles pause, reset, speed, camera, palette, and stats", () => {
    const onTogglePause = vi.fn<() => void>();
    const onReset = vi.fn<() => void>();
    const onSpeedChange = vi.fn<(speed: number) => void>();

    render(
      <ControlDock
        onTogglePause={onTogglePause}
        onReset={onReset}
        onSpeedChange={onSpeedChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Pause/ }));
    expect(onTogglePause).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: /New Match/ }));
    expect(onReset).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "2×" }));
    expect(onSpeedChange).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole("button", { name: "Cinematic" }));
    expect(useGameStore.getState().cameraPreset).toBe("cinematic");

    fireEvent.click(screen.getByRole("button", { name: "Palette" }));
    expect(useGameStore.getState().colorblind).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Stats" }));
    expect(useGameStore.getState().showStats).toBe(true);
  });

  it("renders VictoryModal when stats are open or match is won", () => {
    const onRematch = vi.fn<() => void>();
    const onSelectArena = vi.fn<(id: string) => void>();
    const onToggleAutoRestart = vi.fn<(enabled: boolean) => void>();

    useGameStore.setState({ showStats: true });
    render(
      <VictoryModal
        onRematch={onRematch}
        onSelectArena={onSelectArena}
        onToggleAutoRestart={onToggleAutoRestart}
      />,
    );

    expect(
      screen.getByRole("dialog", { name: "COMBAT TELEMETRY" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Rematch/ }));
    expect(onRematch).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: /Next Arena/ }));
    expect(onSelectArena).toHaveBeenCalledWith("docking-bay");

    fireEvent.click(screen.getByRole("checkbox"));
    expect(onToggleAutoRestart).toHaveBeenCalledWith(false);
  });
});
