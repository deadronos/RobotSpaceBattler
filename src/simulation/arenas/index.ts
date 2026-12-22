import type { ArenaConfig, ArenaId } from "../types";
import { DOCKING_BAY_ARENA } from "./dockingBay";
import { FOUNDRY_ARENA } from "./foundry";
import { ORBITAL_TRENCH_ARENA } from "./orbitalTrench";
import { REACTOR_CORE_ARENA } from "./reactorCore";

export const ARENAS: readonly ArenaConfig[] = [
  REACTOR_CORE_ARENA,
  DOCKING_BAY_ARENA,
  ORBITAL_TRENCH_ARENA,
  FOUNDRY_ARENA,
];

const ARENA_MAP: Record<ArenaId, ArenaConfig> = {
  "reactor-core": REACTOR_CORE_ARENA,
  "docking-bay": DOCKING_BAY_ARENA,
  "orbital-trench": ORBITAL_TRENCH_ARENA,
  foundry: FOUNDRY_ARENA,
};

export function getArenaConfig(id: ArenaId): ArenaConfig {
  return ARENA_MAP[id];
}
