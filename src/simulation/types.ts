export type TeamId = "red" | "blue";

export type RobotRole = "assault" | "tank" | "sniper" | "medic";

export type ArenaId =
  | "reactor-core"
  | "docking-bay"
  | "orbital-trench"
  | "foundry";

export type PropKind =
  | "reactor_core"
  | "cargo_crate"
  | "cover_pillar"
  | "foundry_furnace";

export type HazardKind =
  | "plasma_ring"
  | "thruster_vent"
  | "ion_storm"
  | "thermal_vent";

export type HazardPhase = "idle" | "telegraph" | "active";

export type MatchPhase = "running" | "paused" | "victory";

export type SimSpeed = 0.5 | 1 | 2 | 4;

export interface Vec2 {
  x: number;
  z: number;
}

export interface AabbObstacle {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly halfW: number;
  readonly halfD: number;
  readonly height: number;
  readonly blocksLos: boolean;
  readonly trimColor?: string;
}

export interface ArenaPropPlacement {
  readonly id: string;
  readonly kind: PropKind;
  readonly x: number;
  readonly z: number;
  readonly rotationY: number;
  readonly scale: number;
  readonly colliderHalfW: number;
  readonly colliderHalfD: number;
  readonly blocksLos: boolean;
}

export interface ArenaHazardConfig {
  readonly id: string;
  readonly kind: HazardKind;
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly cycleMs: number;
  readonly telegraphMs: number;
  readonly activeMs: number;
  readonly phaseOffsetMs: number;
  readonly dps: number;
  readonly slowFactor: number;
}

export interface ArenaTheme {
  readonly background: string;
  readonly fogColor: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly floorBase: string;
  readonly floorLine: string;
  readonly floorAccent: string;
  readonly wallColor: string;
  readonly wallTrim: string;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly sunColor: string;
  readonly sunIntensity: number;
  readonly sunPosition: readonly [number, number, number];
  readonly rimColorA: string;
  readonly rimColorB: string;
  readonly hazardColor: string;
  readonly starDensity: number;
}

export interface ArenaConfig {
  readonly id: ArenaId;
  readonly name: string;
  readonly subtitle: string;
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly walls: readonly AabbObstacle[];
  readonly props: readonly ArenaPropPlacement[];
  readonly hazards: readonly ArenaHazardConfig[];
  readonly redSpawns: readonly Vec2[];
  readonly blueSpawns: readonly Vec2[];
  readonly theme: ArenaTheme;
}

export interface RobotEntity {
  readonly id: string;
  readonly team: TeamId;
  readonly role: RobotRole;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  radius: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  deathTimeMs: number;
  fireCooldownMs: number;
  lastFireMs: number;
  lastHitMs: number;
  targetId: string | null;
  strafeDir: number;
  strafeTimerMs: number;
  damageDealt: number;
  healingDone: number;
  kills: number;
}

export interface ProjectileEntity {
  readonly id: string;
  readonly ownerId: string;
  readonly team: TeamId;
  readonly role: RobotRole;
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  damage: number;
  splashRadius: number;
  lifeMs: number;
  maxLifeMs: number;
}

export interface BeamEffect {
  readonly id: string;
  readonly kind: "rail" | "heal";
  readonly team: TeamId;
  readonly x1: number;
  readonly z1: number;
  readonly x2: number;
  readonly z2: number;
  readonly createdMs: number;
  readonly durationMs: number;
}

export interface BurstEffect {
  readonly id: string;
  readonly kind: "impact" | "explosion" | "death" | "muzzle";
  readonly team: TeamId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly createdMs: number;
  readonly durationMs: number;
}

export interface HazardRuntimeState {
  readonly config: ArenaHazardConfig;
  phase: HazardPhase;
  progress: number;
}

export interface RobotHudSummary {
  readonly id: string;
  readonly team: TeamId;
  readonly role: RobotRole;
  readonly hp: number;
  readonly maxHp: number;
  readonly alive: boolean;
  readonly kills: number;
  readonly damageDealt: number;
  readonly healingDone: number;
}

export interface MatchSnapshot {
  readonly arenaId: ArenaId;
  readonly seed: number;
  readonly phase: MatchPhase;
  readonly elapsedMs: number;
  readonly tick: number;
  readonly winner: TeamId | "draw" | null;
  readonly restartCountdownMs: number | null;
  readonly redAlive: number;
  readonly blueAlive: number;
  readonly redHpRatio: number;
  readonly blueHpRatio: number;
  readonly robots: readonly RobotHudSummary[];
}
