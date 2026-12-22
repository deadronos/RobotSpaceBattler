import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { BattleEngine } from "../../ecs/battleEngine";

export function HazardZones({
  engine,
  color,
}: {
  engine: BattleEngine;
  color: string;
}) {
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const discRefs = useRef<(THREE.Mesh | null)[]>([]);
  const colRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const hazards = engine.world.hazards;
    for (let i = 0; i < hazards.length; i++) {
      const hz = hazards[i];
      const ring = ringRefs.current[i];
      const disc = discRefs.current[i];
      const col = colRefs.current[i];
      if (!ring || !disc || !col) continue;

      const ringMat = ring.material as THREE.MeshBasicMaterial;
      const discMat = disc.material as THREE.MeshBasicMaterial;
      const colMat = col.material as THREE.MeshBasicMaterial;

      if (hz.phase === "idle") {
        ringMat.opacity = 0.22;
        discMat.opacity = 0.04;
        col.visible = false;
        ring.scale.setScalar(1);
      } else if (hz.phase === "telegraph") {
        const pulse = 0.5 + 0.5 * Math.sin(t * 14);
        ringMat.opacity = 0.45 + pulse * 0.5;
        discMat.opacity = 0.1 + hz.progress * 0.22;
        col.visible = false;
        ring.scale.setScalar(0.95 + hz.progress * 0.08);
      } else {
        ringMat.opacity = 0.95;
        discMat.opacity = 0.36 + 0.12 * Math.sin(t * 20);
        col.visible = true;
        colMat.opacity = 0.22 + 0.08 * Math.sin(t * 18);
        ring.scale.setScalar(1.03);
      }
    }
  });

  return (
    <group>
      {engine.world.arena.hazards.map((hz, i) => (
        <group key={hz.id} position={[hz.x, 0, hz.z]}>
          <mesh
            ref={(el) => {
              ringRefs.current[i] = el;
            }}
            position={[0, 0.04, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[hz.radius - 0.35, hz.radius, 48]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.25}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            ref={(el) => {
              discRefs.current[i] = el;
            }}
            position={[0, 0.025, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[hz.radius - 0.35, 48]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.05}
              depthWrite={false}
            />
          </mesh>
          <mesh
            ref={(el) => {
              colRefs.current[i] = el;
            }}
            position={[0, 2.2, 0]}
            visible={false}
          >
            <cylinderGeometry
              args={[hz.radius * 0.92, hz.radius * 0.98, 4.4, 32, 1, true]}
            />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
