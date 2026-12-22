import { resolveCircleAabb } from "../../simulation/collision";
import type { RobotEntity } from "../../simulation/types";
import type { BattleWorldState } from "../world";
import { getHazardSlowFactor } from "./hazardSystem";

export function stepMovement(world: BattleWorldState, dtMs: number): void {
  const dtSec = dtMs / 1000;
  const aliveRobots: RobotEntity[] = [];

  for (const e of world.ecs.with("robot")) {
    const r = e.robot;
    if (!r.alive) continue;
    const slow = getHazardSlowFactor(world, r.x, r.z);
    r.x += r.vx * slow * dtSec;
    r.z += r.vz * slow * dtSec;
    aliveRobots.push(r);
  }

  // Soft robot-vs-robot separation
  for (let i = 0; i < aliveRobots.length; i++) {
    const a = aliveRobots[i];
    for (let j = i + 1; j < aliveRobots.length; j++) {
      const b = aliveRobots[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const minDist = a.radius + b.radius + 0.25;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;
      }
    }
  }

  // Wall/prop collision + arena bounds clamping
  const maxX = world.arena.halfWidth - 1.2;
  const maxZ = world.arena.halfDepth - 1.2;

  for (const r of aliveRobots) {
    for (const box of world.colliders) {
      const res = resolveCircleAabb(r.x, r.z, r.radius, box);
      if (res.hit) {
        r.x = res.x;
        r.z = res.z;
      }
    }
    r.x = Math.max(-maxX, Math.min(maxX, r.x));
    r.z = Math.max(-maxZ, Math.min(maxZ, r.z));
  }
}
