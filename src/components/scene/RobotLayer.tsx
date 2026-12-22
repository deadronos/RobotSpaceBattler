import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BattleEngine } from "../../ecs/battleEngine";
import { ROLE_SPECS } from "../../simulation/roles";
import type { RobotRole, TeamId } from "../../simulation/types";
import { useGameStore } from "../../state/gameStore";
import { getTeamColor } from "../../visuals/palette";
import { resolveAssetUrl } from "../../visuals/textures";

interface RobotUnitProps {
  engine: BattleEngine;
  robotId: string;
  role: RobotRole;
  team: TeamId;
  colorblind: boolean;
}

const WHITE_COLOR = new THREE.Color("#ffffff");

function applyMaterialTint(
  root: THREE.Object3D,
  basePrimary: THREE.Color,
  baseGlow: THREE.Color,
): THREE.MeshStandardMaterial[] {
  const primaryList: THREE.MeshStandardMaterial[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of list) {
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      if (m.name.startsWith("TeamPrimary")) {
        m.color.copy(basePrimary);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
        primaryList.push(m);
      } else if (m.name.startsWith("TeamGlow")) {
        m.color.copy(baseGlow);
        m.emissive.copy(baseGlow);
        m.emissiveIntensity = 3.2;
      }
    }
  });
  return primaryList;
}

function applyHitFlash(
  mats: THREE.MeshStandardMaterial[],
  flash: number,
): void {
  for (const m of mats) {
    if (flash > 0.02) {
      m.emissive.copy(WHITE_COLOR);
      m.emissiveIntensity = flash * 1.4;
    } else {
      m.emissiveIntensity = 0;
    }
  }
}

function RobotUnit({
  engine,
  robotId,
  role,
  team,
  colorblind,
}: RobotUnitProps) {
  const spec = ROLE_SPECS[role];
  const gltf = useGLTF(resolveAssetUrl(spec.modelPath));
  const palette = getTeamColor(team, colorblind);

  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const hpGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const primaryMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  const clonedScene = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const src = obj.material;
      const list = Array.isArray(src) ? src : [src];
      const next = list.map((m) => {
        if (!(m instanceof THREE.MeshStandardMaterial)) return m;
        const cloned = m.clone();
        if (cloned.name.startsWith("TeamGlow")) {
          cloned.toneMapped = false;
        }
        return cloned;
      });
      obj.material = Array.isArray(src) ? next : next[0];
    });
    return scene;
  }, [gltf.scene]);

  const basePrimary = useMemo(
    () => new THREE.Color(palette.primary),
    [palette.primary],
  );
  const baseGlow = useMemo(() => new THREE.Color(palette.glow), [palette.glow]);

  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    primaryMatsRef.current = applyMaterialTint(model, basePrimary, baseGlow);
  }, [baseGlow, basePrimary, clonedScene]);

  useFrame(({ camera, clock }) => {
    const root = rootRef.current;
    const model = modelRef.current;
    const hpGroup = hpGroupRef.current;
    const hpFill = hpFillRef.current;
    const ring = ringRef.current;
    if (!root || !model || !hpGroup || !hpFill || !ring) return;

    let robot = null;
    for (const e of engine.world.ecs.with("robot")) {
      if (e.robot.id === robotId) {
        robot = e.robot;
        break;
      }
    }
    if (!robot) {
      root.visible = false;
      return;
    }

    const nowMs = engine.world.elapsedMs;
    if (!robot.alive) {
      const deadAge = nowMs - robot.deathTimeMs;
      if (deadAge > 1600) {
        root.visible = false;
        return;
      }
      root.visible = true;
      hpGroup.visible = false;
      ring.visible = false;
      const fallT = Math.min(1, deadAge / 380);
      model.rotation.x = fallT * (Math.PI / 2);
      model.position.y = Math.max(0.15, (1 - fallT) * 0.4);
      const shrink =
        deadAge > 1000 ? Math.max(0.01, 1 - (deadAge - 1000) / 600) : 1;
      model.scale.setScalar(spec.modelScale * shrink);
      return;
    }

    root.visible = true;
    hpGroup.visible = true;
    ring.visible = true;
    root.position.set(robot.x, 0, robot.z);
    model.rotation.y = robot.facing;
    model.rotation.x = 0;

    // Procedural walk bob or hover float
    const speed = Math.hypot(robot.vx, robot.vz);
    const t = clock.getElapsedTime();
    if (role === "medic") {
      model.position.y = 0.2 + Math.sin(t * 4.5 + robot.x) * 0.14;
    } else if (speed > 0.4) {
      model.position.y = Math.abs(Math.sin(t * 11 + robot.x * 0.5)) * 0.12;
    } else {
      model.position.y = 0;
    }

    // Subtle weapon recoil kick
    const sinceFire = nowMs - robot.lastFireMs;
    const recoil =
      sinceFire >= 0 && sinceFire < 140 ? (1 - sinceFire / 140) * 0.16 : 0;
    model.position.z = -Math.cos(robot.facing) * recoil;
    model.position.x = -Math.sin(robot.facing) * recoil;
    model.scale.setScalar(spec.modelScale);

    // Hit flash
    const sinceHit = nowMs - robot.lastHitMs;
    const flash = sinceHit >= 0 && sinceHit < 120 ? 1 - sinceHit / 120 : 0;
    applyHitFlash(primaryMatsRef.current, flash);

    // Health bar billboard & fill
    hpGroup.position.set(0, spec.barHeight, 0);
    hpGroup.quaternion.copy(camera.quaternion);
    const ratio = Math.max(0.001, Math.min(1, robot.hp / robot.maxHp));
    hpFill.scale.x = ratio;
    hpFill.position.x = -(1 - ratio) * 0.65;
  });

  return (
    <group ref={rootRef}>
      <group ref={modelRef}>
        <primitive object={clonedScene} />
      </group>

      {/* Ground team ring indicator */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.05, 0]}
      >
        <ringGeometry args={[spec.radius * 0.85, spec.radius * 1.05, 24]} />
        <meshBasicMaterial
          color={palette.glow}
          transparent
          opacity={0.65}
          toneMapped={false}
        />
      </mesh>

      {/* Floating Health Bar */}
      <group ref={hpGroupRef} position={[0, spec.barHeight, 0]}>
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[1.38, 0.2]} />
          <meshBasicMaterial color="#090d16" transparent opacity={0.85} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0]}>
          <planeGeometry args={[1.3, 0.12]} />
          <meshBasicMaterial color={palette.glow} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export function RobotLayer({
  engine,
  worldKey,
}: {
  engine: BattleEngine;
  worldKey: string;
}) {
  const colorblind = useGameStore((s) => s.colorblind);
  const world = engine.world;

  const roster = useMemo(() => {
    const list: { id: string; role: RobotRole; team: TeamId }[] = [];
    for (const e of world.ecs.with("robot")) {
      list.push({ id: e.robot.id, role: e.robot.role, team: e.robot.team });
    }
    return list;
  }, [world]);

  return (
    <group>
      {roster.map((r) => (
        <RobotUnit
          key={`${worldKey}-${r.id}`}
          engine={engine}
          robotId={r.id}
          role={r.role}
          team={r.team}
          colorblind={colorblind}
        />
      ))}
    </group>
  );
}
