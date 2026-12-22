import { describe, expect, it } from "vitest";
import { ARENAS, getArenaConfig } from "../../src/simulation/arenas";
import {
  buildArenaColliders,
  resolveCircleAabb,
} from "../../src/simulation/collision";

describe("Arena configurations", () => {
  it("exposes 4 distinct themed arenas", () => {
    expect(ARENAS).toHaveLength(4);
    for (const arena of ARENAS) {
      expect(getArenaConfig(arena.id)).toBe(arena);
      expect(arena.redSpawns.length).toBeGreaterThanOrEqual(8);
      expect(arena.blueSpawns.length).toBeGreaterThanOrEqual(8);
      expect(arena.hazards.length).toBeGreaterThanOrEqual(1);
      expect(arena.props.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("keeps all spawn positions clear of static colliders", () => {
    for (const arena of ARENAS) {
      const colliders = buildArenaColliders(arena);
      const allSpawns = [...arena.redSpawns, ...arena.blueSpawns];
      for (const sp of allSpawns) {
        for (const box of colliders) {
          const res = resolveCircleAabb(sp.x, sp.z, 1.0, box);
          expect(res.hit).toBe(false);
        }
      }
    }
  });
});
