import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { BattleEngine } from "../../ecs/battleEngine";
import { type CameraPreset, useGameStore } from "../../state/gameStore";
import { ArenaScene } from "./ArenaScene";
import { CombatVfxLayer } from "./CombatVfxLayer";
import { RobotLayer } from "./RobotLayer";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  tactical: { pos: [0, 42, 52], target: [0, 0, 0] },
  cinematic: { pos: [-20, 15, 22], target: [0, 1.5, 0] },
  overhead: { pos: [0, 62, 8], target: [0, 0, 0] },
};

function SimulationRunner({ engine }: { engine: BattleEngine }) {
  const setSnapshot = useGameStore((s) => s.setSnapshot);
  const recordWinner = useGameStore((s) => s.recordWinner);
  const hudAccRef = useRef(0);
  const recordedVictorySeedRef = useRef<number | null>(null);

  useFrame((_state, delta) => {
    engine.advanceFrame(delta * 1000);
    hudAccRef.current += delta;

    const w = engine.world;
    if (
      w.phase === "victory" &&
      w.winner &&
      recordedVictorySeedRef.current !== w.seed
    ) {
      recordedVictorySeedRef.current = w.seed;
      recordWinner(w.winner);
      setSnapshot(engine.getSnapshot());
      hudAccRef.current = 0;
      return;
    }

    if (hudAccRef.current >= 0.16) {
      hudAccRef.current = 0;
      setSnapshot(engine.getSnapshot());
    }
  });

  return null;
}

function CameraController() {
  const preset = useGameStore((s) => s.cameraPreset);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.tactical.pos));
  const goalTarget = useRef(
    new THREE.Vector3(...CAMERA_PRESETS.tactical.target),
  );
  const animating = useRef(false);

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    goalPos.current.set(...cfg.pos);
    goalTarget.current.set(...cfg.target);
    animating.current = true;
  }, [preset]);

  useFrame((_state, delta) => {
    const ctrl = controlsRef.current;
    if (!ctrl || !animating.current) return;
    const alpha = Math.min(1, delta * 5.5);
    camera.position.lerp(goalPos.current, alpha);
    ctrl.target.lerp(goalTarget.current, alpha);
    ctrl.update();
    if (camera.position.distanceTo(goalPos.current) < 0.15) {
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={12}
      maxDistance={88}
      maxPolarAngle={Math.PI / 2.15}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

export function BattleCanvas({
  engine,
  worldKey,
}: {
  engine: BattleEngine;
  worldKey: string;
}) {
  const arena = engine.world.arena;

  return (
    <div className="canvas-shell" role="region" aria-label="3D Battle Arena">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: CAMERA_PRESETS.tactical.pos,
          fov: 44,
          near: 0.5,
          far: 300,
        }}
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <Suspense fallback={null}>
          <ArenaScene arena={arena} engine={engine} />
          <RobotLayer engine={engine} worldKey={worldKey} />
          <CombatVfxLayer engine={engine} />
          <SimulationRunner engine={engine} />
          <CameraController />
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.15} intensity={0.75} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
