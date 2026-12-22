import type { RobotRole } from "./types";

export interface RoleSpec {
  readonly role: RobotRole;
  readonly label: string;
  readonly maxHp: number;
  readonly speed: number;
  readonly radius: number;
  readonly range: number;
  readonly preferredRange: number;
  readonly fireIntervalMs: number;
  readonly damage: number;
  readonly projectileSpeed: number;
  readonly splashRadius: number;
  readonly healAmount: number;
  readonly weaponKind: "bolt" | "shell" | "rail" | "heal";
  readonly modelPath: string;
  readonly modelScale: number;
  readonly barHeight: number;
}

export const ROLE_SPECS: Record<RobotRole, RoleSpec> = {
  assault: {
    role: "assault",
    label: "Assault",
    maxHp: 130,
    speed: 7.4,
    radius: 0.72,
    range: 18,
    preferredRange: 11,
    fireIntervalMs: 420,
    damage: 14,
    projectileSpeed: 34,
    splashRadius: 0,
    healAmount: 0,
    weaponKind: "bolt",
    modelPath: "models/robot_assault.glb",
    modelScale: 1.0,
    barHeight: 2.55,
  },
  tank: {
    role: "tank",
    label: "Tank",
    maxHp: 250,
    speed: 4.8,
    radius: 1.02,
    range: 15,
    preferredRange: 7.5,
    fireIntervalMs: 1150,
    damage: 32,
    projectileSpeed: 22,
    splashRadius: 2.8,
    healAmount: 0,
    weaponKind: "shell",
    modelPath: "models/robot_tank.glb",
    modelScale: 1.08,
    barHeight: 2.6,
  },
  sniper: {
    role: "sniper",
    label: "Sniper",
    maxHp: 90,
    speed: 6.4,
    radius: 0.65,
    range: 34,
    preferredRange: 25,
    fireIntervalMs: 1750,
    damage: 44,
    projectileSpeed: 0,
    splashRadius: 0,
    healAmount: 0,
    weaponKind: "rail",
    modelPath: "models/robot_sniper.glb",
    modelScale: 1.02,
    barHeight: 2.75,
  },
  medic: {
    role: "medic",
    label: "Medic",
    maxHp: 115,
    speed: 6.8,
    radius: 0.68,
    range: 14,
    preferredRange: 9,
    fireIntervalMs: 650,
    damage: 9,
    projectileSpeed: 28,
    splashRadius: 0,
    healAmount: 18,
    weaponKind: "heal",
    modelPath: "models/robot_medic.glb",
    modelScale: 1.0,
    barHeight: 2.45,
  },
};

/** Balanced 8-unit squad roster per team (16 robots total). */
export const DEFAULT_SQUAD_ROLES: readonly RobotRole[] = [
  "tank",
  "tank",
  "assault",
  "assault",
  "assault",
  "sniper",
  "sniper",
  "medic",
];
