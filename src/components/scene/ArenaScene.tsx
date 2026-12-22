import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { BattleEngine } from "../../ecs/battleEngine";
import type {
  ArenaConfig,
  ArenaPropPlacement,
  PropKind,
} from "../../simulation/types";
import { getDeckTexture, resolveAssetUrl } from "../../visuals/textures";
import { HazardZones } from "./HazardZones";

const PROP_MODEL_PATHS: Record<PropKind, string> = {
  reactor_core: "models/prop_reactor_core.glb",
  cargo_crate: "models/prop_cargo_crate.glb",
  cover_pillar: "models/prop_cover_pillar.glb",
  foundry_furnace: "models/prop_foundry_furnace.glb",
};

function ArenaPropMesh({ prop }: { prop: ArenaPropPlacement }) {
  const url = resolveAssetUrl(PROP_MODEL_PATHS[prop.kind]);
  const gltf = useGLTF(url);
  const cloned = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return scene;
  }, [gltf.scene]);

  return (
    <primitive
      object={cloned}
      position={[prop.x, 0, prop.z]}
      rotation={[0, prop.rotationY, 0]}
      scale={prop.scale}
    />
  );
}

function Starfield({ count, seed }: { count: number; seed: number }) {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    let s = seed >>> 0 || 12345;
    const next = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const r = 110 + next() * 90;
      const theta = next() * Math.PI * 2;
      const phi = Math.acos(2 * next() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.75 + 8;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count, seed]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        color="#b9d6ff"
        size={0.9}
        sizeAttenuation
        transparent
        opacity={0.75}
      />
    </points>
  );
}

export function ArenaScene({
  arena,
  engine,
}: {
  arena: ArenaConfig;
  engine: BattleEngine;
}) {
  const { theme } = arena;
  const deckTex = useMemo(() => {
    const tex = getDeckTexture(theme);
    tex.repeat.set(
      Math.round(arena.halfWidth / 3.5),
      Math.round(arena.halfDepth / 3.5),
    );
    return tex;
  }, [arena.halfDepth, arena.halfWidth, theme]);

  const trimColor = useMemo(
    () => new THREE.Color(theme.wallTrim).multiplyScalar(1.45),
    [theme.wallTrim],
  );

  return (
    <group>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={[theme.fogColor, theme.fogNear, theme.fogFar]} />

      {/* Lighting Rig */}
      <ambientLight
        color={theme.ambientColor}
        intensity={theme.ambientIntensity}
      />
      <hemisphereLight args={[theme.ambientColor, theme.background, 0.45]} />
      <directionalLight
        color={theme.sunColor}
        intensity={theme.sunIntensity}
        position={[
          theme.sunPosition[0],
          theme.sunPosition[1],
          theme.sunPosition[2],
        ]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-46}
        shadow-camera-right={46}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
      />
      <directionalLight
        color={theme.rimColorA}
        intensity={0.75}
        position={[-35, 16, -24]}
      />
      <directionalLight
        color={theme.rimColorB}
        intensity={0.7}
        position={[35, 16, 24]}
      />

      <Starfield count={theme.starDensity} seed={arena.id.length * 997} />

      {/* Main Armored Deck Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[arena.halfWidth * 2, arena.halfDepth * 2]} />
        <meshStandardMaterial map={deckTex} metalness={0.55} roughness={0.48} />
      </mesh>

      {/* Outer Space Deck Under-frame */}
      <mesh position={[0, -1.2, 0]}>
        <boxGeometry
          args={[arena.halfWidth * 2 + 4, 2.3, arena.halfDepth * 2 + 4]}
        />
        <meshStandardMaterial color="#0b0f19" metalness={0.7} roughness={0.6} />
      </mesh>

      {/* Arena Walls with Armored Cap & Recessed Accent Strip */}
      {arena.walls.map((w) => (
        <group key={w.id} position={[w.x, 0, w.z]}>
          <mesh position={[0, w.height / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w.halfW * 2, w.height, w.halfD * 2]} />
            <meshStandardMaterial
              color={theme.wallColor}
              metalness={0.65}
              roughness={0.42}
            />
          </mesh>
          <mesh position={[0, w.height + 0.12, 0]} castShadow receiveShadow>
            <boxGeometry
              args={[w.halfW * 2 + 0.16, 0.24, w.halfD * 2 + 0.16]}
            />
            <meshStandardMaterial
              color="#141926"
              metalness={0.78}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, w.height - 0.35, 0]}>
            <boxGeometry
              args={[w.halfW * 2 + 0.06, 0.12, w.halfD * 2 + 0.06]}
            />
            <meshBasicMaterial color={trimColor} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Blender Hero Props */}
      {arena.props.map((p) => (
        <ArenaPropMesh key={p.id} prop={p} />
      ))}

      {/* Dynamic Environmental Hazards */}
      <HazardZones engine={engine} color={theme.hazardColor} />
    </group>
  );
}
