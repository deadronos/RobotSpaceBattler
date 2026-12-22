import { hasLineOfSight } from "../../simulation/collision";
import { ROLE_SPECS } from "../../simulation/roles";
import type { RobotEntity } from "../../simulation/types";
import type { BattleWorldState } from "../world";

function findBestEnemy(
  world: BattleWorldState,
  self: RobotEntity,
  allRobots: readonly RobotEntity[],
): { target: RobotEntity; hasLos: boolean; dist: number } | null {
  let best: RobotEntity | null = null;
  let bestScore = Infinity;
  let bestLos = false;
  let bestDist = Infinity;

  for (const other of allRobots) {
    if (!other.alive || other.team === self.team) continue;
    const dx = other.x - self.x;
    const dz = other.z - self.z;
    const dist = Math.hypot(dx, dz);
    const los = hasLineOfSight(
      self.x,
      self.z,
      other.x,
      other.z,
      world.colliders,
    );
    // Strongly prefer visible targets and slightly prefer wounded enemies
    const hpPenalty = (other.hp / other.maxHp) * 4;
    const losPenalty = los ? 0 : 18;
    const score = dist + hpPenalty + losPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = other;
      bestLos = los;
      bestDist = dist;
    }
  }

  return best ? { target: best, hasLos: bestLos, dist: bestDist } : null;
}

function findWoundedAlly(
  world: BattleWorldState,
  self: RobotEntity,
  allRobots: readonly RobotEntity[],
): RobotEntity | null {
  let best: RobotEntity | null = null;
  let lowestRatio = 0.94;
  for (const other of allRobots) {
    if (!other.alive || other.team !== self.team || other.id === self.id)
      continue;
    const ratio = other.hp / other.maxHp;
    if (ratio < lowestRatio) {
      const los = hasLineOfSight(
        self.x,
        self.z,
        other.x,
        other.z,
        world.colliders,
      );
      const effectiveRatio = los ? ratio : ratio + 0.15;
      if (effectiveRatio < lowestRatio) {
        lowestRatio = effectiveRatio;
        best = other;
      }
    }
  }
  return best;
}

/** Computes a steering vector that avoids nearby obstacles & active hazards. */
function computeSteer(
  world: BattleWorldState,
  self: RobotEntity,
  desX: number,
  desZ: number,
): { vx: number; vz: number } {
  const spec = ROLE_SPECS[self.role];
  let sx = desX;
  let sz = desZ;

  // Evade telegraphing or active hazards
  for (const hz of world.hazards) {
    if (hz.phase === "idle") continue;
    const dx = self.x - hz.config.x;
    const dz = self.z - hz.config.z;
    const dist = Math.hypot(dx, dz);
    const dangerR = hz.config.radius + 2.4;
    if (dist < dangerR && dist > 1e-4) {
      const urgency = ((dangerR - dist) / dangerR) * 2.8;
      sx += (dx / dist) * urgency;
      sz += (dz / dist) * urgency;
    }
  }

  // Soft wall/prop feeler deflection so robots navigate smoothly around cover
  const feelDist = self.radius + 2.6;
  for (const box of world.colliders) {
    const cx = Math.max(box.x - box.halfW, Math.min(self.x, box.x + box.halfW));
    const cz = Math.max(box.z - box.halfD, Math.min(self.z, box.z + box.halfD));
    const dx = self.x - cx;
    const dz = self.z - cz;
    const dist = Math.hypot(dx, dz);
    if (dist < feelDist && dist > 1e-4) {
      const push = (feelDist - dist) / feelDist;
      const nx = dx / dist;
      const nz = dz / dist;
      // Tangential slide + outward nudge
      sx += (nx + -nz * self.strafeDir * 0.85) * push * 1.9;
      sz += (nz + nx * self.strafeDir * 0.85) * push * 1.9;
    }
  }

  const len = Math.hypot(sx, sz);
  if (len < 1e-4) return { vx: 0, vz: 0 };
  const scale = Math.min(1, len) * spec.speed;
  return { vx: (sx / len) * scale, vz: (sz / len) * scale };
}

export function stepAi(world: BattleWorldState, dtMs: number): void {
  const allRobots: RobotEntity[] = [];
  for (const e of world.ecs.with("robot")) {
    allRobots.push(e.robot);
  }

  // Alternate iteration order each tick to eliminate team-order bias
  const ordered = world.tick % 2 === 0 ? allRobots : [...allRobots].reverse();

  for (const self of ordered) {
    if (!self.alive) {
      self.vx = 0;
      self.vz = 0;
      continue;
    }

    const spec = ROLE_SPECS[self.role];
    self.strafeTimerMs -= dtMs;
    if (self.strafeTimerMs <= 0) {
      self.strafeDir = world.rng.sign();
      self.strafeTimerMs = world.rng.range(1100, 2600);
    }

    const enemyHit = findBestEnemy(world, self, allRobots);
    const allyToHeal =
      self.role === "medic" ? findWoundedAlly(world, self, allRobots) : null;

    let moveToX = 0;
    let moveToZ = 0;
    let aimTarget: RobotEntity | null = null;

    if (allyToHeal) {
      self.targetId = allyToHeal.id;
      aimTarget = allyToHeal;
      const dx = allyToHeal.x - self.x;
      const dz = allyToHeal.z - self.z;
      const dist = Math.hypot(dx, dz);
      if (dist > spec.preferredRange * 0.9 && dist > 1e-4) {
        moveToX = dx / dist;
        moveToZ = dz / dist;
      } else if (dist < 4.5 && dist > 1e-4) {
        moveToX = (-dx / dist) * 0.6;
        moveToZ = (-dz / dist) * 0.6;
      }
    } else if (enemyHit) {
      const { target, hasLos, dist } = enemyHit;
      self.targetId = target.id;
      aimTarget = target;
      const dx = target.x - self.x;
      const dz = target.z - self.z;
      const inv = dist > 1e-4 ? 1 / dist : 0;
      const dirX = dx * inv;
      const dirZ = dz * inv;
      const perpX = -dirZ * self.strafeDir;
      const perpZ = dirX * self.strafeDir;

      if (!hasLos || dist > spec.preferredRange * 1.15) {
        // Advance and flank around cover
        moveToX = dirX * 0.85 + perpX * 0.55;
        moveToZ = dirZ * 0.85 + perpZ * 0.55;
      } else if (dist < spec.preferredRange * 0.62 && self.role !== "tank") {
        // Kite backward while strafing
        moveToX = -dirX * 0.75 + perpX * 0.6;
        moveToZ = -dirZ * 0.75 + perpZ * 0.6;
      } else {
        // Hold optimal range with lateral strafing
        moveToX = perpX * 0.65;
        moveToZ = perpZ * 0.65;
      }
    } else {
      self.targetId = null;
    }

    const { vx, vz } = computeSteer(world, self, moveToX, moveToZ);
    // Smooth acceleration for weighty mechanical movement
    const blend = Math.min(1, (dtMs / 1000) * 8);
    self.vx += (vx - self.vx) * blend;
    self.vz += (vz - self.vz) * blend;

    if (aimTarget) {
      const targetAngle = Math.atan2(
        aimTarget.x - self.x,
        aimTarget.z - self.z,
      );
      let diff = targetAngle - self.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      self.facing += diff * Math.min(1, (dtMs / 1000) * 11);
    }
  }
}
