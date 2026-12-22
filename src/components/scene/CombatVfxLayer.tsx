import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { BattleEngine } from "../../ecs/battleEngine";
import { useGameStore } from "../../state/gameStore";
import { getTeamColor } from "../../visuals/palette";

const MAX_PROJECTILES = 96;
const MAX_BEAMS = 24;
const MAX_BURSTS = 64;

const UP_VEC = new THREE.Vector3(0, 1, 0);

export function CombatVfxLayer({ engine }: { engine: BattleEngine }) {
  const colorblind = useGameStore((s) => s.colorblind);
  const projMeshRef = useRef<THREE.InstancedMesh>(null);
  const beamMeshRef = useRef<THREE.InstancedMesh>(null);
  const burstMeshRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);

  useFrame(() => {
    const now = engine.world.elapsedMs;
    const redCol = getTeamColor("red", colorblind);
    const blueCol = getTeamColor("blue", colorblind);

    // 1. Projectiles (plasma bolts & tank shells)
    const projMesh = projMeshRef.current;
    if (projMesh) {
      let count = 0;
      for (const e of engine.world.ecs.with("projectile")) {
        if (count >= MAX_PROJECTILES) break;
        const p = e.projectile;
        const angle = Math.atan2(p.vx, p.vz);
        dummy.position.set(p.x, 1.32, p.z);
        dummy.rotation.set(0, angle, 0);
        if (p.role === "tank") {
          dummy.scale.set(0.32, 0.32, 0.75);
        } else {
          dummy.scale.set(0.14, 0.14, 0.95);
        }
        dummy.updateMatrix();
        projMesh.setMatrixAt(count, dummy.matrix);

        const hex = p.team === "red" ? redCol.glow : blueCol.glow;
        tmpColor.set(hex).multiplyScalar(3.2);
        projMesh.setColorAt(count, tmpColor);
        count += 1;
      }
      projMesh.count = count;
      projMesh.instanceMatrix.needsUpdate = true;
      if (projMesh.instanceColor) projMesh.instanceColor.needsUpdate = true;
    }

    // 2. Sniper railgun & medic heal beams
    const beamMesh = beamMeshRef.current;
    if (beamMesh) {
      let count = 0;
      for (const bm of engine.world.beams) {
        if (count >= MAX_BEAMS) break;
        const age = now - bm.createdMs;
        if (age < 0 || age > bm.durationMs) continue;
        const fade = 1 - age / bm.durationMs;

        const mx = (bm.x1 + bm.x2) * 0.5;
        const mz = (bm.z1 + bm.z2) * 0.5;
        dirVec.set(bm.x2 - bm.x1, 0, bm.z2 - bm.z1);
        const len = dirVec.length();
        if (len < 0.01) continue;
        dirVec.divideScalar(len);
        quat.setFromUnitVectors(UP_VEC, dirVec);

        dummy.position.set(mx, 1.38, mz);
        dummy.quaternion.copy(quat);
        const thickness =
          (bm.kind === "heal" ? 0.14 : 0.11) * (0.35 + fade * 0.65);
        dummy.scale.set(thickness, len, thickness);
        dummy.updateMatrix();
        beamMesh.setMatrixAt(count, dummy.matrix);

        if (bm.kind === "heal") {
          tmpColor.set("#34f59d").multiplyScalar(3.0 * fade);
        } else {
          const hex = bm.team === "red" ? redCol.glow : blueCol.glow;
          tmpColor.set(hex).multiplyScalar(4.2 * fade);
        }
        beamMesh.setColorAt(count, tmpColor);
        count += 1;
      }
      beamMesh.count = count;
      beamMesh.instanceMatrix.needsUpdate = true;
      if (beamMesh.instanceColor) beamMesh.instanceColor.needsUpdate = true;
    }

    // 3. Impact, explosion, muzzle, and death bursts
    const burstMesh = burstMeshRef.current;
    if (burstMesh) {
      let count = 0;
      for (const b of engine.world.bursts) {
        if (count >= MAX_BURSTS) break;
        const age = now - b.createdMs;
        if (age < 0 || age > b.durationMs) continue;
        const t = age / b.durationMs;
        const easeOut = 1 - (1 - t) * (1 - t);
        const fade = 1 - t;

        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, t * 2, 0);
        const r = b.radius * (0.25 + easeOut * 0.85);
        dummy.scale.setScalar(r);
        dummy.updateMatrix();
        burstMesh.setMatrixAt(count, dummy.matrix);

        if (b.kind === "death" || b.kind === "explosion") {
          tmpColor.set("#ff9a2e").multiplyScalar(3.6 * fade);
        } else if (b.kind === "muzzle") {
          tmpColor.set("#fff4cc").multiplyScalar(3.2 * fade);
        } else {
          const hex = b.team === "red" ? redCol.glow : blueCol.glow;
          tmpColor.set(hex).multiplyScalar(3.0 * fade);
        }
        burstMesh.setColorAt(count, tmpColor);
        count += 1;
      }
      burstMesh.count = count;
      burstMesh.instanceMatrix.needsUpdate = true;
      if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh
        ref={projMeshRef}
        args={[undefined, undefined, MAX_PROJECTILES]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={beamMeshRef}
        args={[undefined, undefined, MAX_BEAMS]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={0.92} />
      </instancedMesh>

      <instancedMesh
        ref={burstMeshRef}
        args={[undefined, undefined, MAX_BURSTS]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[0.5, 1]} />
        <meshBasicMaterial
          toneMapped={false}
          transparent
          opacity={0.8}
          wireframe={false}
        />
      </instancedMesh>
    </group>
  );
}
