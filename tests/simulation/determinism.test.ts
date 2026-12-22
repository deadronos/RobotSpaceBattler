import { describe, expect, it } from "vitest";
import { BattleEngine, FIXED_DT_MS } from "../../src/ecs/battleEngine";
import { ARENAS } from "../../src/simulation/arenas";

describe("BattleEngine determinism and lifecycle", () => {
  it("produces identical snapshots for the same seed and arena", () => {
    const a = new BattleEngine("reactor-core", 4242);
    const b = new BattleEngine("reactor-core", 4242);

    for (let i = 0; i < 600; i++) {
      a.stepFixed(FIXED_DT_MS);
      b.stepFixed(FIXED_DT_MS);
    }

    expect(a.getSnapshot()).toEqual(b.getSnapshot());
    expect(a.world.tick).toBe(600);
  });

  it("runs cleanly across all 4 arenas without NaN coordinates", () => {
    for (const arena of ARENAS) {
      const engine = new BattleEngine(arena.id, 777);
      for (let i = 0; i < 450; i++) {
        engine.stepFixed(FIXED_DT_MS);
      }

      const snap = engine.getSnapshot();
      expect(snap.arenaId).toBe(arena.id);
      expect(snap.robots).toHaveLength(16);

      const totalDamage = snap.robots.reduce(
        (sum, r) => sum + r.damageDealt,
        0,
      );
      expect(totalDamage).toBeGreaterThan(0);

      for (const e of engine.world.ecs.with("robot")) {
        expect(Number.isFinite(e.robot.x)).toBe(true);
        expect(Number.isFinite(e.robot.z)).toBe(true);
      }
    }
  });

  it("freezes simulation state while paused", () => {
    const engine = new BattleEngine("docking-bay", 101);
    engine.stepFixed(FIXED_DT_MS);
    const before = engine.getSnapshot();

    engine.togglePause();
    expect(engine.world.phase).toBe("paused");
    for (let i = 0; i < 60; i++) {
      engine.stepFixed(FIXED_DT_MS);
    }

    const after = engine.getSnapshot();
    expect(after.tick).toBe(before.tick);
    expect(after.elapsedMs).toBe(before.elapsedMs);
  });

  it("reaches a victory phase and supports auto-restart toggle", () => {
    const engine = new BattleEngine("orbital-trench", 9001);
    engine.setAutoRestart(false);

    for (let i = 0; i < 7500 && engine.world.phase === "running"; i++) {
      engine.stepFixed(FIXED_DT_MS);
    }

    expect(engine.world.phase).toBe("victory");
    expect(engine.world.winner).not.toBeNull();
    expect(engine.world.restartCountdownMs).toBeNull();

    engine.setAutoRestart(true);
    expect(engine.world.restartCountdownMs).toBe(5000);
  });
});
