import {
  hasLineOfSight,
  pointToSegmentDistSq,
  segmentIntersectsAabb,
} from "../../simulation/collision";
import { ROLE_SPECS } from "../../simulation/roles";
import type { ProjectileEntity, RobotEntity } from "../../simulation/types";
import type { BattleWorldState } from "../world";

function applyDamage(
  world: BattleWorldState,
  attacker: RobotEntity | null,
  victim: RobotEntity,
  amount: number,
): void {
  if (!victim.alive || amount <= 0) return;
  victim.hp -= amount;
  victim.lastHitMs = world.elapsedMs;
  if (attacker) {
    attacker.damageDealt += amount;
  }
  if (victim.hp <= 0) {
    victim.hp = 0;
    victim.alive = false;
    victim.deathTimeMs = world.elapsedMs;
    if (attacker) {
      attacker.kills += 1;
    }
    world.bursts.push({
      id: `b-${world.nextId++}`,
      kind: "death",
      team: victim.team,
      x: victim.x,
      y: 1.15,
      z: victim.z,
      radius: 2.6,
      createdMs: world.elapsedMs,
      durationMs: 600,
    });
  }
}

function fireWeapon(
  world: BattleWorldState,
  shooter: RobotEntity,
  target: RobotEntity,
): void {
  const spec = ROLE_SPECS[shooter.role];
  const dx = target.x - shooter.x;
  const dz = target.z - shooter.z;
  const dist = Math.hypot(dx, dz);
  if (dist > spec.range || dist < 1e-4) return;
  if (
    !hasLineOfSight(shooter.x, shooter.z, target.x, target.z, world.colliders)
  )
    return;

  shooter.fireCooldownMs = spec.fireIntervalMs;
  shooter.lastFireMs = world.elapsedMs;

  // Medic healing beam
  if (shooter.role === "medic" && target.team === shooter.team) {
    const healed = Math.min(spec.healAmount, target.maxHp - target.hp);
    if (healed <= 0) return;
    target.hp += healed;
    shooter.healingDone += healed;
    world.beams.push({
      id: `bm-${world.nextId++}`,
      kind: "heal",
      team: shooter.team,
      x1: shooter.x,
      z1: shooter.z,
      x2: target.x,
      z2: target.z,
      createdMs: world.elapsedMs,
      durationMs: 360,
    });
    return;
  }

  // Muzzle flash
  const dirX = dx / dist;
  const dirZ = dz / dist;
  world.bursts.push({
    id: `b-${world.nextId++}`,
    kind: "muzzle",
    team: shooter.team,
    x: shooter.x + dirX * (shooter.radius + 0.45),
    y: 1.35,
    z: shooter.z + dirZ * (shooter.radius + 0.45),
    radius: 0.75,
    createdMs: world.elapsedMs,
    durationMs: 120,
  });

  // Sniper instant railgun beam
  if (spec.weaponKind === "rail") {
    applyDamage(world, shooter, target, spec.damage);
    world.beams.push({
      id: `bm-${world.nextId++}`,
      kind: "rail",
      team: shooter.team,
      x1: shooter.x + dirX * 0.8,
      z1: shooter.z + dirZ * 0.8,
      x2: target.x,
      z2: target.z,
      createdMs: world.elapsedMs,
      durationMs: 320,
    });
    world.bursts.push({
      id: `b-${world.nextId++}`,
      kind: "impact",
      team: shooter.team,
      x: target.x,
      y: 1.3,
      z: target.z,
      radius: 1.4,
      createdMs: world.elapsedMs,
      durationMs: 260,
    });
    return;
  }

  // Projectile weapons (Assault bolt, Tank splash shell, Medic defense bolt)
  const spread = shooter.role === "assault" ? world.rng.range(-0.04, 0.04) : 0;
  const cos = Math.cos(spread);
  const sin = Math.sin(spread);
  const vx = (dirX * cos - dirZ * sin) * spec.projectileSpeed;
  const vz = (dirX * sin + dirZ * cos) * spec.projectileSpeed;

  const proj: ProjectileEntity = {
    id: `p-${world.nextId++}`,
    ownerId: shooter.id,
    team: shooter.team,
    role: shooter.role,
    x: shooter.x + dirX * (shooter.radius + 0.45),
    z: shooter.z + dirZ * (shooter.radius + 0.45),
    prevX: shooter.x,
    prevZ: shooter.z,
    vx,
    vz,
    damage: spec.damage,
    splashRadius: spec.splashRadius,
    lifeMs: 0,
    maxLifeMs: 2200,
  };
  world.ecs.add({ projectile: proj });
}

