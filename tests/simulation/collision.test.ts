import { describe, expect, it } from "vitest";
import {
  type ColliderBox,
  hasLineOfSight,
  pointToSegmentDistSq,
  resolveCircleAabb,
  segmentIntersectsAabb,
} from "../../src/simulation/collision";

const WALL: ColliderBox = {
  x: 0,
  z: 0,
  halfW: 2,
  halfD: 2,
  blocksLos: true,
};

describe("2D collision and line-of-sight helpers", () => {
  it("pushes overlapping circles out of AABBs", () => {
    const res = resolveCircleAabb(2.3, 0, 1.0, WALL);
    expect(res.hit).toBe(true);
    expect(res.x).toBeCloseTo(3.0, 5);
    expect(res.z).toBeCloseTo(0, 5);
  });

  it("does not move non-overlapping circles", () => {
    const res = resolveCircleAabb(5, 5, 1.0, WALL);
    expect(res.hit).toBe(false);
    expect(res.x).toBe(5);
    expect(res.z).toBe(5);
  });

  it("detects segment intersection and line-of-sight occlusion", () => {
    const t = segmentIntersectsAabb(-6, 0, 6, 0, WALL);
    expect(t).not.toBeNull();
    expect(t).toBeCloseTo(4 / 12, 4);

    expect(hasLineOfSight(-6, 0, 6, 0, [WALL])).toBe(false);
    expect(hasLineOfSight(-6, 5, 6, 5, [WALL])).toBe(true);
  });

  it("computes point-to-segment squared distance accurately", () => {
    expect(pointToSegmentDistSq(0, 3, -4, 0, 4, 0)).toBeCloseTo(9, 5);
    expect(pointToSegmentDistSq(6, 0, -4, 0, 4, 0)).toBeCloseTo(4, 5);
  });
});
