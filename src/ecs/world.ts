import { World } from "miniplex";
import { getArenaConfig } from "../simulation/arenas";
import { buildArenaColliders, type ColliderBox } from "../simulation/collision";
import { SeededRng } from "../simulation/prng";
import { DEFAULT_SQUAD_ROLES, ROLE_SPECS } from "../simulation/roles";
import type {
  ArenaConfig,
  ArenaId,
  BeamEffect,
  BurstEffect,
  HazardRuntimeState,
  MatchPhase,
  ProjectileEntity,
  RobotEntity,
  TeamId,
} from "../simulation/types";

export interface EcsEntity {
  robot?: RobotEntity;
  projectile?: ProjectileEntity;
}

export interface BattleWorldState {
  readonly ecs: World<EcsEntity>;
  readonly arena: ArenaConfig;
  readonly colliders: readonly ColliderBox[];
  readonly hazards: HazardRuntimeState[];
  readonly beams: BeamEffect[];
  readonly bursts: BurstEffect[];
  readonly rng: SeededRng;
  readonly seed: number;
  tick: number;
  elapsedMs: number;
  phase: MatchPhase;
  winner: TeamId | "draw" | null;
  restartCountdownMs: number | null;
  nextId: number;
}

export function createBattleWorld(
  arenaId: ArenaId,
  seed: number,
): BattleWorldState {
  const arena = getArenaConfig(arenaId);
  const colliders = buildArenaColliders(arena);
  const rng = new SeededRng(seed);
  const ecs = new World<EcsEntity>();

  const hazards: HazardRuntimeState[] = arena.hazards.map((config) => ({
    config,
    phase: "idle",
    progress: 0,
  }));

  const spawnTeam = (
    team: TeamId,
    spawns: readonly { x: number; z: number }[],
  ) => {
    const facing = team === "red" ? Math.PI / 2 : -Math.PI / 2;
    DEFAULT_SQUAD_ROLES.forEach((role, idx) => {
      const spec = ROLE_SPECS[role];
      const spawn = spawns[idx % spawns.length];
      const jitterX = rng.range(-0.35, 0.35);
      const jitterZ = rng.range(-0.35, 0.35);
      const robot: RobotEntity = {
        id: `${team}-${role}-${idx}`,
        team,
        role,
        x: spawn.x + jitterX,
        z: spawn.z + jitterZ,
        vx: 0,
        vz: 0,
        facing,
        radius: spec.radius,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        alive: true,
        deathTimeMs: -1,
        fireCooldownMs: rng.range(100, spec.fireIntervalMs * 0.6),
        lastFireMs: -1000,
        lastHitMs: -1000,
        targetId: null,
        strafeDir: rng.sign(),
        strafeTimerMs: rng.range(900, 2200),
        damageDealt: 0,
        healingDone: 0,
        kills: 0,
      };
      ecs.add({ robot });
    });
  };

  spawnTeam("red", arena.redSpawns);
  spawnTeam("blue", arena.blueSpawns);

  return {
    ecs,
    arena,
    colliders,
    hazards,
    beams: [],
    bursts: [],
    rng,
    seed,
    tick: 0,
    elapsedMs: 0,
    phase: "running",
    winner: null,
    restartCountdownMs: null,
    nextId: 1,
  };
}