export function stepCombat(world: BattleWorldState, dtMs: number): void {
  const dtSec = dtMs / 1000;
  const robotMap = new Map<string, RobotEntity>();
  const allRobots: RobotEntity[] = [];

  for (const e of world.ecs.with("robot")) {
    robotMap.set(e.robot.id, e.robot);
    allRobots.push(e.robot);
  }

  // Firing phase (alternate order per tick for zero team bias)
  const ordered = world.tick % 2 === 0 ? allRobots : [...allRobots].reverse();
  for (const r of ordered) {
    if (!r.alive) continue;
    r.fireCooldownMs = Math.max(0, r.fireCooldownMs - dtMs);
    if (r.fireCooldownMs <= 0 && r.targetId) {
      const target = robotMap.get(r.targetId);
      if (target && target.alive) {
        fireWeapon(world, r, target);
      }
    }
  }

  // Projectile swept-hit advancement
  const toRemove: { projectile: ProjectileEntity }[] = [];
  for (const entity of world.ecs.with("projectile")) {
    const p = entity.projectile;
    p.prevX = p.x;
    p.prevZ = p.z;
    p.x += p.vx * dtSec;
    p.z += p.vz * dtSec;
    p.lifeMs += dtMs;

    let hitWall = false;
    let impactX = p.x;
    let impactZ = p.z;

    for (const box of world.colliders) {
      const t = segmentIntersectsAabb(p.prevX, p.prevZ, p.x, p.z, box);
      if (t !== null) {
        hitWall = true;
        impactX = p.prevX + (p.x - p.prevX) * t;
        impactZ = p.prevZ + (p.z - p.prevZ) * t;
        break;
      }
    }

    let directVictim: RobotEntity | null = null;
    if (!hitWall) {
      for (const r of allRobots) {
        if (!r.alive || r.team === p.team) continue;
        const hitR = r.radius + 0.25;
        if (
          pointToSegmentDistSq(r.x, r.z, p.prevX, p.prevZ, p.x, p.z) <=
          hitR * hitR
        ) {
          directVictim = r;
          impactX = r.x;
          impactZ = r.z;
          break;
        }
      }
    }

    if (hitWall || directVictim || p.lifeMs >= p.maxLifeMs) {
      toRemove.push(entity);
      const attacker = robotMap.get(p.ownerId) ?? null;

      if (p.splashRadius > 0 && (hitWall || directVictim)) {
        const sSq = p.splashRadius * p.splashRadius;
        for (const r of allRobots) {
          if (!r.alive || r.team === p.team) continue;
          const dx = r.x - impactX;
          const dz = r.z - impactZ;
          const dSq = dx * dx + dz * dz;
          if (dSq <= sSq) {
            const falloff = 1 - Math.sqrt(dSq) / (p.splashRadius * 1.4);
            applyDamage(world, attacker, r, p.damage * Math.max(0.45, falloff));
          }
        }
        world.bursts.push({
          id: `b-${world.nextId++}`,
          kind: "explosion",
          team: p.team,
          x: impactX,
          y: 1.0,
          z: impactZ,
          radius: p.splashRadius,
          createdMs: world.elapsedMs,
          durationMs: 420,
        });
      } else if (directVictim) {
        applyDamage(world, attacker, directVictim, p.damage);
        world.bursts.push({
          id: `b-${world.nextId++}`,
          kind: "impact",
          team: p.team,
          x: impactX,
          y: 1.25,
          z: impactZ,
          radius: 0.9,
          createdMs: world.elapsedMs,
          durationMs: 200,
        });
      } else if (hitWall) {
        world.bursts.push({
          id: `b-${world.nextId++}`,
          kind: "impact",
          team: p.team,
          x: impactX,
          y: 1.25,
          z: impactZ,
          radius: 0.7,
          createdMs: world.elapsedMs,
          durationMs: 180,
        });
      }
    }
  }

  for (const entity of toRemove) {
    world.ecs.remove(entity);
  }

  // Prune expired transient VFX
  while (
    world.beams.length > 0 &&
    world.elapsedMs - world.beams[0].createdMs > world.beams[0].durationMs
  ) {
    world.beams.shift();
  }
  while (
    world.bursts.length > 0 &&
    world.elapsedMs - world.bursts[0].createdMs > world.bursts[0].durationMs
  ) {
    world.bursts.shift();
  }
}
