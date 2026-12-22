import type { RobotEntity } from "../../simulation/types";
import type { BattleWorldState } from "../world";

/** Updates arena hazard phases and applies damage to robots inside active zones. */
export function stepHazards(world: BattleWorldState, dtMs: number): void {
  const dtSec = dtMs / 1000;
  const robots = world.ecs.with("robot");

  for (const hz of world.hazards) {
    const cfg = hz.config;
    const cyclePos = (world.elapsedMs + cfg.phaseOffsetMs) % cfg.cycleMs;
    const idleMs = Math.max(0, cfg.cycleMs - cfg.telegraphMs - cfg.activeMs);

    if (cyclePos < idleMs) {
      hz.phase = "idle";
      hz.progress = idleMs > 0 ? cyclePos / idleMs : 0;
    } else if (cyclePos < idleMs + cfg.telegraphMs) {
      hz.phase = "telegraph";
      hz.progress = (cyclePos - idleMs) / cfg.telegraphMs;
    } else {
      hz.phase = "active";
      hz.progress = (cyclePos - idleMs - cfg.telegraphMs) / cfg.activeMs;
    }

    if (hz.phase !== "active") continue;

    const rSq = cfg.radius * cfg.radius;
    for (const entity of robots) {
      const r: RobotEntity = entity.robot;
      if (!r.alive) continue;
      const dx = r.x - cfg.x;
      const dz = r.z - cfg.z;
      if (dx * dx + dz * dz <= rSq) {
        r.hp -= cfg.dps * dtSec;
        r.lastHitMs = world.elapsedMs;
        if (r.hp <= 0) {
          r.hp = 0;
          r.alive = false;
          r.deathTimeMs = world.elapsedMs;
          world.bursts.push({
            id: `b-${world.nextId++}`,
            kind: "death",
            team: r.team,
            x: r.x,
            y: 1.1,
            z: r.z,
            radius: 2.2,
            createdMs: world.elapsedMs,
            durationMs: 550,
          });
        }
      }
    }
  }
}

/** Returns movement speed multiplier (<= 1) if robot is inside an active hazard. */
export function getHazardSlowFactor(
  world: BattleWorldState,
  x: number,
  z: number,
): number {
  let slow = 1;
  for (const hz of world.hazards) {
    if (hz.phase !== "active") continue;
    const dx = x - hz.config.x;
    const dz = z - hz.config.z;
    if (dx * dx + dz * dz <= hz.config.radius * hz.config.radius) {
      slow = Math.min(slow, hz.config.slowFactor);
    }
  }
  return slow;
}
