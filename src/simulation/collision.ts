import type { AabbObstacle, ArenaConfig } from "./types";

export interface ColliderBox {
  readonly x: number;
  readonly z: number;
  readonly halfW: number;
  readonly halfD: number;
  readonly blocksLos: boolean;
}

/** Extracts all static collision boxes (walls + solid props) for an arena. */
export function buildArenaColliders(arena: ArenaConfig): ColliderBox[] {
  const boxes: ColliderBox[] = [];
  for (const w of arena.walls) {
    boxes.push({
      x: w.x,
      z: w.z,
      halfW: w.halfW,
      halfD: w.halfD,
      blocksLos: w.blocksLos,
    });
  }
  for (const p of arena.props) {
    if (p.colliderHalfW > 0 && p.colliderHalfD > 0) {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: p.colliderHalfW,
        halfD: p.colliderHalfD,
        blocksLos: p.blocksLos,
      });
    }
  }
  return boxes;
}

/** Pushes a circle (x, z, radius) out of an AABB if overlapping. */
export function resolveCircleAabb(
  x: number,
  z: number,
  radius: number,
  box: ColliderBox | AabbObstacle,
): { x: number; z: number; hit: boolean } {
  const minX = box.x - box.halfW;
  const maxX = box.x + box.halfW;
  const minZ = box.z - box.halfD;
  const maxZ = box.z + box.halfD;

  const closestX = Math.max(minX, Math.min(x, maxX));
  const closestZ = Math.max(minZ, Math.min(z, maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z, hit: false };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
      hit: true,
    };
  }

  // Center is inside box: push along shallowest axis
  const penLeft = x - minX;
  const penRight = maxX - x;
  const penTop = z - minZ;
  const penBot = maxZ - z;
  const minPen = Math.min(penLeft, penRight, penTop, penBot);

  if (minPen === penLeft) return { x: minX - radius, z, hit: true };
  if (minPen === penRight) return { x: maxX + radius, z, hit: true };
  if (minPen === penTop) return { x, z: minZ - radius, hit: true };
  return { x, z: maxZ + radius, hit: true };
}

/** Slab test for 2D segment (x1,z1)->(x2,z2) against AABB. Returns t in [0,1] or null. */
export function segmentIntersectsAabb(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  box: ColliderBox,
): number | null {
  const dx = x2 - x1;
  const dz = z2 - z1;
  let tMin = 0;
  let tMax = 1;

  const minX = box.x - box.halfW;
  const maxX = box.x + box.halfW;
  if (Math.abs(dx) < 1e-8) {
    if (x1 < minX || x1 > maxX) return null;
  } else {
    let tx1 = (minX - x1) / dx;
    let tx2 = (maxX - x1) / dx;
    if (tx1 > tx2) {
      const tmp = tx1;
      tx1 = tx2;
      tx2 = tmp;
    }
    tMin = Math.max(tMin, tx1);
    tMax = Math.min(tMax, tx2);
    if (tMin > tMax) return null;
  }

  const minZ = box.z - box.halfD;
  const maxZ = box.z + box.halfD;
  if (Math.abs(dz) < 1e-8) {
    if (z1 < minZ || z1 > maxZ) return null;
  } else {
    let tz1 = (minZ - z1) / dz;
    let tz2 = (maxZ - z1) / dz;
    if (tz1 > tz2) {
      const tmp = tz1;
      tz1 = tz2;
      tz2 = tmp;
    }
    tMin = Math.max(tMin, tz1);
    tMax = Math.min(tMax, tz2);
    if (tMin > tMax) return null;
  }

  return tMin;
}

/** Returns true if clear line-of-sight exists between two points. */
export function hasLineOfSight(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  colliders: readonly ColliderBox[],
): boolean {
  for (const box of colliders) {
    if (!box.blocksLos) continue;
    if (segmentIntersectsAabb(x1, z1, x2, z2, box) !== null) {
      return false;
    }
  }
  return true;
}

/** Distance squared from point (px,pz) to segment (x1,z1)->(x2,z2). */
export function pointToSegmentDistSq(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
): number {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-8) {
    const dx = px - x1;
    const dz = pz - z1;
    return dx * dx + dz * dz;
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / lenSq));
  const cx = x1 + t * vx;
  const cz = z1 + t * vz;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}
